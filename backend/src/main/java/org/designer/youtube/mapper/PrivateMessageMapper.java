package org.designer.youtube.mapper;

import org.apache.ibatis.annotations.*;
import org.designer.youtube.entity.PrivateMessage;

import java.util.List;
import java.util.Map;

public interface PrivateMessageMapper {

    // 展示我和某人的完整对话，双向，按时间正序
    @Select("""
    SELECT pm0.msg_id       AS msgId,
           pm0.from_user    AS fromUser,
           pm0.to_user      AS toUser,
           pm0.contents,
           pm0.is_read      AS isRead,
           pm0.is_withdrawn AS isWithdrawn,
           pm0.from_deleted AS fromDeleted,
           pm0.msg_type     AS msgType,
           pm0.media_path   AS mediaPath,
           pm0.create_time  AS createTime,
           sender.avatar AS senderAvatar
    FROM private_message pm0
    LEFT JOIN user_information sender ON sender.user_id = pm0.from_user
    WHERE ((pm0.from_user=#{a} AND pm0.to_user=#{b}) OR (pm0.from_user=#{b} AND pm0.to_user=#{a}))
      AND NOT (pm0.from_user=#{a} AND pm0.from_deleted = 1)
      AND NOT EXISTS (SELECT 1 FROM message_soft_delete d
                      WHERE d.msg_id = pm0.msg_id AND d.scope = 'pm' AND d.user_id = #{a})
    ORDER BY pm0.create_time
    """)
    List<PrivateMessage> selectOurMessage(@Param("a") String a, @Param("b") String b);

    // 我发送私信（msgId 由 Service 调RandomlyCreateID填好再传进来）
    @Insert("""
    INSERT INTO private_message(msg_id, from_user, to_user, contents, is_read, msg_type)
    VALUES(#{msgId}, #{fromUser}, #{toUser}, #{contents}, 0, #{msgType})
    """)
    int send(PrivateMessage privateMessage);

    // 我的收件箱未读数（配合 idx_pm_inbox(to_user,is_read,...) 索引）；单方面删掉的消息不再计未读
    @Select("""
    SELECT COUNT(*) FROM private_message pm0
    WHERE pm0.to_user=#{me} AND pm0.is_read=0 AND pm0.is_withdrawn=0
      AND NOT EXISTS (SELECT 1 FROM message_soft_delete d
                      WHERE d.msg_id = pm0.msg_id AND d.scope = 'pm' AND d.user_id = #{me})
    """)
    int countUnread(@Param("me") String me);

    // 把某人发给我的消息标记已读
    @Update("""
    UPDATE private_message SET is_read=1
    WHERE to_user=#{me} AND from_user=#{other} AND is_read=0
    """)
    int markRead(@Param("me") String me, @Param("other") String other);

    // 我的会话列表：每个对话一行（最后一条消息 + 对方昵称 + 未读数），MySQL 8 窗口函数
    // 时间用 DATE_FORMAT 输出字符串，避免 Map 返回时 Timestamp 被序列化成毫秒数
    // 顺带把"对端"的昵称和头像 JOIN 出来：对端是动态的（我是发件人时是 to_user，
    // 否则是 from_user），所以 ON 条件里用 IF 判断；前端据此在会话列表显示头像。
    @Select("""
    SELECT pm.from_user AS fromUser, pm.to_user AS toUser, pm.contents, pm.is_read AS isRead, 
           pm.is_withdrawn AS isWithdrawn, pm.from_deleted AS fromDeleted, 
           DATE_FORMAT(pm.create_time, '%Y-%m-%d %H:%i:%S') AS createTime,
           peer.nickname AS peerName,
           peer.avatar   AS peerAvatar
    FROM private_message pm
    LEFT JOIN user_information peer
           ON peer.user_id = IF(pm.from_user = #{me}, pm.to_user, pm.from_user)
    WHERE (pm.from_user=#{me} OR pm.to_user=#{me})
      AND NOT (pm.from_user=#{me} AND pm.from_deleted = 1)
      AND NOT EXISTS (SELECT 1 FROM message_soft_delete d
                      WHERE d.msg_id = pm.msg_id AND d.scope = 'pm' AND d.user_id = #{me})
    ORDER BY pm.create_time DESC
""")
    List<Map<String, Object>> selectInbox(@Param("me") String me);

