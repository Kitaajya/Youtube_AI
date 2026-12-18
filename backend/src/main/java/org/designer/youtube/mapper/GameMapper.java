package org.designer.youtube.mapper;

import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;
import java.util.Map;

/** 游戏中心读取 Mapper */
public interface GameMapper {

    // 已上架游戏列表；comment_count 用子查询带出，前端直接显示评论数
    @Select("""
        SELECT g.game_id, g.game_name, g.is_public, g.game_introduction,
               g.cover_path, g.video_path, g.game_file_path, g.file_size, g.version,
               g.score, g.upload_count,
               DATE_FORMAT(g.create_time, '%Y-%m-%dT%H:%i:%s') AS create_time,
               (SELECT COUNT(*) FROM game_comment c WHERE c.game_id = g.game_id) AS comment_count
        FROM game_center g
        WHERE g.is_public = 1
        ORDER BY g.create_time DESC
        """)
    List<Map<String, Object>> selectPublicGames();

    // 单个游戏详情（不限制 is_public，方便后台预览未上架的）
    @Select("""
        SELECT g.game_id, g.game_name, g.is_public, g.game_introduction,
               g.cover_path, g.video_path, g.game_file_path, g.file_size, g.version,
               g.score, g.upload_count,
               DATE_FORMAT(g.create_time, '%Y-%m-%dT%H:%i:%s') AS create_time,
               (SELECT COUNT(*) FROM game_comment c WHERE c.game_id = g.game_id) AS comment_count
        FROM game_center g
        WHERE g.game_id = #{gameId}
        """)
    Map<String, Object> selectById(@Param("gameId") Long gameId);
}
