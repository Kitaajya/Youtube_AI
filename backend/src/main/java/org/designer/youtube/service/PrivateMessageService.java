package org.designer.youtube.service;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.RandomlyCreateID;
import org.designer.youtube.common.Result;
import org.designer.youtube.entity.PrivateMessage;
import org.designer.youtube.mapper.PrivateMessageMapper;
import org.jspecify.annotations.NonNull;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.util.*;

/**
 *
 *
 *
 * @since  2026/10/11/15:51
 * @author Kitaajya/Conan Doyle
 *
 * @描述 截止2026/10/26/09:26，仍有bug未被修复：群主拉人进群，被拉者无法得知自己在群中，且群众有人发消息时，其余人也无法获取红点通知。
 *
 * 现在bug已经修复了，可以正常使用
 *
 *
 *
 *
 *
 *
 *
 * **/
@Service
@RequiredArgsConstructor
@Component
public class PrivateMessageService {
    private final PrivateMessageMapper privateMessageMapper;
    private final ChatClient chatClient;
    private Logger log=LoggerFactory.getLogger(PrivateMessageService.class);
    // 我的收件箱：会话列表（每个对话最后一句 + 未读数 + 对方昵称）
    public List<Map<String, Object>> selectInbox(String me) {
        if (me == null || me.isEmpty()) return List.of();
        // 查所有消息
        List<Map<String, Object>> allMsgs = privateMessageMapper.selectInbox(me);
        // 用 LinkedHashMap 保持最新消息的顺序
        Map<String, Map<String, Object>> latestMap = new LinkedHashMap<>();
        for (Map<String, Object> msg : allMsgs) {
            String fromUser = String.valueOf(msg.get("fromUser"));
            String toUser = String.valueOf(msg.get("toUser"));

            // 计算对话对象
            String peer = fromUser.equals(me) ? toUser : fromUser;

            if (!latestMap.containsKey(peer)) {
                // 拷贝一份原数据，保持你原有的字段（fromUser, toUser, contents 等）
                Map<String, Object> row = new HashMap<>(msg);

                // 按照你前端要求的字段名塞进去
                row.put("peerId", peer);

                // 处理预览文字（替代原来 SQL 里的 CASE WHEN）
                String msgType = String.valueOf(msg.get("msgType") == null ? "text" : msg.get("msgType"));
                String contents = String.valueOf(msg.get("contents"));
                int isWithdrawn = Integer.parseInt(String.valueOf(msg.get("isWithdrawn") == null ? 0 : msg.get("isWithdrawn")));

                if (isWithdrawn == 1) {
                    row.put("lastMsg", "[已撤回]");
                } else if ("image".equals(msgType)) {
                    row.put("lastMsg", "[图片]");
                } else if ("video".equals(msgType)) {
                    row.put("lastMsg", "[视频]");
                } else if ("voice".equals(msgType)) {
                    row.put("lastMsg", "[语音]");
                } else if ("emoji".equals(msgType)) {
                    row.put("lastMsg", "[表情]");
                } else if ("birthday".equals(msgType)) {
                    row.put("lastMsg", "[生日祝福]");
                } else {
                    row.put("lastMsg", contents.length() > 30 ? contents.substring(0, 30) : contents);
                }
                row.put("lastTime", msg.get("createTime"));
                // 对端昵称 + 头像：SQL 已经 JOIN 出来了，取不到才退回显示 peer ID
                Object pn = msg.get("peerName");
                Object pa = msg.get("peerAvatar");
                String peerName = pn == null ? "" : String.valueOf(pn).trim();
                row.put("peerName", peerName.isEmpty() ? peer : peerName);
                row.put("peerAvatar", pa == null ? "" : String.valueOf(pa));
                int unreadCount = privateMessageMapper.countUnreadFromPeer(me, peer);
                row.put("unread", unreadCount);
                latestMap.put(peer, row);
            }
        }
        return new ArrayList<>(latestMap.values());
    }

    // 别人发给我的未读总数
    public int countUnread(String me) {
        if (me == null || me.isEmpty()) return 0;
        return privateMessageMapper.countUnread(me);
    }

    // 打开与某人的对话后，把对方发来的消息标记已读
    public void markRead(String me, String other) {
        if (me == null || me.isEmpty() || other == null || other.isEmpty()) return;
        privateMessageMapper.markRead(me, other);
    }

    // 展示我和某人的完整对话，双向，按时间正序
    public List<PrivateMessage> selectOurMessage(String a,String b){
        return privateMessageMapper.selectOurMessage(a,b);
    }
    /**
     * @author Conan Doyle
     * @since 2026/11/30/22:50
     * @功能: 私信"冷静期"限制被触发时，生成友好提示（告诉对方已发条数与解除条件）。
     */
    private Result<Map<String,Object>> warmLimitFail(PrivateMessage pm) {
        String from = pm.getFromUser(), to = pm.getToUser();
        if (from != null && from.equals(to)) return Result.fail("不能给自己发私信");
        boolean mutual = privateMessageMapper.isMutualFollow(from, to) > 0;
        if (mutual) return Result.fail("发送失败，请稍后重试");
        int sent = privateMessageMapper.countSentInDirection(from, to);
        return Result.fail("你们还未互相关注，只能各发送 3 条消息（你已发 " + sent
                + "/3 条），互相关注后即可解除限制");
    }

