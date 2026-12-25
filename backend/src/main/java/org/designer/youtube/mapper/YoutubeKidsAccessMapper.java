package org.designer.youtube.mapper;

import org.apache.ibatis.annotations.*;

import java.util.Map;

/**
 * YouTube Kids 家长解锁账号表（kids_video_information）。
 * 与视频数据分离：此表只存家长设置的 Kids 进入密码，防止他人冒充儿童账号登录 Kids 模块。
 */
public interface YoutubeKidsAccessMapper {

    @Select("""
    SELECT user_id, username, password
    FROM kids_video_information
    WHERE user_id = #{userId}
    """)
    Map<String, Object> selectAccess(@Param("userId") String userId);

    @Insert("""
    INSERT INTO kids_video_information(user_id, username, password)
    VALUES(#{userId}, #{username}, #{password})
    ON DUPLICATE KEY UPDATE username = VALUES(username), password = VALUES(password)
    """)
    int upsertAccess(@Param("userId") String userId,
                     @Param("username") String username,
                     @Param("password") long password);

    /** 给 Kids 视频列表补充 UP 主昵称和头像 */
    @Select("""
    SELECT user_id, nickname, avatar
    FROM user_information
    WHERE user_id = #{userId}
    """)
    Map<String, Object> selectUploader(@Param("userId") String userId);
}
