package org.designer.youtube.mapper;


import org.apache.ibatis.annotations.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public interface DynamicMapper {
    /**
     *
     * <h1>查看动态</h1>
     * <h6>以下接口分别为：写动态，删动态，修改动态，把动态喂给DeepSeek，根据作者查看动态。这些都是基础功能，故不需要单独写注释文档</h6>
     * @since 2026/10/1
     * @author Conan Doyle
     * @param id
     * @param content
     * @param createTime
     * @return 查看动态
     */
    @Select("""
    SELECT myid,user_id,content,create_time FROM dynamic WHERE myid=#{id} AND content=#{content} AND create_time=#{createTime}
    """)
    List<Map<String,Object>> selectDynamic(@Param("id") String id,
                                           @Param("content") String content,
                                           @Param("createTime") LocalDateTime createTime);

    @Insert("INSERT INTO dynamic(myid,user_id,content,ip_location) VALUES(#{id},#{userId},#{content},#{ipLocation})")
    int writeDynamic(@Param("content")String content,@Param("id")String id,@Param("userId")String userId,
                     @Param("ipLocation") String ipLocation);

    @Delete("DELETE FROM dynamic WHERE myid=#{id} AND create_time=#{createTime}")
    int deleteDynamic(@Param("id")String id,@Param("createTime") LocalDateTime createTime);

    //注意：SQL 里用的是 #{newContent}，@Param 必须同名，写成 "content" 会 BindingException
    @Update("UPDATE dynamic SET content=#{newContent} WHERE myid=#{id} AND create_time=#{createTime}")
    int editDynamic(@Param("newContent") String newContent,
                    @Param("id") String id,
                    @Param("createTime") LocalDateTime createTime);

    //判断这条动态是否还存在（改 / 删之前先查，避免把「影响行数 0」误判成失败）
    @Select("""
    SELECT COUNT(*) FROM dynamic WHERE myid=#{id} AND create_time=#{createTime}
    """)
    int countByIdAndTime(@Param("id") String id,
                         @Param("createTime") LocalDateTime createTime);

    @Select("""
    SELECT * FROM content_comments
    """)
    List<Map<String,Object>> getDynamicCommentsForDeepSeek();

    //按作者翻页列动态（动态页左栏 + 中栏列表用）
    //create_time 直接格式化成 ISO，前端「修改 / 删除」要把它原样回传，格式不对后端 LocalDateTime 解析不了
    //mentions：这条动态 @ 了谁，JSON 数组 [{"userId":..,"nickname":..}]，前端据此把正文里的 @昵称 变成可点链接
    //（昵称可以重名，所以必须带 userId，不能只按昵称反查）
    @Select("""
    SELECT d.myid, d.user_id, d.content, d.ip_location,
           DATE_FORMAT(d.create_time, '%Y-%m-%dT%H:%i:%s') AS create_time,
           u.nickname AS nickname, u.avatar AS avatar,
           (SELECT COUNT(*) FROM content_comments cc WHERE cc.dynamic_id = d.myid) AS comment_count,
           (SELECT JSON_ARRAYAGG(JSON_OBJECT('userId', dm.to_user_id, 'nickname', mu.nickname))
            FROM dynamic_mention dm
            LEFT JOIN user_information mu ON mu.user_id = dm.to_user_id
            WHERE dm.myid = d.myid) AS mentions
    FROM dynamic d
    LEFT JOIN user_information u ON u.user_id = d.user_id
    WHERE d.user_id = #{userId}
    ORDER BY d.create_time DESC
    LIMIT #{size} OFFSET #{offset}
    """)
    List<Map<String,Object>> selectDynamicByUser(@Param("userId") String userId,
                                                 @Param("size") int size,
                                                 @Param("offset") int offset);

    //全站动态流（动态页「全部」标签）
    @Select("""
    SELECT d.myid, d.user_id, d.content, d.ip_location,
           DATE_FORMAT(d.create_time, '%Y-%m-%dT%H:%i:%s') AS create_time,
           u.nickname AS nickname, u.avatar AS avatar,
           (SELECT COUNT(*) FROM content_comments cc WHERE cc.dynamic_id = d.myid) AS comment_count,
           (SELECT JSON_ARRAYAGG(JSON_OBJECT('userId', dm.to_user_id, 'nickname', mu.nickname))
            FROM dynamic_mention dm
            LEFT JOIN user_information mu ON mu.user_id = dm.to_user_id
            WHERE dm.myid = d.myid) AS mentions
    FROM dynamic d
    LEFT JOIN user_information u ON u.user_id = d.user_id
    ORDER BY d.create_time DESC
    LIMIT #{size} OFFSET #{offset}
    """)
    List<Map<String,Object>> selectDynamicFeed(@Param("size") int size,
                                               @Param("offset") int offset);

    //某人发布过多少条动态（左栏统计数字）
    @Select("""
    SELECT COUNT(*) FROM dynamic WHERE user_id=#{userId}
    """)
    long countDynamicByUser(@Param("userId") String userId);

    /**
     * <div>
     *     动态里艾特他人，非好友也可以艾特，被艾特的人数 ≥ 0；被拉黑的人不能被艾特。
     * </div>
     * 一条动态可以 @ 多个人，所以不能用「UPDATE dynamic SET 两个字段」那套写法：
     * 1. at_by_me_user_id / target_user_id 只能存一个对象，第二个会覆盖第一个；
     * 2. at_by_me_user_id 与 dynamic.user_id 同值，纯冗余。
     * 改成 dynamic_mention 关系表，一条动态 N 行。
     *
     * @since 2026/12/10/10:17
     * @author Conan Doyle
     */
    @Insert("""
    INSERT IGNORE INTO dynamic_mention(myid, from_user_id, to_user_id)
    VALUES (#{myid}, #{fromUserId}, #{toUserId})
    """)
    int insertMention(@Param("myid") String myid,
                      @Param("fromUserId") String fromUserId,
                      @Param("toUserId") String toUserId);

    //被艾特者是否拉黑了发布者：A 拉黑 B → B 不能 @ A，这条 @ 要静默丢掉
    //user_block 里 user_id 是发起拉黑的人，blocked_user_id 是被拉黑的人
    @Select("""
    SELECT COUNT(*) FROM user_block
    WHERE user_id = #{targetUserId} AND blocked_user_id = #{userId}
    """)
    int countBlockedByTarget(@Param("userId") String userId,
                             @Param("targetUserId") String targetUserId);

    //只能 @ 自己发布的动态，防止拿别人的 myid 往里塞艾特
    @Select("""
    SELECT COUNT(*) FROM dynamic WHERE myid = #{myid} AND user_id = #{userId}
    """)
    int countOwnDynamic(@Param("myid") String myid, @Param("userId") String userId);

    //这条动态 @ 了谁（详情页 / 提醒用）
    @Select("""
    SELECT m.to_user_id, u.nickname, u.avatar
    FROM dynamic_mention m
    JOIN user_information u ON u.user_id = m.to_user_id
    WHERE m.myid = #{myid}
    ORDER BY m.create_time
    """)
    List<Map<String,Object>> selectMentions(@Param("myid") String myid);

}