    // 我发送私信（msgId 由 Service 调RandomlyCreateID填好再传进来）
    public Result<Map<String,Object>> send(@NonNull PrivateMessage privateMessage){
        String content=privateMessage.getContents();
        if(content==null||content.isEmpty()) return Result.fail("发送信息不能为空！");
        if(privateMessage.getFromUser()==null) return Result.fail("发件人不能为空");
        if(privateMessage.getToUser()==null) return Result.fail("目标人不能为空");
        //检查接收方 (toUser) 是否把发送方 (fromUser) 给屏蔽了
        int isBlocked = privateMessageMapper.checkBlockStatus(privateMessage.getToUser(), privateMessage.getFromUser());
        if (isBlocked > 0)
            // 为了不暴露“你被拉黑了”这种尴尬事实，通常统一提示发送失败或拒收
            return Result.fail("对方已拒收你的消息");
        privateMessage.setContents(content);
        // 普通文字消息默认 text；生日祝福等特殊消息由前端传 msgType 进来
        if (privateMessage.getMsgType() == null || privateMessage.getMsgType().isBlank())
            privateMessage.setMsgType("text");
        RandomlyCreateID randomlyCreateID = new RandomlyCreateID();
        privateMessage.setMsgId(randomlyCreateID.createId());
        privateMessage.setIsRead(0);
        // 私信冷静期：非互关时每个方向最多 3 条（SQL 内原子判断），返回 0 表示被限制
        int k= privateMessageMapper.sendWarming(privateMessage);
        if(k==0) return warmLimitFail(privateMessage);
        return Result.success("发送成功！",Map.of("msgId",privateMessage.getMsgId()));
    }

    //单方面软删除私信：现在不再限制"只能删自己发的"，接收方也能删对方发来的消息。
    //只写 message_soft_delete（按 user_id 隔离），消息本体和对方视图都不受影响。
    public Result<Map<String,Object>> deleteFromMySide(String msgId,String userId){
        if (msgId == null || msgId.isBlank() || userId == null || userId.isBlank())
            return Result.fail("参数错误");
        try{
            // 兼容旧的 from_deleted 标记：自己发的消息顺手把老列也置 1（老数据/老接口行为不变）
            privateMessageMapper.deleteFromMySide(msgId, userId);
            // INSERT IGNORE 返回 0 = 之前已经删过，同样算成功
            privateMessageMapper.softDeleteMessage(userId, "pm", msgId);
            return Result.success("删除成功！",Map.of("success",true));
        }catch (DuplicateKeyException esq){
            return Result.success("已经删除过一次了！",Map.of("success",true));
        }
    }
    //撤回操作
    public Result<Map<String,Object>> withdraw(String msgId,String userId,int timeWithdraw){
        try {
            int k= privateMessageMapper.withdraw(msgId, userId, timeWithdraw);
            if(k!=0) return Result.success("撤回成功！",Map.of("success",true));
        }catch (DuplicateKeyException esq){
            return Result.success("你已经撤回过一次了！",Map.of("success",true));
        }
        return Result.fail("撤回失败！");
    }
    //私信功能要求不仅仅是可以互相发送文字，还可以发送视频与图片
    public Result<Map<String,Object>> sendPictureOrVideo(PrivateMessage privateMessage){
        if (privateMessage.getFromUser() == null) return Result.fail("发件人不能为空");
        if (privateMessage.getToUser() == null) return Result.fail("目标人不能为空");
        // 屏蔽要拦在所有发送入口上：只拦 send() 的话，被拉黑的人换成发图片/视频照样能发进来
        int isBlocked = privateMessageMapper.checkBlockStatus(privateMessage.getToUser(), privateMessage.getFromUser());
        if (isBlocked > 0) return Result.fail("对方已拒收你的消息");
        String mediaPath = privateMessage.getMediaPath();
        if (mediaPath == null || mediaPath.isEmpty()) return Result.fail("媒体文件不能为空");

        String ext = mediaPath.contains(".")
                ? mediaPath.substring(mediaPath.lastIndexOf('.') + 1).toLowerCase()
                : "";
        // 允许落盘的媒体扩展名白名单（含语音常用容器与 Word 文档），不在表内直接拒收
        boolean allowedExt = List.of("jpg","jpeg","png","gif","webp","bmp",
                        "mp4","webm","mov","m4v","mp3","wav","ogg","m4a",
                        "doc","docx").contains(ext);
        if (!allowedExt) return Result.fail("不支持的媒体类型：" + ext);   // 防乱上传

        // webm/ogg 既可能是视频也可能是语音，只靠扩展名分不开。
        // 因此优先采信前端显式传来的 msgType（限 image/video/voice/word），
        // 前端没传或不合法时，再回退到按扩展名推断。
        String frontType = privateMessage.getMsgType();
        if (frontType != null && List.of("image","video","voice","word").contains(frontType)) {
            privateMessage.setMsgType(frontType);
        } else if (List.of("jpg","jpeg","png","gif","webp","bmp").contains(ext)) {
            privateMessage.setMsgType("image");
        } else if (List.of("mp4","webm","mov","m4v").contains(ext)) {
            privateMessage.setMsgType("video");
        } else if (List.of("doc","docx").contains(ext)) {
            privateMessage.setMsgType("word");
        } else {
            privateMessage.setMsgType("voice");
        }

        // Word 附件把原始文件名留在 contents 里，前端据此显示文件名并提供下载；其他媒体清空
        if ("word".equals(privateMessage.getMsgType())) {
            String name = privateMessage.getContents();
            if (name != null && name.length() > 500) privateMessage.setContents(name.substring(0, 500));
        } else {
            privateMessage.setContents("");
        }
        RandomlyCreateID id = new RandomlyCreateID();
        privateMessage.setMsgId(id.createId());
        privateMessage.setIsRead(0);
        // 私信冷静期同样覆盖图片/视频/文档
        int k = privateMessageMapper.sendWarming(privateMessage);
        if (k == 0) return warmLimitFail(privateMessage);
        return Result.success("发送成功！", Map.of("msgId", privateMessage.getMsgId()));
    }