    // 查某个人发给我的未读消息数（同样排除我已单方面删掉的）
    @Select("""
    SELECT COUNT(*) FROM private_message pm0
    WHERE pm0.to_user=#{me} AND pm0.from_user=#{peer} AND pm0.is_read=0 AND pm0.is_withdrawn=0
      AND NOT EXISTS (SELECT 1 FROM message_soft_delete d
                      WHERE d.msg_id = pm0.msg_id AND d.scope = 'pm' AND d.user_id = #{me})
    """)
    int countUnreadFromPeer(@Param("me") String me, @Param("peer") String peer);


    //从我这里删除发出的信息，但是对方依旧能看得到。因为这不是撤回操作，软删除
    @Update("""
    UPDATE private_message
       SET from_deleted = 1
     WHERE msg_id = #{msgId}
       AND from_user = #{userId}
    """)
    int deleteFromMySide(@Param("msgId") String msgId, @Param("userId") String userId);
    /**
     * @since 2026/10/20
     * @author Conan Doyle
     * @功能: 撤回操作，规定timeWithdraw秒的时间内可以撤回信息，通常地，timeWithdraw==120s
     * 仅发送方本人、且发送时间在timeWithdraw秒内可撤回。撤回后正文清空，双方聊天记录显示"消息已撤回"**/
    @Update("""
    UPDATE private_message
       SET is_withdrawn = 1,
           contents     = '',
           msg_type     = 'text',
           media_path   = NULL
     WHERE msg_id    = #{msgId}
       AND from_user = #{userId}
       AND is_withdrawn = 0
       AND create_time >= DATE_SUB(NOW(), INTERVAL #{timeWithdraw} SECOND)
    """)
    int withdraw(@Param("msgId")        String msgId,
                 @Param("userId")       String userId,
                 @Param("timeWithdraw") int timeWithdraw);
    //私信功能要求不仅仅是可以互相发送文字，还可以发送视频与图片
    @Insert("""
    INSERT INTO private_message(msg_id, from_user, to_user, contents, is_read, msg_type, media_path)
    VALUES(#{msgId}, #{fromUser}, #{toUser}, #{contents}, 0, #{msgType}, #{mediaPath})
    """)
    int sendPictureOrVideo(PrivateMessage privateMessage);
    //发送表情包（msgType固定emoji，mediaPath存emoji_item里的 file_name）
    @Insert("""
    INSERT INTO private_message(msg_id, from_user, to_user, contents, is_read, msg_type, media_path)
    VALUES(#{msgId}, #{fromUser}, #{toUser}, '', 0, 'emoji', #{mediaPath})
    """)
    int sendEmoji(PrivateMessage privateMessage);
    //查看表情包（前端选择器用：只取上架的，按套图和排序展示）
    @Select("""
    SELECT emoji_id  AS emojiId,
           name,
           file_name AS fileName,
           pack,
           sort_no   AS sortNo
    FROM emoji_item
    WHERE enabled = 1
    ORDER BY pack, sort_no, emoji_id
    """)
    List<Map<String, Object>> selectEmojiList();
    //撤回表情包无需单独方法：通用 withdraw 按 msg_id 匹配、与 msg_type 无关，
    //会把 msg_type 重置回 text、media_path 清空，表情/图片/视频/文字均复用同一条 SQL。
    //表情包白名单
    @Select("SELECT COUNT(*) FROM emoji_item WHERE file_name = #{fileName} AND enabled = 1")
    int countEnabledEmoji(@Param("fileName") String fileName);
    /**表情包分析，把表情包数据库塞给AI**/
    @Select("""
    SELECT * FROM emoji_item
    """)
    List<Map<String,Object>> getPrivateMessageEmojiForDeepSeek();
    /**
     *
     * @since 2026/10/23/20:53
     * @描述 建立一个三人以上的群聊
     * @数据表 chat_group
     * **/
    //建群
    @Insert("""
    INSERT INTO chat_group(group_id, group_name, owner_id) 
    VALUES(#{groupId}, #{groupName}, #{ownerId})
    """)
    int establishGroup(@Param("groupId") String groupId,@Param("groupName") String groupName,@Param("ownerId") String ownerId);
    //在一个已建好的群里拉进来一个人
    //取消了ignore，Service层用于查重抛出异常
    @Insert("""
    INSERT INTO group_member(group_id,user_id) VALUES (#{groupId},#{userId})
    """)
    int addGroupMember(@Param("groupId") String groupId,@Param("userId") String userId);
    //查询群名称（发入群邀请通知时拼文案用）
    @Select("SELECT group_name FROM chat_group WHERE group_id = #{groupId}")
    String selectGroupName(@Param("groupId") String groupId);
    //校验用户是否真实存在（拉人前防脏数据：group_member 与 notification 都引用 user_information）
    @Select("SELECT COUNT(*) FROM user_information WHERE user_id = #{userId}")
    int countUser(@Param("userId") String userId);
    //写入一条“群聊邀请”通知：ref_id 存 groupId，供前端点击精确跳转到对应群
    @Insert("""
    INSERT INTO notification(notify_id,to_user,from_user,type,ref_id,contents)
    VALUES(#{notifyId},#{toUser},#{fromUser},'group_invite',#{groupId},#{contents})
    """)
    int insertGroupInviteNotify(@Param("notifyId") String notifyId,
                                @Param("toUser")   String toUser,
                                @Param("fromUser") String fromUser,
                                @Param("groupId")  String groupId,
                                @Param("contents") String contents);
    //查询群主号
    @Select(""" 
    SELECT owner_id FROM chat_group WHERE group_id = #{groupId}
    """)
    String selectGroupOwner(@Param("groupId") String groupId);
    //踢人，只有群主能踢
    @Delete("""
    DELETE FROM group_member WHERE group_id=#{groupId} AND user_id=#{userId}
    """)
    int removeGroupMember(@Param("groupId")String groupId,@Param("userId")String userId);
    //查看群聊消息
    //me = 当前查看的人：他本人已软删除的消息（from_deleted=1）不再返回给他，其他群友照常可见
    //IFNULL(#{me},'') 兼容 AI 总结等不传 me 的内部调用：me 为空时过滤条件恒不成立，等于不过滤
    @Select("""
    SELECT gm.msg_id, gm.group_id, gm.from_user,
           u.nickname AS senderName,
           gm.contents, gm.msg_type, gm.media_path,
           gm.is_withdrawn AS isWithdrawn,
           DATE_FORMAT(gm.create_time, '%Y-%m-%d %H:%i:%s') AS create_time,
           u.avatar AS senderAvatar
    FROM group_message gm
    LEFT JOIN user_information u ON gm.from_user = u.user_id
    WHERE gm.group_id = #{groupId}
      AND NOT (gm.from_user = IFNULL(#{me}, '') AND gm.from_deleted = 1)
      AND NOT EXISTS (SELECT 1 FROM message_soft_delete d
                      WHERE d.msg_id = gm.msg_id AND d.scope = 'group'
                        AND d.user_id = IFNULL(#{me}, ''))
    ORDER BY gm.create_time ASC
    """)
    List<Map<String,Object>> selectGroupMessage(@Param("groupId") String groupId, @Param("me") String me);
    // 向群聊中发消息
    @Insert("""
    INSERT IGNORE INTO group_message(msg_id, group_id, from_user, contents, msg_type, media_path)
    VALUES(#{msgId}, #{groupId}, #{fromUser}, #{contents}, #{msgType}, #{mediaPath})
    """)
    int sendMessageToGroup(
            @Param("msgId")     String msgId,
            @Param("groupId")   String groupId,
            @Param("fromUser")  String fromUser,
            @Param("contents")  String contents,
            @Param("msgType")   String msgType,
            @Param("mediaPath") String mediaPath
    );
    //查看我们的群聊
    //查询我加入的所有群（根据 group_member 表联查 chat_group）
    @Select("""
    SELECT g.group_id    AS groupId, 
           g.group_name  AS groupName, 
           g.owner_id    AS ownerId,
           DATE_FORMAT(g.create_time, '%Y-%m-%d %H:%i:%S') AS createTime
    FROM chat_group g
    INNER JOIN group_member gm ON g.group_id = gm.group_id
    WHERE gm.user_id = #{me}
    ORDER BY g.create_time DESC
    """)
    List<Map<String, Object>> selectMyGroups(@Param("me") String me);

