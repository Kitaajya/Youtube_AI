package org.designer.youtube.mapper;

import org.apache.ibatis.annotations.*;

import java.util.List;
import java.util.Map;

/**
 * 游戏中心评论 Mapper
 * 查询时 JOIN user_information 带出昵称/头像，前端直接渲染不用再查用户表
 */
public interface GameCommentMapper {

    // 按游戏查评论（一级评论 + 回复一起返回，前端按 parent_id 组织成楼中楼）
    // DATE_FORMAT 成 ISO 串，避免前端解析 LocalDateTime 时区歧义
    @Select("""
        SELECT c.comment_id, c.game_id, c.user_id, c.parent_id, c.contents,
               DATE_FORMAT(c.create_time, '%Y-%m-%dT%H:%i:%s') AS create_time,
               u.nickname, u.avatar
        FROM game_comment c
        LEFT JOIN user_information u ON c.user_id = u.user_id
        WHERE c.game_id = #{gameId}
        ORDER BY c.create_time ASC
        """)
    List<Map<String, Object>> selectByGame(@Param("gameId") Long gameId);

    // 某游戏的评论数
    @Select("SELECT COUNT(*) FROM game_comment WHERE game_id = #{gameId}")
    int countByGame(@Param("gameId") Long gameId);

    // 写评论
    @Insert("""
        INSERT INTO game_comment(comment_id, game_id, user_id, parent_id, contents)
        VALUES (#{commentId}, #{gameId}, #{userId}, #{parentId}, #{contents})
        """)
    int insert(@Param("commentId") String commentId,
               @Param("gameId") Long gameId,
               @Param("userId") String userId,
               @Param("parentId") String parentId,
               @Param("contents") String contents);

    // 删评论：只有作者本人能删（userId 作为条件，防止越权删别人的评论）
    // 自引用外键 ON DELETE CASCADE，删父评论时其下回复自动删除
    @Delete("DELETE FROM game_comment WHERE comment_id = #{commentId} AND user_id = #{userId}")
    int delete(@Param("commentId") String commentId, @Param("userId") String userId);

    // 改评论：同样限定作者本人
    @Update("UPDATE game_comment SET contents = #{contents} WHERE comment_id = #{commentId} AND user_id = #{userId}")
    int update(@Param("commentId") String commentId,
               @Param("userId") String userId,
               @Param("contents") String contents);

    // 评论是否存在（改/删前先查，避免把「影响行数 0」误判成失败）
    @Select("SELECT COUNT(*) FROM game_comment WHERE comment_id = #{commentId}")
    int countById(@Param("commentId") String commentId);
}