    //发送表情包（INSERT 已固定 contents=''/is_read=0/msg_type='emoji'，实体只需备好 msgId/fromUser/toUser/mediaPath）
    public Result<Map<String,Object>> sendEmoji(PrivateMessage privateMessage){
        if (privateMessage.getFromUser() == null) return Result.fail("发件人不能为空");
        if (privateMessage.getToUser() == null)   return Result.fail("目标人不能为空");
        int isBlocked = privateMessageMapper.checkBlockStatus(
                privateMessage.getToUser(), privateMessage.getFromUser());
        if (isBlocked > 0) return Result.fail("对方已拒收你的消息");
        String fileName = privateMessage.getMediaPath();
        if (fileName == null || fileName.isEmpty()) return Result.fail("表情不能为空");
        // 官方库命中OR我上传的命中，任一即可
        boolean ok = privateMessageMapper.countEnabledEmoji(fileName) > 0
                || privateMessageMapper.countMyEnabledEmoji(privateMessage.getFromUser(), fileName) > 0;
        if (!ok) return Result.fail("表情不存在或已下架");
        RandomlyCreateID id = new RandomlyCreateID();
        privateMessage.setMsgId(id.createId());
        // sendWarming 使用实体字段入库，需显式补齐原固定 SQL 里的常量（emoji / contents 为空）
        privateMessage.setMsgType("emoji");
        privateMessage.setContents("");
        int k = privateMessageMapper.sendWarming(privateMessage);
        if (k == 0) return warmLimitFail(privateMessage);
        return Result.success("发送成功！", Map.of("msgId", privateMessage.getMsgId()));
    }
    //查看表情包（官方库）；保留无参版本给内部/老调用
    public Result<List<Map<String,Object>>> selectEmojiList(){
        return selectEmojiList(null);
    }
    /**
     * @since 2026/11/14
     * @功能: 表情选择器数据源：官方表情 + 我上传的表情。
     *        我上传的每行带 mine=1 和 emojiId，供前端显示删除按钮；
     *        me 为空时只返回官方库（保持老行为）。
     */
    public Result<List<Map<String,Object>>> selectEmojiList(String me){
        List<Map<String,Object>> rows = privateMessageMapper.selectEmojiList();
        // 按文件名去重：收藏了官方表情时不重复出两格；LinkedHashMap 保持官方库原有顺序
        Map<String, Map<String,Object>> byFile = new LinkedHashMap<>();
        if (rows != null) {
            for (Map<String,Object> row : rows) {
                String file = String.valueOf(row.get("fileName"));
                if (file != null && !file.isBlank()) byFile.put(file, new HashMap<>(row));
            }
        }
        if (me != null && !me.isBlank()) {
            List<Map<String,Object>> mine = privateMessageMapper.selectMyEmojiList(me);
            if (mine != null) {
                for (Map<String,Object> row : mine) {
                    String file = String.valueOf(row.get("fileName"));
                    Map<String,Object> one = byFile.get(file);
                    if (one == null) {
                        one = new HashMap<>(row);
                        byFile.put(file, one);
                    }
                    one.put("mine", 1);
                    one.put("name", row.get("name"));
                    // 删除按钮要用"我这条收藏"的 emojiId，不能用官方库的 emoji_id
                    one.put("emojiId", row.get("emojiId"));
                }
            }
        }
        // 每行补上可直接用的 url 和提交评论时的来源标记，前端无需再猜路径：
        //   mine=1 -> 本人 user_emoji 那行（emojiId 已换成本人记录的 ID），来源 user
        //   其余    -> 官方 emoji_item，来源 official
        List<Map<String,Object>> out = new ArrayList<>();
        for (Map<String,Object> one : byFile.values()) {
            String file = String.valueOf(one.get("fileName"));
            one.put("url", file.startsWith("emoji_") ? "/videos/" + file : "/emoji/" + file);
            boolean mine = "1".equals(String.valueOf(one.getOrDefault("mine", 0)));
            one.put("emojiOwner", mine ? "user" : "official");
            out.add(one);
        }
        return Result.success(out);
    }
    /** 我上传的表情列表（管理面板用，未删除的按时间倒序） */
    public Result<List<Map<String,Object>>> selectMyEmojiList(String ownerId){
        if (ownerId == null || ownerId.isBlank()) return Result.success(List.of());
        List<Map<String,Object>> list = privateMessageMapper.selectMyEmojiList(ownerId);
        return Result.success(list == null ? List.of() : list);
    }
    /** 删除我上传的表情：软删除，历史聊天里已发的仍可渲染 */
    public Result<Map<String,Object>> disableUserEmoji(String emojiId, String ownerId){
        if (emojiId == null || emojiId.isBlank() || ownerId == null || ownerId.isBlank())
            return Result.fail("参数错误");
        int k = privateMessageMapper.disableUserEmoji(emojiId, ownerId);
        if (k == 0) return Result.fail("删除失败，表情不存在或不是你的");
        return Result.success("删除成功", Map.of("emojiId", emojiId));
    }