    /**
     * 关于退群与群主转让
     * **/
    //退出群聊（删除成员记录）
    @Delete("""
    DELETE FROM group_member WHERE group_id = #{groupId} AND user_id = #{userId}
    """)
    int exitMyGroup(@Param("groupId") String groupId, @Param("userId") String userId);

    /**寻找新的群主候选人（排除当前要退出的群主，并且绝对排除 AI_BOT）**/
    @Select("""
    SELECT user_id FROM group_member 
    WHERE group_id = #{groupId} 
      AND user_id != #{excludeUserId} 
      AND user_id != 'AI_BOT'
    """)
    List<String> findNewOwnerCandidates(@Param("groupId") String groupId, @Param("excludeUserId") String excludeUserId);

    /**转让群主**/
    @Update("""
    UPDATE chat_group SET owner_id = #{newOwnerId} WHERE group_id = #{groupId}
    """)
    int transferGroupOwner(@Param("groupId") String groupId, @Param("newOwnerId") String newOwnerId);
    /**查看群聊里还有多少人，算上DeepSeek**/
    @Select("SELECT COUNT(*) FROM group_member WHERE group_id = #{groupId}")
    int countGroupMembers(@Param("groupId") String groupId);
    /**删除群的主信息 */
    @Delete("""
    DELETE FROM chat_group WHERE group_id = #{groupId}
    """)
    int deleteChatGroup(@Param("groupId") String groupId);
    /**
     * 删除群里的message
     * **/
    @Delete("""
    DELETE FROM group_message WHERE group_id=#{groupId}
    """)
    int deleteGroupMessage(@Param("groupId")String groupId);
    /**把所有人踢出群**/
    @Delete("""
    DELETE FROM group_member WHERE group_id=#{groupId}
    """)
    int deleteAllMember(@Param("groupId")String groupId);
    /**查看当前群里的成员信息，像微信那样**/
    @Select("""
    SELECT gm.user_id AS user_id, 
           gm.join_time AS join_time, 
           u.nickname AS nickname,
           u.username AS username
    FROM group_member gm
    LEFT JOIN user_information u ON gm.user_id = u.user_id
    WHERE gm.group_id = #{groupId}
    """)
    List<Map<String,Object>> selectMemberInformation(@Param("groupId")String groupId);
    /**
     * 判断用户发送的消息中是否包含违禁词
     * 查出来大于 0 就说明有违禁词
     */
    @Select("""
    SELECT COUNT(*) FROM prohibit_words 
    WHERE #{content} LIKE CONCAT('%', message, '%')
    """)
    int findProhibitedWords(@Param("content") String content);
    /**
     * @since  2026/10/31/19:08
     * @描述 如果今天是我的生日，那么DeepSeek也得主动私信我为我祝福。
     * 本接口主要实现DeepSeek主动发送私信的功能
     * **/
    @Insert("""
         INSERT IGNORE INTO private_message (msg_id, from_user, to_user, contents, msg_type)
         VALUES (#{msgId}, 'AI_BOT', #{toUser}, #{contents}, 'text')
     """)
    int insertDeepSeekPrivateMessage(@Param("msgId") String msgId,
                                     @Param("toUser") String toUser,
                                     @Param("contents") String contents);

