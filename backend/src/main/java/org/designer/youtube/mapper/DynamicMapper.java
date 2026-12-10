package org.designer.youtube.mapper;


import org.apache.ibatis.annotations.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public interface DynamicMapper {
    //查看动态
    @Select("""
    SELECT myid,user_id,content,create_time FROM dynamic WHERE myid=#{id} AND content=#{content} AND create_time=#{createTime}
    """)
    List<Map<String,Object>> selectDynamic(@Param("id") String id,
                                           @Param("content") String content,
                                           @Param("createTime") LocalDateTime createTime);
    //写动态
    @Insert("INSERT INTO dynamic(myid,user_id,content) VALUES(#{id},#{userId},#{content})")
    int writeDynamic(@Param("content")String content,@Param("id")String id,@Param("userId")String userId);
    //删除动态
    @Delete("DELETE FROM dynamic WHERE myid=#{id} AND create_time=#{createTime}")
    int deleteDynamic(@Param("id")String id,@Param("createTime") LocalDateTime createTime);
    //修改动态
    @Update("UPDATE dynamic SET content=#{newContent} WHERE myid=#{id} AND create_time=#{createTime}")
    int editDynamic(@Param("content") String newContent,
                    @Param("id") String id,
                    @Param("createTime") LocalDateTime createTime);
    //把动态评论塞给DeepSeek
    @Select("""
    SELECT * FROM content_comments
    """)
    List<Map<String,Object>> getDynamicCommentsForDeepSeek();

    //按作者翻页列动态（动态页左栏 + 中栏列表用）
    //create_time 直接格式化成 ISO，前端「修改 / 删除」要把它原样回传，格式不对后端 LocalDateTime 解析不了
    @Select("""
    SELECT d.myid, d.user_id, d.content,
           DATE_FORMAT(d.create_time, '%Y-%m-%dT%H:%i:%s') AS create_time,
           u.nickname AS nickname, u.avatar AS avatar,
           (SELECT COUNT(*) FROM content_comments cc WHERE cc.dynamic_id = d.myid) AS comment_count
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
    SELECT d.myid, d.user_id, d.content,
           DATE_FORMAT(d.create_time, '%Y-%m-%dT%H:%i:%s') AS create_time,
           u.nickname AS nickname, u.avatar AS avatar,
           (SELECT COUNT(*) FROM content_comments cc WHERE cc.dynamic_id = d.myid) AS comment_count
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
}