    /**
     * @since 2026/11/14
     * @功能: 右键收藏"别人发的表情"到我的表情库。
     *        官方表情和任何用户上传的表情都能收藏；只往 user_emoji 里给当前用户插一行引用，
     *        不复制也不改动原文件（别人上传的 /videos/emoji_xxx.png 是共享可读的），
     *        所以删除我这条收藏不会影响原作者和其他人。
     * @安全: 只接受系统里已登记且启用的表情文件名，防止借接口把任意文件注册成表情。
     */
    public Result<Map<String,Object>> addEmojiFromMessage(String ownerId, String fileName, String rawName){
        if (ownerId == null || ownerId.isBlank()) return Result.fail("用户不能为空");
        if (fileName == null || fileName.isBlank()) return Result.fail("表情不能为空");
        if (fileName.length() > 200 || fileName.contains("..") || fileName.contains("\\"))
            return Result.fail("文件名不合法");
        if (privateMessageMapper.countUser(ownerId) == 0) return Result.fail("用户不存在");
        if (privateMessageMapper.countKnownEmoji(fileName) == 0)
            return Result.fail("这不是可用的表情");
        String name = (rawName == null || rawName.isBlank())
                ? fileName.replaceFirst("\\.[^.]+$", "")
                : rawName.trim();
        if (name.length() > 50) name = name.substring(0, 50);
        String emojiId = new RandomlyCreateID().createId();
        privateMessageMapper.addFavoriteEmoji(emojiId, ownerId, name, fileName);
        return Result.success("已添加到我的表情", Map.of(
                "emojiId", emojiId, "fileName", fileName, "name", name));
    }
    /**表情包塞给DeepSeek**/
    public Flux<String> getPrivateMessageEmojiForDeepSeek(ChatClient client, String question){
        List<Map<String,Object>> list=privateMessageMapper.getPrivateMessageEmojiForDeepSeek();
        StringBuilder k=new StringBuilder();
        if(list==null||list.isEmpty()) k.append("当前没有表情包！");
        else{
            for(Map<String,Object> map:list){
                Object emojiId=map.get("emoji_id");
                Object name=map.get("name");
                Object fileName=map.get("file_name");
                //上架时间
                Object createTime=map.get("create_time");
                //人
                Object pack=map.get("pack");
                k.append("表情包id").append(emojiId).append(",表情包名称:").append(name)
                        .append("表情包文件名称：").append(fileName).append(",表情包上架时间：").append(createTime)
                        .append(",表情包人名：").append(pack);
            }
        }
        String systemPrompt= """
                用户提问的如果是表情包内容，那就根据我数据库里的信息给他回答。若不是，比如问了一些数理化、日常聊天、代码等问题就如实回答。
                """;
        String finalQuestion="表情包数据库如下："+ k +"\n"+"用户提问：\n"+question;
        return client.prompt().system(systemPrompt).user(finalQuestion).stream().content();
    }
    /**
     *
     * @since 2026/10/23/20:53
     * @描述 建立一个三人以上的群聊
     *
     * **/
    // 建立群聊（这里只负责建群并拉群主，拉别人可以再写个方法）
    public Result<Map<String,Object>> establishGroup(String groupId, String groupName, String ownerId){
        if(groupName == null || groupName.trim().isEmpty()) return Result.fail("群名不得为空！");
        if(ownerId == null) return Result.fail("群主不得为空！");
        if(groupId == null) return Result.fail("系统出了bug，群号生成失败！");
        int k = privateMessageMapper.establishGroup(groupId, groupName, ownerId);
        if(k == 0) return Result.fail("建立失败！");
        //把群主拉进群，插入 group_member 表
        privateMessageMapper.addGroupMember(groupId, ownerId);
        return Result.success("建立成功", Map.of("groupId", groupId));
    }
    //在原有的群里拉人
    //在原有的群里拉人
    @Transactional(rollbackFor = Exception.class) //加上事务，保证拉人和通知的一致性
    public Result<Map<String,Object>> addGroupMember(String groupId, String userId, String fromUser){
        if (groupId == null || groupId.isBlank()) return Result.fail("群号不能为空！");
        if (userId == null || userId.isBlank()) return Result.fail("用户不得为空！");
        if (fromUser == null || fromUser.isBlank()) return Result.fail("邀请人不能为空！");

        //校验被拉的人是否存在
        if (privateMessageMapper.countUser(userId) == 0) return Result.fail("用户不存在，无法拉入群聊！");
        //顺便校验一下邀请人（群主）是否存在，防止 fromUser 乱传导致通知表外键报错
        if (privateMessageMapper.countUser(fromUser) == 0) return Result.fail("邀请人不存在！");

        //拉人入库（加了 INSERT IGNORE，重复拉不会报错，返回 0 说明已经在了）
        int k = privateMessageMapper.addGroupMember(groupId, userId);
        if (k == 0) return Result.fail("该用户已经在群里了！");

        //发送群邀请通知
        try {
            String groupName = privateMessageMapper.selectGroupName(groupId);
            if (groupName == null || groupName.isBlank()) groupName = "新群聊";
            String notifyId = new RandomlyCreateID().createId();
            privateMessageMapper.insertGroupInviteNotify(notifyId, userId, fromUser, groupId, "你已被加入群聊：" + groupName);
        } catch (Exception e) {
            //就算通知发失败（比如外键问题），也不能影响拉人这个主业务，打日志记录一下即可
            log.error("发送入群通知失败, groupId={}, userId={}", groupId, userId, e);
        }
        return Result.success("成功！", Map.of("userId", userId));
    }