    /**
     * 查询今天AI_BOT是否给该用户发过生日祝福，用于防重发。
     * 如果不加这个判断，那么每次刷新的时候总会发送祝福，这不是我们想要的
     */
    @Select("""
    SELECT COUNT(*) FROM private_message 
    WHERE from_user = 'AI_BOT' 
      AND to_user = #{userId} 
      AND contents LIKE '%生日%' 
      AND DATE(create_time) = CURDATE()
    """)
    int countTodayAiBdayMsg(@Param("userId") String userId);

    /**
     * @since 2026/11/05/20:21
     * @author Kitaajya/Conan Doyle
     * @功能: 私信屏蔽
     * @table: private_message_block
     * **/
    @Insert("""
    INSERT INTO private_message_block (user_id, blocked_user_id) VALUES (#{userId}, #{blockedUserId})
    ON DUPLICATE KEY UPDATE create_time = create_time
    """)
    //私信屏蔽
    int blockUserInPrivateMessage(@Param("userId") String userId,
                                  @Param("blockedUserId") String blockedUserId);
    //解除私信屏蔽
    @Delete("""
    DELETE FROM private_message_block WHERE user_id = #{userId} AND blocked_user_id = #{blockedUserId}
    """)
    int unblockUserInPrivateMessage(@Param("userId") String userId,
                                    @Param("blockedUserId") String blockedUserId);

    /**
     * @since 2026/11/06/13:47
     * @author Kitaajya/Conan Doyle
     * @功能: 检查接收方是否屏蔽了发送方 (查询 private_message_block 表)**/
    @Select("SELECT COUNT(*) FROM private_message_block WHERE user_id = #{toUser} AND blocked_user_id = #{fromUser}")
    int checkBlockStatus(@Param("toUser") String toUser, @Param("fromUser") String fromUser);

    /**我屏蔽了谁：前端刷新页面后恢复屏蔽状态用**/
    @Select("""
    SELECT blocked_user_id FROM private_message_block WHERE user_id = #{userId}
    """)
    List<String> selectBlockedUserIdsInPrivateMessage(@Param("userId") String userId);

