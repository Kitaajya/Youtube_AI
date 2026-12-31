package org.designer.youtube.service;

import jakarta.annotation.Nonnull;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.apache.ibatis.annotations.Param;
import org.designer.youtube.RandomlyCreateID;
import org.designer.youtube.common.Result;
import org.designer.youtube.entity.UserInformation;
import org.designer.youtube.mapper.UserInformationMapper;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class UserInformationService {
    private final UserInformationMapper userInformationMapper;
    private final RandomlyCreateID randomlyCreateID;
    private final IpLocationService ipLocationService;

    //注册账号
    public Map<String,Object> createNewAccount(String username, String password,
                                               String nickname, String email, String phone,
                                               HttpServletRequest request){
        //用户名查重，避免唯一键冲突
        if(userInformationMapper.selectByUsername(username) != null)
            return Map.of("success", false, "message", "用户名已存在");

        //先生成、查重，撞了就重生成，直到不重复
        String userId;
        do {
            userId = randomlyCreateID.createId();
        } while (userInformationMapper.isDuplicate(userId) > 0);

        //再插入（只插一次）
        try {
            int k = userInformationMapper.createNewAccount(userId, username, password, nickname, email, phone,
                    ipLocationService.resolveFromRequest(request));
            if(k == 0) return Map.of("success", false, "message", "创建失败");
            return Map.of("success", true, "message", "创建成功");
        } catch (DuplicateKeyException e){
            //并发下仍可能撞唯一键，兜底返回友好提示
            return Map.of("success", false, "message", "用户名已存在");
        }
    }

    //登录
    public Map<String,Object> login(String username, String password, HttpServletRequest request){
        UserInformation user = userInformationMapper.selectByUsername(username);
        if(user == null)
            return Map.of("success", false, "message", "用户不存在");
        if(!user.getPassword().equals(password))
            return Map.of("success", false, "message", "密码错误");

        // 合规要求：登录时刷新账号 IP 属地，账号信息页展示
        String ipLocation = ipLocationService.resolveFromRequest(request);
        try {
            userInformationMapper.updateIpLocation(user.getUserId(), ipLocation);
        } catch (Exception ignored) {
        }

        Map<String,Object> data = new HashMap<>();
        data.put("success", true);
        data.put("message", "登录成功");
        data.put("userId", user.getUserId());
        data.put("nickname", user.getNickname());
        data.put("ipLocation", ipLocation);
        return data;
    }

    //我关注了谁
    public List<Map<String,Object>>selectIFollowWhom(String me){
        return userInformationMapper.selectIFollowWhom(me);
    }
    //谁关注了我
    public List<Map<String,Object>> selectMyFans(String me){
        return userInformationMapper.selectMyFans(me);
    }
    //我关注了up主
    public Result<Map<String,Object>> follow(@Nonnull String me,@Nonnull String upId){
        if(me.equals(upId)) return Result.fail("不能关注自己！");
        try{
            int k=userInformationMapper.follow(me, upId);
            if(k==1) return Result.success("关注成功", Map.of("success", true));
        }catch (DuplicateKeyException esq){
            return Result.success("已经关注过了！",Map.of("success",true));
        }
        return Result.fail("关注失败！");
    }
    /**
     * //我取关up主，我原本是此up主的粉丝，现在不是了
     *     @Delete("""
     *     DELETE FROM subscription WHERE fan_id=#{me} AND up_id=#{upId}
     *     """)
     *     int unfollow(@Param("me") String me,@Param("upId") String upId);
     * **/
    //我取关up主，我原本是此up主的粉丝，现在不是了
    public Result<Map<String,Object>>unfollow(@Nonnull String me,@Nonnull String upId){
        if(me.equals(upId)) return Result.fail("谁的小巧思能取关自己！");
        int k=userInformationMapper.unfollow(me, upId);
        if(k==0){
            //DELETE 影响 0 行 = 本来就没关注过，不算错误（与 cancelLike"还没有点过赞"同口径）
            return Result.success("还没有关注过他！",Map.of("success",true));
        }
        return Result.success("取关成功！",Map.of("success",true));
    }

    /**
     * 把数据库的信息喂给DeepSeek
     * **/
    public Flux<String> getUserInformationForDeepSeek(ChatClient client,String question){
        List<Map<String,Object>> information=userInformationMapper.getUserInformationForDeepSeek();
        StringBuilder k=new StringBuilder();
        if(information==null||information.isEmpty()) k.append("当前数据库没有任何内容！");
        else{
            for(Map<String,Object> map:information){
                Object userId=map.get("user_id");
                Object username=map.get("username");
                //Object password=map.get("password");
                Object nickname=map.get("nickname");
                Object phone=map.get("phone");
                Object createTime=map.get("create_time");
                k.append("用户").append(username).append("的id为").append(userId)
                        .append("，登录密码：")
                        //.append(password)
                        .append(",昵称为").append(nickname).append("，注册的电话号为").append(phone)
                        .append(",注册时间：").append(createTime);
            }
        }
        String systemPrompt= """
                    首先，你是一个智能的DeepSeek，明确你的身份！
                    其次，我是总站站长，我需要你调用我塞给你的数据库帮我查询指定的信息！
                    如果询问内容与数据库不相符，证明我没有在问数据库信息，而是在（比如数学题、写代码、日常聊天）相关内容！你要如实回答！
                    """;
        String getK="主要信息如下："+k+"用户提问的内容是："+question;
        return client.prompt().system(systemPrompt).user(getK).stream().content();
    }
    /**
     * 添加 nickname 审核功能。
     *
     * @implSpec 实现需对 nickname 进行敏感词审核，
     *           具体规则参见 {@link #countProhibitedWords(String)}。
     * @since 2026/10
     * @see #countProhibitedWords(String)
     */
    public int countProhibitedWords(String nickname){
        int k=userInformationMapper.countProhibitedWords(nickname);
        return Math.max(k, 0);
    }
    /**
     * @implSpec 修改nickname，
     * @see #editNickname(String, String)
     * **/
    public Result<Map<String,Object>> editNickname(String newNickname,String userId){
        int k=userInformationMapper.editNickname(newNickname,userId);
        if(k==0) return Result.fail("修改失败！");
        return Result.success("修改成功！",Map.of("newNickname",newNickname,"userId",userId));
    }
    /**
     * 修改个人简介（播放页右侧作者卡、频道页头部共用这一列）。
     * 这里不用 UPDATE 的受影响行数判成败：把简介改成和原来一样的值时，
     * MySQL 返回 0 行变更，会被误判成"修改失败"，所以只校验用户是否存在。
     * **/
    public Result<Map<String,Object>> editSignature(String signature,String userId){
        if(userId==null || userId.isBlank()) return Result.fail("用户 ID 不能为空");
        Map<String,Object> u = userInformationMapper.selectUserBrief(userId);
        if(u==null || u.isEmpty()) return Result.fail("用户不存在");
        String text = signature == null ? "" : signature.trim();
        if(text.length() > 150) return Result.fail("简介最多 150 个字符");
        userInformationMapper.editSignature(text.isEmpty() ? null : text, userId);
        return Result.success(text.isEmpty() ? "简介已清空" : "简介已更新",
                Map.of("userId", userId, "signature", text));
    }
    /**
     * 把违规的昵称变成先知白兑换码
     *
     */
    public Result<Map<String,Object>> editProhibitedNickname(String userId){
        String listName = userInformationMapper.getNickname(userId);
        if(userInformationMapper.countProhibitedWords(listName)>0)
            userInformationMapper.editNickname(randomlyCreateID.createId(),userId);
        return Result.success("你现在的昵称如下：",Map.of("nickname",listName,"userId",userId));
    }
    /**
     * 添加出生日期
     *
     * **/
    public Result<Map<String,Object>> addBirthday(LocalDateTime birthday,String userId){
        int k=userInformationMapper.addBirthday(birthday,userId);
        if(k==0) return Result.fail("添加失败！");
        return Result.success("添加成功！",Map.of("birthday",birthday));
    }
    /**
     * 查看我的生日
     * **/
    public Result<List<Map<String,Object>>> selectMyBirthday(String userId){
        if(userInformationMapper.selectMyBirthday(userId).isEmpty()) return Result.fail("当前未添加你的生日！");
        return Result.success(userInformationMapper.selectMyBirthday(userId));
    }
    /**
     * 查出今天过生日的人
     *
     * **/
    public List<Map<String,Object>> selectTodayBirthdayUsers(){
        return userInformationMapper.selectTodayBirthdayUsers();
    }

    /**
     * 模糊搜索用户
     * **/
    public Result<List<Map<String, Object>>> searchUsers(String keyword){
        return Result.success(userInformationMapper.searchUsers(keyword));
    }

    /**
     * 按 userId 取用户简要资料（频道页标题/头像用）。
     * 频道页入参只有一个 userId，昵称必须由后端给，不能靠前端猜或 URL 传参，
     * 否则从 @ 提及、动态卡片进来就只剩一个写死的 "UP主"。
     */
    public Result<Map<String, Object>> selectUserInfo(String userId){
        if (userId == null || userId.isBlank()) return Result.fail("用户 ID 不能为空");
        Map<String, Object> row = userInformationMapper.selectUserBrief(userId);
        if (row == null || row.isEmpty()) return Result.fail("用户不存在");
        return Result.success(row);
    }

    /**
     *
     * @since  2026/11/06/16:10
     * @author
     * Conan Doyle
     * @功能:
     * 添加视频会员功能，我加入到youtuber的VIP，可以看youtuber的特定视频（VIP视频）
     *
     * **/
    public Result<Map<String,Object>> joinYoutuberSpecialVideoVIP(String myUserId, String youtuberId){
        if (myUserId == null || myUserId.isBlank()) return Result.fail("观众ID不能为空");
        if (youtuberId == null || youtuberId.isBlank()) return Result.fail("UP主ID不能为空");
        if (myUserId.equals(youtuberId)) return Result.fail("不能给自己开通会员！");
        if(userInformationMapper.isYoutuberVip(myUserId, youtuberId)!=0) return Result.fail("你已经是会员了！");
        //if (userInformationMapper.countUser(youtuberId)==0) return Result.fail("UP主不存在！");
        try {
            int k = userInformationMapper.joinYoutuberSpecialVideoVIP(myUserId, youtuberId);
            if (k==0) return Result.fail("加入失败");
            return Result.success("加入成功",
                    Map.of("myUserId", myUserId, "youtuberId", youtuberId));
        } catch (DuplicateKeyException e) {
            return Result.success("已经是该UP主的会员了",
                    Map.of("myUserId", myUserId, "youtuberId", youtuberId));
        }
    }
    // 我是不是这位UP主的会员（>0 表示是）
    public Result<Map<String,Object>>isYoutuberVip(String myUserId,String youtuberId){
        if(myUserId.equals(youtuberId)) return Result.fail("自己不能给自己会员！");
        if(myUserId.isEmpty()) return Result.fail("请添写自己的id！");
        if(youtuberId.isEmpty()) return Result.fail("youtuber的id不能为空！");
        if(userInformationMapper.isYoutuberVip(myUserId, youtuberId)>0)
            return Result.success("你是他的会员！",Map.of("myUserId",myUserId,"youtuberId",youtuberId));
        return Result.fail("你不是youtuber的会员");
    }
    // 退出某位UP主的会员
    public Result<Map<String,Object>> quitYoutuberVip(String myUserId,String youtuberId){
        if (myUserId == null || myUserId.isBlank()) return Result.fail("观众ID不能为空");
        if (youtuberId == null || youtuberId.isBlank()) return Result.fail("UP主ID不能为空");
        if (myUserId.equals(youtuberId)) return Result.fail("不能给自己开通会员！");
        if(userInformationMapper.isYoutuberVip(myUserId, youtuberId)==0) return Result.fail("你不是他/她的会员");
        try {
            int k = userInformationMapper.quitYoutuberVip(myUserId, youtuberId);
            if (k==0) return Result.fail("退出失败");
            return Result.success("退出成功",
                    Map.of("myUserId", myUserId, "youtuberId", youtuberId));
        } catch (DuplicateKeyException e) {
            return Result.success("已经不是该UP主的会员了",
                    Map.of("myUserId", myUserId, "youtuberId", youtuberId));
        }
    }
    // 某位UP主的所有会员列表（UP主后台查看用）
    public Result<List<Map<String,Object>>> selectYoutuberVipList(String youtuberId){
        return Result.success(userInformationMapper.selectYoutuberVipList(youtuberId));
    }
    /**
     * @since 2026/11/07/10:26
     * @author Conan Doyle
     * @功能: 添加用户头像。如果用户不添加头像，默认用首字母或汉字第一个字
     * **/
    public Result<Map<String,Object>> addAvatar(String userId,String avatar){
        try {
            int k=userInformationMapper.addAvatar(userId,avatar);
            if(k!=0) return Result.success("添加成功！",Map.of("userId",userId,"avatar",avatar));
        }catch (DuplicateKeyException esq){
            return Result.success("你已经添加过了！",Map.of("userId",userId,"avatar",avatar));
        }
        return Result.fail("添加失败！");
    }
    //查看头像
    public Result<List<Map<String,Object>>> selectAvatar(String userId){
        return Result.success(userInformationMapper.selectAvatar(userId));
    }

    /**
     *
     * @since 2026/11/17/21:20
     * @author Conan Doyle
     * @功能: 用户一个手机号可以添加多个账号，最多添加5个
     * **/
    //当前手机号的账号个数
    public int countAccountsByPhone(String phone){
        return userInformationMapper.countAccountsByPhone(phone);
    }
    //大号id
    public List<Map<String,Object>> selectMainUserIdByPhone(String phone){
        return userInformationMapper.selectMainUserIdByPhone(phone);
    }
    // 判断某 user_id 是不是该手机号下的小号（不是大号即小号）
    public Result<Map<String, Object>> isSubAccount(@Param("userId") String userId, @Param("phone") String phone){
        int k=userInformationMapper.isSubAccount(userId,phone);
        if(k==0) return Result.fail("当前账号不是你的号，注意甄别");
        return Result.success("当前账号是你的号",Map.of("userId",userId,"phone",phone));
    }

    /**
     * 添加小号：一个手机号最多 6 个账号（1 大号 + 5 小号）
     * 调用前应先校验手机号、昵称违禁词、userId 不重复等
     * @return 1 成功；0 表示已达上限（未插入）
     */
    public Result<Map<String,Object>> addTheOtherAccounts(String userId,String username,String password,
                                                          String nickname,String email,String phone){
        try {
            int k=userInformationMapper.addTheOtherAccounts(userId, username, password, nickname, email, phone);
            if(k!=0) return Result.success("添加成功！",Map.of("phone",phone,"userId",userId));
        }catch (DuplicateKeyException esq){
            // 唯一键只有 username（全局唯一、大小写不敏感）和主键 user_id。
            // 13 位随机 userId 撞车概率可忽略，所以这里基本就是「用户名已存在」，
            // 且很可能就是他自己的大号/小号 —— 直接把话说清楚，别让用户改十遍用户名。
            return Result.fail("用户名「" + username + "」已经被占用了（可能就是你的大号或另一个小号），小号必须用一个全新的用户名");
        }
        // 走到这里说明 INSERT ... WHERE COUNT(*) < 6 没命中任何行 = 名额已满
        return Result.fail("添加失败：同一个手机号最多绑定 6 个账号（1 个大号 + 5 个小号）");
    }
    /**
     * 用户名可用性检查（给「添加小号」表单做提交前预检）。
     * username 是全局唯一键，跨手机号也不能重名，所以这里不带 phone 条件。
     */
    public Result<Map<String,Object>> checkUsername(String username){
        if(username==null || username.isBlank()) return Result.fail("用户名不能为空！");
        String name = username.trim();
        if(userInformationMapper.countByUsername(name)>0)
            return Result.fail("用户名「" + name + "」已经被占用了，换一个试试");
        return Result.success("用户名可用！", Map.of("username", name));
    }

    /**
     * 删除小号：只能删小号，不能删大号；且必须同手机号，防止越权删别人账号
     * @return 1 成功；0 表示不存在 / 是大号 / 手机号不匹配
     */
    public Result<Map<String,Object>> deleteSubAccount(String userId,String phone){
        try {
            int k=userInformationMapper.deleteSubAccount(userId, phone);
            if(k!=0) return Result.success("删除成功！",Map.of("userId",userId,"phone",phone));
        }catch (DuplicateKeyException esq){
            return Result.success("你已经删除过一次了！",Map.of("userId",userId,"phone",phone));
        }
        return Result.fail("删除失败：只能删除同一手机号下的小号，大号不能删除（也可能是该账号已不存在）");
    }

    /**
     * 查询某个账号所在手机号下的全部账号（大号在最前），供前端「账号与小号」页使用。
     * 返回值里 extra 附带 count / max / mainUserId / phone，前端一次请求就能画完整页。
     * 供前端展示和删除按钮使用，不含密码。
     */
    public Result<Map<String,Object>> selectAccountsByUserId(String userId){
        List<Map<String,Object>> accounts = userInformationMapper.selectAccountsByUserId(userId);
        if(accounts==null || accounts.isEmpty()) return Result.fail("账号不存在！");

        // 取第一条（最早的）作为大号；列表只有一条时它自己就是大号
        Map<String,Object> first = accounts.get(0);
        Object mainUserId = first.get("userId");
        if(mainUserId==null) mainUserId = first.get("user_id");
        Object phone = first.get("phone");

        Map<String,Object> data = new HashMap<>();
        data.put("accounts", accounts);
        data.put("count", accounts.size());
        data.put("max", 6);
        data.put("mainUserId", mainUserId);
        data.put("phone", phone);
        return Result.success("查询成功！", data);
    }
}