    // 兼容旧调用
    public Result<Map<String,Object>> addGroupMember(String groupId, String userId){
        return addGroupMember(groupId, userId, "system");
    }
    //查找群主
    public String selectGroupOwner(String groupId){
        return privateMessageMapper.selectGroupOwner(groupId);
    }
    //踢人，只有群主能踢
    public Result<Map<String,Object>> removeGroupMember(String groupId,String userId,String groupOwner){
        String isOwner=selectGroupOwner(groupId);
        if(!Objects.equals(isOwner, groupOwner)) return Result.fail("非群主不能踢人！");
        if(userId==null) return Result.fail("被踢的用户不能为空！");
        int k= privateMessageMapper.removeGroupMember(groupId, userId);
        if(k==0) return Result.fail("踢人失败！");
        return Result.success("踢人成功！",Map.of("userId",userId));
    }
    //查看群聊消息（me=当前查看的人，本人已软删除的消息不再返回给他）
    public List<Map<String,Object>> selectGroupMessage(String groupId, String me){
        return privateMessageMapper.selectGroupMessage(groupId, me);
    }
    /**
     * @since 2026/11/10/21:30（2026/11/14 支持删除他人消息）
     * @author Conan Doyle
     * @功能: 群聊消息软删除：任何群成员都能把任意消息从"自己的视图"里删掉，其他群友照常可见。
     *        这不是撤回，消息本体不动。
     * @see #deleteFromMySide(String, String)
     */
    public Result<Map<String,Object>> deleteGroupMessageFromMySide(String msgId,String userId){
        if (msgId == null || msgId.isBlank() || userId == null || userId.isBlank())
            return Result.fail("参数错误");
        try{
            privateMessageMapper.deleteGroupMessageFromMySide(msgId, userId);   // 兼容旧 from_deleted
            privateMessageMapper.softDeleteMessage(userId, "group", msgId);     // 任意发送者都生效
            return Result.success("删除成功！",Map.of("success",true));
        }catch (DuplicateKeyException esq){
            return Result.success("已经删除过一次了！",Map.of("success",true));
        }
    }
    /**
     * @描述 向群中发消息。
     * @param msgId 消息ID
     * @param groupId 群号
     * @param fromUser 发送者
     * @param contents 消息内容
     * @param msgType 消息类型
     * @param mediaPath 媒体路径
     * 附带敏感词查询，prohibit_words是敏感词表
     * **/
    public Result<Map<String,Object>> sendMessageToGroup(String msgId,String groupId,
                                                         String fromUser,String contents,String msgType,String mediaPath){
        if(msgId==null||groupId==null||fromUser==null) return Result.fail("出bug了！");
        if(contents==null) return Result.fail("消息不能为空！");
        if(isContainsProhibitedWord(contents))
            return Result.fail("发的消息带有敏感词！");
        int k= privateMessageMapper.sendMessageToGroup(msgId, groupId, fromUser, contents, msgType, mediaPath);
        if(k==0) return Result.fail("发送失败!");
        return Result.success("发送成功！", Map.of("msgId", msgId, "contents", contents));
    }
    // 查询我加入的群
    public List<Map<String, Object>> selectMyGroups(String me) {
        return privateMessageMapper.selectMyGroups(me);
    }
    //把群聊信息插入DeepSeek里
    public Flux<String> selectGroupMessageForDeepSeek(ChatClient client, String groupId, String question) {
        //将阻塞查询包装进 Mono
        Mono<String> contextMono = Mono.fromCallable(() -> {
            List<Map<String, Object>> list = privateMessageMapper.selectGroupMessage(groupId, null);

            //过滤掉“正在阅读群聊并思考...”这种干扰信息
            if (list != null) {
                list = list.stream()
                        .filter(m -> !"正在阅读群聊并思考...".equals(m.get("contents")))
                        .collect(java.util.stream.Collectors.toList());
            }

            //如果历史记录超过 20 条，只截取最后 20 条（防止 Ollama 报 400 错误）
            if (list != null && list.size() > 20) {
                list = list.subList(list.size() - 20, list.size());
            }

            StringBuilder sb = new StringBuilder();
            if (list == null || list.isEmpty()) sb.append("当前群聊没有任何聊天记录。\n");
            else {
                for (Map<String, Object> map : list) {
                    Object senderName = map.get("senderName");
                    Object contents = map.get("contents");
                    Object createTime = map.get("create_time");
                    Object msgType = map.get("msg_type");
                    if ("image".equals(msgType) || "video".equals(msgType) || "voice".equals(msgType) || "emoji".equals(msgType))
                        contents = "[发送了一个" + msgType + "]";
                    sb.append("[").append(createTime).append("] ")
                            .append(senderName).append(": ")
                            .append(contents).append("\n");
                }
            }
            return sb.toString();
        }).subscribeOn(Schedulers.boundedElastic()); // 关键：切到弹性线程池

        String systemPrompt = """
            你是一个智能群聊助手。
            下面我为你提供了当前这个群的完整历史聊天记录，请仔细阅读。
            如果用户让你“总结”群聊内容，请提炼大家讨论的核心重点。
            如果用户是在向你提问或聊天，请结合群聊上下文，以群友的身份回答。
            不要暴露你是 AI 模型，除非用户明确询问。
            """;

        //等待上下文查询完成，再请求 DeepSeek
        return contextMono.flatMapMany(sb -> {
            String finalUserPrompt = "【群聊聊天记录如下】：\n" + sb + "\n【用户当前的提问】：" + question;
            return client.prompt().system(systemPrompt).user(finalUserPrompt).stream().content();
        });
    }
    /**
     * @描述
     *    寻找新的群主候选人（排除当前要退出的群主，并且绝对排除 AI_BOT）
     *    关于查找群主id的Mapper方法：String selectGroupOwner(String groupId)
     * **/
    // 退出群聊
    @Transactional(rollbackFor = Exception.class) // 涉及多张表更新，必须加事务
    public Result<Map<String,Object>> exitMyGroup(String groupId, String userId){
        if (groupId == null || userId == null) return Result.fail("参数错误");
        //查一下当前群主是谁
        String ownerId = privateMessageMapper.selectGroupOwner(groupId);
        if (ownerId == null) return Result.fail("群不存在！");
        //如果退出的人是群主，需要处理转让或解散
        if (Objects.equals(ownerId, userId)) {
            //找群里的其他活人（排除自己，绝对排除AI_BOT）
            List<String> candidates = privateMessageMapper.findNewOwnerCandidates(groupId, userId);

            if (candidates != null && !candidates.isEmpty()) {
                //还有别的活人，随机选一个接盘，转让群主
                Random random = new Random();
                String newOwnerId = candidates.get(random.nextInt(candidates.size()));
                privateMessageMapper.transferGroupOwner(groupId, newOwnerId);
            } else {
                //群里除了自己只剩下 AI_BOT 或者空无一人，直接解散群聊，查一下群内总人数（包含自己，可能包含AI_BOT）
                int countQ = privateMessageMapper.countGroupMembers(groupId);
                if (countQ <= 2) {
                    //只需要删掉主表chat_group，底下的group_member和group_message会自动被数据库清空
                    int deleteGroup = privateMessageMapper.deleteChatGroup(groupId);
                    if (deleteGroup == 0) return Result.fail("解散群聊失败，群可能已不存在");
                    return Result.success("群里只剩下你一个活人（或仅有AI助手），本次退出将彻底解散该群",
                            Map.of("group_id", groupId, "user_id", userId));
                }
                return Result.fail("系统异常：该群还有其他活人，未触发转让逻辑");
            }
        }

        //执行退群操作（普通人退群，或者群主已经成功转让后退群）
        int k = privateMessageMapper.exitMyGroup(groupId, userId);
        if (k == 0) return Result.fail("你不在这个群里，退群失败！");
        return Result.success("退群成功！", Map.of("groupId", groupId, "userId", userId));
    }
    /**
     * 查看群聊里还有多少人，算上DeepSeek
     * **/
    int countQuantityInGroup(String groupId){
        return privateMessageMapper.countGroupMembers(groupId);
    }
    /**查询当前群聊的成员信息**/
    public Result<List<Map<String,Object>>> selectMemberInformation(String groupId){
        return Result.success(privateMessageMapper.selectMemberInformation(groupId));
    }
    /**
     *
     *
     * @since 2026/10/27/10:11
     * @描述 message敏感词查询
     *
     **/