    /**
     * @deprecated
     * */
    @Select("""
    SELECT from_user AS fromUser, to_user AS toUser, contents, is_read AS isRead, 
           is_withdrawn AS isWithdrawn, from_deleted AS fromDeleted, 
           DATE_FORMAT(create_time, '%Y-%m-%d %H:%i:%S') AS createTime
    FROM private_message
    WHERE (from_user=#{me} OR to_user=#{me})
      AND NOT (from_user=#{me} AND from_deleted = 1)
    ORDER BY create_time DESC
    """)
    List<Map<String, Object>> selectInbox_Duplicate(@Param("me") String me);

    /**
     * @since  2026/11/07/15:55
     * @author Conan Doyle
     *
     * @说明: 语音功能预备上线，打算用MP3传输到私信或群聊里
     * @deprecated
     * **/
    int demoMethodOrInterface();

    /**
     * @since 2026/11/10/15:00
     * @功能: 群聊消息撤回。仅发送者本人、发送后 timeWithdraw 秒内、且未撤回过的消息可撤回。
     *        撤回后正文清空、媒体清空、msg_type 重置为 text，前端显示"消息已撤回"。
     * @see #withdraw(String, String, int)
     */
    @Update("""
    UPDATE group_message
       SET is_withdrawn = 1,
           contents     = '',
           msg_type     = 'text',
           media_path   = NULL
     WHERE msg_id       = #{msgId}
       AND from_user    = #{userId}
       AND is_withdrawn = 0
       AND create_time >= DATE_SUB(NOW(), INTERVAL #{timeWithdraw} SECOND)
    """)
    int withdrawGroupMessage(@Param("msgId")        String msgId,
                             @Param("userId")       String userId,
                             @Param("timeWithdraw") int timeWithdraw);
    /**
     * @since 2026/11/10/21:30
     * @author Conan Doyle
     * @功能: 群聊message的软删除。只删发送者自己这边的显示，其他群友照常能看到（这不是撤回）
     * @see #deleteFromMySide(String, String)
     * **/
    @Update("""
    UPDATE group_message
       SET from_deleted = 1
     WHERE msg_id       = #{msgId}
       AND from_user    = #{userId}
       AND from_deleted = 0
    """)
    int deleteGroupMessageFromMySide(@Param("msgId") String msgId, @Param("userId") String userId);
    /**
     * @since 2026/11/12/19:42
     * @author Conan Doyle
     * @说明: 表情包不再仅仅是我后端列举的那几个，用户也可以上传。
     * @功能: 添加表情包功能。
     * @表: user_emoji
     *
     * **/
    @Insert("""
    INSERT INTO user_emoji(emoji_id, owner_id, name, file_name)
    VALUES(#{emojiId}, #{ownerId}, #{name}, #{fileName})
    """)
    int insertUserEmoji(@Param("emojiId")  String emojiId,
                        @Param("ownerId")  String ownerId,
                        @Param("name")     String name,
                        @Param("fileName") String fileName);

    //查我的表情（选择器用，只取未删除的，最近上传排前）
    @Select("""
    SELECT emoji_id  AS emojiId,
           name,
           file_name AS fileName,
           create_time AS createTime
    FROM user_emoji
    WHERE owner_id = #{ownerId} AND enabled = 1
    ORDER BY create_time DESC
    """)
    List<Map<String, Object>> selectMyEmojiList(@Param("ownerId") String ownerId);

    // 发送前白名单校验：只认"属于我 且 未删除"的表情
    @Select("""
    SELECT COUNT(*) FROM user_emoji
    WHERE owner_id = #{ownerId} AND file_name = #{fileName} AND enabled = 1
    """)
    int countMyEnabledEmoji(@Param("ownerId") String ownerId,
                            @Param("fileName") String fileName);
    //删除（用户自己删，软删，历史消息仍能渲染）
    @Update("""
    UPDATE user_emoji SET enabled = 0
    WHERE emoji_id = #{emojiId} AND owner_id = #{ownerId}
    """)
    int disableUserEmoji(@Param("emojiId") String emojiId,
                         @Param("ownerId") String ownerId);

    //重名校验（同一人 file_name 唯一，插入前先查，避免抛 DuplicateKeyException）
    @Select("""
    SELECT COUNT(*) FROM user_emoji
    WHERE owner_id = #{ownerId} AND file_name = #{fileName}
    """)
    int countUserEmojiFile(@Param("ownerId") String ownerId,
                           @Param("fileName") String fileName);

