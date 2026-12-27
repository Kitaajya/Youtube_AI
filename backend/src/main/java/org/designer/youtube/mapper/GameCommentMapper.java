package org.designer.youtube.mapper;

import org.apache.ibatis.annotations.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * 游戏中心评论 Mapper
 * 查询时 JOIN user_information 带出昵称/头像，前端直接渲染不用再查用户表。
 * 点赞/举报完全复刻视频评论区（comment_like / video_comment_report），
 * 但用游戏专用表 game_comment_like / game_comment_report，外键指向 game_comment。
 */
public interface GameCommentMapper {

    // 按游戏查评论（一级评论 + 回复一起返回，前端按 parent_id 组织成楼中楼）
    // 带出 like_count（点赞数）与 my_liked（当前查看者是否赞过，0/1）
    // viewerId 为 null/空串时 my_liked 恒为 0
    // DATE_FORMAT 成 ISO 串，避免前端解析 LocalDateTime 时区歧义
    @Select("""
        SELECT c.comment_id, c.game_id, c.user_id, c.parent_id, c.contents, c.ip_location,
               DATE_FORMAT(c.create_time, '%Y-%m-%dT%H:%i:%s') AS create_time,
               u.nickname, u.avatar,
               (SELECT COUNT(*) FROM game_comment_like cl WHERE cl.comment_id = c.comment_id) AS like_count,
               (SELECT COUNT(*) FROM game_comment_like cl WHERE cl.comment_id = c.comment_id AND cl.user_id = #{viewerId}) AS my_liked
        FROM game_comment c
        LEFT JOIN user_information u ON c.user_id = u.user_id
        WHERE c.game_id = #{gameId}
        ORDER BY c.create_time ASC
        """)
    List<Map<String, Object>> selectByGame(@Param("gameId") Long gameId, @Param("viewerId") String viewerId);

    // 某游戏的评论数
    @Select("SELECT COUNT(*) FROM game_comment WHERE game_id = #{gameId}")
    int countByGame(@Param("gameId") Long gameId);

    // 写评论
    @Insert("""
        INSERT INTO game_comment(comment_id, game_id, user_id, parent_id, contents, ip_location)
        VALUES (#{commentId}, #{gameId}, #{userId}, #{parentId}, #{contents}, #{ipLocation})
        """)
    int insert(@Param("commentId") String commentId,
               @Param("gameId") Long gameId,
               @Param("userId") String userId,
               @Param("parentId") String parentId,
               @Param("contents") String contents,
               @Param("ipLocation") String ipLocation);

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

    // ---------- 点赞 ----------
    // 点赞：插入 (user_id, comment_id)，联合主键保证一人一评论只能赞一次
    @Insert("INSERT INTO game_comment_like(user_id, comment_id) VALUES(#{me}, #{commentId})")
    int addCommentLike(@Param("me") String me, @Param("commentId") String commentId);

    // 取消点赞
    @Delete("DELETE FROM game_comment_like WHERE user_id=#{me} AND comment_id=#{commentId}")
    int removeCommentLike(@Param("me") String me, @Param("commentId") String commentId);

    // 某条评论的赞数
    @Select("SELECT COUNT(*) FROM game_comment_like WHERE comment_id=#{commentId}")
    int countCommentLikes(@Param("commentId") String commentId);

    // 我赞没赞过这条
    @Select("SELECT COUNT(*) FROM game_comment_like WHERE user_id=#{me} AND comment_id=#{commentId}")
    int likedByMe(@Param("me") String me, @Param("commentId") String commentId);

    // ---------- 举报 ----------
    // 提交举报（unique(comment_id,user_id) 防重复）
    @Insert("""
        INSERT INTO game_comment_report(report_id, comment_id, user_id, reason, detail, status, handle_time, create_time)
        VALUES (#{reportId}, #{commentId}, #{userId}, #{reason}, #{detail}, #{status}, #{handleTime}, #{createTime})
        """)
    int report(@Param("reportId") String reportId, @Param("commentId") String commentId,
               @Param("userId") String userId, @Param("reason") String reason, @Param("detail") String detail,
               @Param("status") int status, @Param("handleTime") LocalDateTime handleTime,
               @Param("createTime") LocalDateTime createTime);

    // 我举报过哪些评论（游戏详情页拉已举报态用），可限定 gameId（0/不传=全部）
    @Select("""
        SELECT r.comment_id FROM game_comment_report r
        JOIN game_comment c ON c.comment_id = r.comment_id
        WHERE r.user_id = #{userId} AND (#{gameId} = 0 OR c.game_id = #{gameId})
        """)
    List<String> selectMyReportedCommentIds(@Param("userId") String userId, @Param("gameId") long gameId);

    // 拉待审核的评论ID（DISTINCT，一条评论被多人举报只审一次）
    @Select("SELECT DISTINCT comment_id FROM game_comment_report WHERE status = 0")
    List<String> getPendingReportCommentIds();

    // 取某条被举报评论的正文 + 举报理由（组装送审 JSON）
    @Select("""
        SELECT c.comment_id AS commentId, c.contents AS contents, r.reason AS reason
        FROM game_comment c
        JOIN game_comment_report r ON r.comment_id = c.comment_id AND r.status = 0
        WHERE c.comment_id = #{commentId} LIMIT 1
        """)
    Map<String, Object> getCommentForAudit(@Param("commentId") String commentId);

    // 把某评论的所有待处理举报标记为已驳回（status=2）
    @Update("UPDATE game_comment_report SET status = 2, handle_time = NOW() WHERE comment_id = #{commentId} AND status = 0")
    int rejectReports(@Param("commentId") String commentId);

    // 删评论（连带子回复：自引用外键 CASCADE；举报/点赞记录也 CASCADE）
    @Delete("DELETE FROM game_comment WHERE comment_id = #{commentId}")
    int deleteCommentById(@Param("commentId") String commentId);
}