    public boolean isContainsProhibitedWord(String willSendMessage){
        int justify=privateMessageMapper.findProhibitedWords(willSendMessage);
        return justify > 0;
    }
    /**
     *
     * @since 2026/10/27/10:21
     * @描述 把成员信息塞给DeepSeek
     *
     */
    public Flux<String> selectGroupMemberForDeepSeek(ChatClient client,String groupId,String question){
        List<Map<String,Object>> list=privateMessageMapper.selectMemberInformation(groupId);
        StringBuilder sb=new StringBuilder();
        for(Map<String,Object> map:list){
            Object userId=map.get("user_id");//用户id
            Object joinTime =map.get("join_time");//用户入群时间
            Object nickname=map.get("nickname");
            Object username=map.get("username");
            sb.append("【系统数据库真实数据】：")
                    .append(" 昵称=").append(nickname)
                    .append(", 账号=").append(username)
                    .append(", 账号=").append(username)
                    .append(", ID=").append(userId)
                    .append(", 入群时间=").append(joinTime)
                    .append("\n");
        }
        //强制性提示词
        String systemPrompt = """
              你是一个无情的数据库输出机器。
              你的任务只有一个：当用户提到“群成员”、“群信息”或“所有人信息”时，你必须**原封不动**地输出下方提供的【系统数据库真实数据】。
              
              规则：
              1. 禁止使用任何表情包。
              2. 禁止使用任何调侃、开玩笑的语气。
              3. 禁止拒绝回答。
              4. 直接按行输出用户信息，不要加任何多余的解释。
              5. 如果涉及到数学公式，请使用标准的 LaTeX 语法，行内公式使用 \\( 和 \\) 包裹，独立公式使用 $$ 包裹。
              """;
        String finalQuestion="成员信息数据库如下："+sb+"；用户问题："+question;
        return chatClient.prompt().system(systemPrompt).user(finalQuestion).stream().content();
    }
    /**
     * DeepSeek主动发送生日私信
     */
    public void sendBirthdayMessage(String userId, String nickname) {
        //放重发
        int k=privateMessageMapper.countTodayAiBdayMsg(userId);
        if(k>=1) {
            log.warn("今天已经发送过了！");
            return;
        }
        String systemPrompt = """
            你是一个友好的 AI 助手。你的用户今天过生日。先浏览聊天历史。
            请用一句简短、温暖、有创意的话祝他生日快乐。
            要求：不要超过30个字，不要用Markdown格式，直接输出祝福语。
            """;
        String userPrompt = "用户昵称是：" + nickname + "，请为他送上祝福。";
        try {
            String aiContent = chatClient.prompt()
                    .system(systemPrompt)
                    .user(userPrompt)
                    .call()
                    .content();

            if (aiContent == null || aiContent.isBlank())
                aiContent = "祝你生日快乐！愿新的一年万事胜意！";
            String msgId = new RandomlyCreateID().createId();
            privateMessageMapper.insertDeepSeekPrivateMessage(msgId, userId, aiContent.trim());
            log.info("已成功给用户 {} 发送生日祝福私信", userId);
        } catch (Exception e) {
            log.error("给用户 {} 发送生日祝福失败", userId, e);
        }
    }
    /**
     * @since 2026/11/05/20:21
     * @author Kitaajya/Conan Doyle
     * @功能: 私信屏蔽
     * @table: private_message_block
     * **/
    //私信屏蔽
    public Result<Map<String,Object>> blockUserInPrivateMessage(String upId, String userId) {
        int rows = privateMessageMapper.blockUserInPrivateMessage(upId, userId);
        if(rows == 0)
            return Result.fail("你已经禁止过这个用户私信了！");
        return Result.success("禁止成功！", Map.of("upId", upId, "userId", userId));
    }
    //解除私信屏蔽
    public Result<Map<String,Object>> unblockUserInPrivateMessage(String upId, String userId) {
        int rows = privateMessageMapper.unblockUserInPrivateMessage(upId, userId);
        if(rows == 0)
            return Result.fail("你已经解禁过这个用户私信了！");
        return Result.success("解禁成功！", Map.of("upId", upId, "userId", userId));
    }
    /**我屏蔽了谁（前端刷新/换浏览器后恢复"屏蔽/解除屏蔽"按钮状态用）**/
    public List<String> selectBlockedUsersInPrivateMessage(String upId) {
        if (upId == null || upId.isBlank()) return List.of();
        List<String> ids = privateMessageMapper.selectBlockedUserIdsInPrivateMessage(upId);
        return ids == null ? List.of() : ids;
    }