    /**
     * @since 2026/11/14
     * @功能: 单方面软删除一条消息（谁删只影响谁）。scope='pm' 私信 / 'group' 群聊。
     *        INSERT IGNORE + 联合主键天然幂等；不再限制"只能删自己发的"。
     * @表: message_soft_delete
     */
    @Insert("""
    INSERT IGNORE INTO message_soft_delete(user_id, scope, msg_id)
    VALUES(#{userId}, #{scope}, #{msgId})
    """)
    int softDeleteMessage(@Param("userId") String userId,
                          @Param("scope")  String scope,
                          @Param("msgId")  String msgId);

    /** 右键收藏他人表情前的来源校验：文件名必须是系统里登记过的表情。
     *  user_emoji 分支不限制 enabled —— 原作者后来删了自己的表情，别人仍应能收藏历史消息里那张图。
     *  这样也防止借接口把任意 /videos/ 文件注册成表情。 */
    @Select("""
    SELECT COUNT(*) FROM (
        SELECT file_name FROM emoji_item  WHERE file_name = #{fileName} AND enabled = 1
        UNION ALL
        SELECT file_name FROM user_emoji WHERE file_name = #{fileName}
    ) t
    """)
    int countKnownEmoji(@Param("fileName") String fileName);

    /** 把别人发的表情收进"我的表情"：同一人同一文件只留一条；曾经软删过的重新启用 */
    @Insert("""
    INSERT INTO user_emoji(emoji_id, owner_id, name, file_name)
    VALUES(#{emojiId}, #{ownerId}, #{name}, #{fileName})
    ON DUPLICATE KEY UPDATE enabled = 1, name = #{name}
    """)
    int addFavoriteEmoji(@Param("emojiId")  String emojiId,
                         @Param("ownerId")  String ownerId,
                         @Param("name")     String name,
                         @Param("fileName") String fileName);

    /**
     * @author Conan Doyle
     * @since 2026/11/30/22:50
     *
     * @功能: 非互关时，每个方向最多只能发送 3 条私信（各自的 3 条独立计数）；
     *         一旦双方互相关注，则解除私信条数限制。
     * 实现: 采用「带条件 INSERT...SELECT」，在数据库层面原子判断，避免先查后插的并发超发。
     *       条件成立插入 1 行，被拦截时插入 0 行，Service 据返回值给出提示。
     * 计数口径: 统计双方全部私信（含文字/图片/视频/文档/表情），不区分 msgType；
     *           已撤回(is_withdrawn=1)的消息内容已清空但仍是一条消息，同样计入，防止撤回刷条数。
     *
     * @param privateMessage 已填好 msgId/fromUser/toUser/contents/msgType/mediaPath 的消息
     * @return 1=插入成功；0=被限制（未互关且该方向已满 3 条）
     */
    @Insert("""
    INSERT INTO private_message(msg_id, from_user, to_user, contents, is_read, msg_type, media_path)
    SELECT #{msgId}, #{fromUser}, #{toUser}, #{contents}, 0, #{msgType}, #{mediaPath}
    WHERE
        #{fromUser} <> #{toUser}
        AND (
            -- 互关：两个方向的关注记录都存在，放行
            (
                EXISTS (SELECT 1 FROM subscription WHERE fan_id = #{fromUser} AND up_id = #{toUser})
                AND EXISTS (SELECT 1 FROM subscription WHERE fan_id = #{toUser} AND up_id = #{fromUser})
            )
            OR
            -- 非互关：该发送方向已发不足 3 条
            (
                (SELECT COUNT(*) FROM private_message WHERE from_user = #{fromUser} AND to_user = #{toUser}) < 3
            )
        )
    """)
    int sendWarming(PrivateMessage privateMessage);

    /** 统计某一方向(from->to)已发送的私信条数（用于剩余额度提示） */
    @Select("SELECT COUNT(*) FROM private_message WHERE from_user = #{from} AND to_user = #{to}")
    int countSentInDirection(@Param("from") String from, @Param("to") String to);

    /** 是否已互相关注：1=互关，0=否 */
    @Select("""
    SELECT CASE WHEN
        EXISTS (SELECT 1 FROM subscription WHERE fan_id = #{a} AND up_id = #{b})
        AND EXISTS (SELECT 1 FROM subscription WHERE fan_id = #{b} AND up_id = #{a})
    THEN 1 ELSE 0 END
    """)
    int isMutualFollow(@Param("a") String a, @Param("b") String b);
}