    /**
     * @since 2026/11/10/15:00
     * @功能: 群聊消息撤回。仅发送者本人、发送后 timeWithdraw 秒内、且未撤回过的消息可撤回。
     *        撤回后正文清空、媒体清空、msg_type 重置为 text，前端显示"消息已撤回"。
     * @see #withdraw(String, String, int)
     */
    public Result<Map<String,Object>> withdrawGroupMessage(String msgId,String userId,int timeWithdraw){
        try {
            int k=privateMessageMapper.withdrawGroupMessage(msgId, userId, timeWithdraw);
            if(k>0)
                return Result.success("撤回成功！",Map.of("msgId",msgId,"userId",userId,"time",timeWithdraw));
        }catch (DuplicateKeyException esq){
            return Result.success("不允许重复撤回！",Map.of("msgId",msgId,"userId",userId,"time",timeWithdraw));
        }
        return Result.fail("撤回失败！");
    }
    /**
     * @since 2026/11/12
     * @功能: 用户上传表情包。文件已由 Controller 落盘，这里只做校验 + 入库。
     * @param ownerId   上传者
     * @param fileName  落盘后的文件名（建议带 user/ 前缀，如 "user/aB3k.png"）
     * @param rawName   用户可读名，缺省取文件名去扩展名
     */
    @Transactional
    public Result<Map<String,Object>> uploadUserEmoji(String ownerId, String fileName, String rawName) {
        if (ownerId == null || ownerId.isBlank()) return Result.fail("用户不能为空");
        if (fileName == null || fileName.isBlank()) return Result.fail("文件名不能为空");
        // 先确认上传者真实存在：user_emoji 有外键，直接插入会抛 500 且留下已落盘的孤儿图片
        if (privateMessageMapper.countUser(ownerId) == 0) return Result.fail("用户不存在，无法上传表情");
        //扩展名白名单：表情只放图片，别让用户传mp4进来
        String ext = fileName.contains(".")
                ? fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase()
                : "";
        if (!List.of("png","jpg","jpeg","gif","webp").contains(ext))
            return Result.fail("表情只支持png/jpg/jpeg/gif/webp");
        // 防重复：同一人同一文件只传一次
        if (privateMessageMapper.countUserEmojiFile(ownerId, fileName) > 0)
            return Result.fail("这个表情你已经上传过了");
        String name = (rawName == null || rawName.isBlank())
                ? fileName.substring(fileName.lastIndexOf('/') + 1,
                fileName.lastIndexOf('.') > 0 ? fileName.lastIndexOf('.') : fileName.length())
                : rawName.trim();
        if (name.length() > 50) name = name.substring(0, 50);
        String emojiId = new RandomlyCreateID().createId();
        int k = privateMessageMapper.insertUserEmoji(emojiId, ownerId, name, fileName);
        if (k == 0) return Result.fail("上传失败");
        return Result.success("上传成功", Map.of("emojiId", emojiId, "fileName", fileName, "name", name));
    }

    /**
     * @since 2026/12/27/16:19
     * @author Conan Doyle
     * @说明1: 如果在群聊或私信中用户遇到读不懂的message了，右键召唤DeepSeek询问。召唤标识：问AI。此外，把原来的“删除、撤回”
     * 等功能也都修改到右键里，不再显示使用。AI会解释用户指定的message。指定的message不限于自己发的或是他人发的，也就是说，任
     * 何message都可以召唤DeepSeek来解释。当然，必须不能触发违禁词，否则DeepSeek直接返回“我不能回答此问题”。DeepSeek的回
     * 答不入库，也就是说它是实时的功能，解答用完就销毁了。用户不能对表情包、图片提问。但是可以对doc文档提问，DeepSeek会浏览doc
     * 文档。此方法只面向群聊，且谁召唤的DeepSeek，只向谁展示，不对外公开，也就是说，其他人无法看到你是否召唤了DeepSeek，也无法
     * 看到DeepSeek的回答。
     *
     * @说明2: 由于之前设计了用户可以单方面删除消息，即用户A，B，C……删除了messageId1，messageId2，messageId3……，不影响其他没有
     * 删除messageId为messageId1，messageId2，messageId3……的用户查看这些message，那么不考虑软删除的影响，因为软删除后，message
     * 不会再次显示到进行过有效删除后的用户的前端界面上。
     * 
     * @see #selectGroupMessageForDeepSeek(ChatClient, String, String)
     * 
     * 
     * @设计想法: 由于用户右键某条message选择召唤了DeepSeek，那就只对该用户展示DeepSeek的回答，因此，用到以下形参：
     * {@code ChatClient client,String messageId,String userId}
     * @param client 召唤DeepSeek
     * @param groupId 若召唤DeepSeek，首先得拿到群聊id
     * @param messageId 右键message_id为messageId的message
     * @param userId 用户user_id为userId的用户id，DeepSeek只向此用户（我，且只能是我）展示
     * <div>
     * 群聊message表：
     * <pre>
     *     {@code
     *     CREATE TABLE IF NOT EXISTS group_message (
     *         msg_id      VARCHAR(13)  NOT NULL,              -- 消息ID
     *         group_id    VARCHAR(13)  NOT NULL,              -- 发到哪个群
     *         from_user   VARCHAR(13)  NOT NULL,              -- 谁发的
     *         contents    VARCHAR(500) NOT NULL,              -- 消息正文
     *         msg_type    VARCHAR(10)  NOT NULL DEFAULT 'text' COMMENT '消息类型：text / image / video / emoji',
     *         media_path  VARCHAR(500) NULL                   COMMENT '媒体文件名',
     *         create_time DATETIME     DEFAULT CURRENT_TIMESTAMP,
     *         PRIMARY KEY (msg_id),
     *         KEY idx_gmsg_group (group_id, create_time),     -- 拉取群聊天记录走索引
     *         CONSTRAINT fk_gmsg_group FOREIGN KEY (group_id)
     *             REFERENCES chat_group(group_id) ON DELETE CASCADE,
     *         CONSTRAINT fk_gmsg_from FOREIGN KEY (from_user)
     *             REFERENCES user_information(user_id) ON DELETE CASCADE
     * ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;}
     * </pre>
     * @see #selectGroupMessage(String, String)
     *
     *
     *
     * @see #deleteGroupMessageFromMySide(String, String)
     * @see #deleteFromMySide(String, String)
     *
     * </div>
     */
    public Flux<String> askMessage2DeepSeek(ChatClient client, String groupId, String messageId, String userId) {
        List<Map<String,Object>> messages = privateMessageMapper.selectGroupMessage(groupId, userId);

        String targetContent = null;
        StringBuilder context = new StringBuilder();

        for (Map<String,Object> map : messages) {
            String msgId = String.valueOf(map.get("msg_id"));
            String contents = String.valueOf(map.get("contents"));
            String senderName = String.valueOf(map.get("senderName"));
            if (msgId.equals(messageId)) targetContent = contents;
            context.append("[").append(msgId).append("] ")
                    .append(senderName).append(": ")
                    .append(contents).append("\n");
        }

        if (targetContent == null || targetContent.isBlank())
            return Flux.just("未找到该消息，或消息已撤回/已删除。");

        String systemPrompt = """
            你是群聊消息解答助手。用户会指定一条群聊消息进行提问。
            请结合以下两方面回答：
            1. 总结该消息的内容，提炼核心重点；
            2. 结合群聊上下文，解释该消息的含义或涉及的概念。
            """;
        String userPrompt = """
            群聊上下文如下：
            %s

            用户提问的目标消息是：
            [%s] %s

            请解释这条消息的意思，并总结其核心重点。
            """.formatted(context, messageId, targetContent);

        return client.prompt()
                .system(systemPrompt)
                .user(userPrompt)
                .stream()
                .content();
    }
}
