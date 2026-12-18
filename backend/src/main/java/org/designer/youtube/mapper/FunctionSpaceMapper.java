package org.designer.youtube.mapper;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/**
 * <h5>本功能将实现游戏中心、游戏中心、课堂、Youtube音乐这三大功能，如果后续有其他功能需要添加我会尽力实现</h5>
 * @since 2026/12/17
 * @author Conan Doyle
 * **/
public interface FunctionSpaceMapper {
    /**
     * <h1>游戏中心区(GameCenter)</h1>
     * @功能: 主要实现添加游戏、下架游戏（软下架）、修改游戏名、添加与编辑游戏介绍、决定是否上架、查看评分等功能。
     * @since 2026/12/17/13:38
     * @author Conan Doyle
     *
     * <p>具体数据库表实现</p>
     * <pre>{@code
     * CREATE TABLE IF NOT EXISTS game_center
     * (
     *     game_id           BIGINT PRIMARY KEY AUTO_INCREMENT,
     *     game_name         VARCHAR(50),
     *     is_public         tinyint,                            -- 是否上架，如果is_public==0,就是未上架，反之等于1就是上架
     *     game_introduction TEXT,                               -- 游戏介绍
     *     create_time       DATETIME DEFAULT CURRENT_TIMESTAMP, -- 上架日期
     *     score INT                                             -- 评分，一共五颗星，一颗星一分，score范围∈[0,5]
     * );
     *
     * ALTER TABLE game_center ADD COLUMN upload_count BIGINT DEFAULT 0;
     *
     * }</pre>
     * **/
    @Insert("""
    INSERT INTO game_center(game_name, game_introduction, cover_path, video_path, game_file_path, file_size, version)
    VALUES (#{gameName}, #{gameIntroduction}, #{coverPath}, #{videoPath}, #{gameFilePath}, #{fileSize}, #{version})
    """)
    int addGame(@Param("gameName") String gameName,
                @Param("gameIntroduction") String gameIntroduction,
                @Param("coverPath") String coverPath,
                @Param("videoPath") String videoPath,
                @Param("gameFilePath") String gameFilePath,
                @Param("fileSize") Long fileSize,
                @Param("version") String version);
    //上架游戏
    @Update("""
    UPDATE game_center SET is_public=1 WHERE game_id=#{gameId}
    """)
    int successGame(@Param("gameId") long gameId);
    //下架游戏
    @Update("""
    UPDATE game_center SET is_public=0 WHERE game_id=#{gameId}
    """)
    int failGame(@Param("gameId") long gameId);
    //修改游戏名
    @Update("""
    UPDATE game_center SET game_name=#{newGameName} WHERE game_id=#{gameId}
    """)
    int editGameName(@Param("newGameName") String newGameName,@Param("gameId") long gameId);
    //修改游戏介绍，此接口也可以直接当做添加游戏介绍的功能，Update注解不影响原游戏介绍是否有值
    @Update("""
    UPDATE game_center SET game_introduction=#{gameIntroduction} WHERE game_id=#{gameId}
    """)
    int editGameIntroduction(@Param("gameId") long gameId,@Param("gameIntroduction") String gameIntroduction);
    //查看游戏，不局限于自己的，其他游戏也可以看，任何人都可以通过此接口查看游戏情况
    @Select("""
    SELECT game_id, game_name, is_public, game_introduction, cover_path, video_path,
           game_file_path, file_size, version, create_time, score, upload_count
    FROM game_center WHERE is_public = 1""")
    List<Map<String,Object>> selectGames();
    //上次 INSERT 生成的自增 gameId（同一事务同一连接内才可靠）
    @Select("SELECT LAST_INSERT_ID()")
    long lastInsertId();
    //功能空间管理用：全部游戏（含未上架）
    @Select("""
    SELECT game_id, game_name, is_public, game_introduction, cover_path, video_path,
           game_file_path, file_size, version, create_time, score, upload_count
    FROM game_center ORDER BY create_time DESC, game_id DESC""")
    List<Map<String,Object>> selectAllGames();
    //单个游戏（含未上架），编辑/下载前校验存在性与读取旧文件名
    @Select("""
    SELECT game_id, game_name, is_public, game_introduction, cover_path, video_path,
           game_file_path, file_size, version, create_time, score, upload_count
    FROM game_center WHERE game_id = #{gameId}""")
    Map<String,Object> selectGameRow(@Param("gameId") long gameId);
    //更新封面图文件名
    @Update("UPDATE game_center SET cover_path = #{coverPath} WHERE game_id = #{gameId}")
    int updateCoverPath(@Param("gameId") long gameId, @Param("coverPath") String coverPath);
    //更新宣传视频文件名
    @Update("UPDATE game_center SET video_path = #{videoPath} WHERE game_id = #{gameId}")
    int updateVideoPath(@Param("gameId") long gameId, @Param("videoPath") String videoPath);
    //更新游戏包文件名与大小
    @Update("UPDATE game_center SET game_file_path = #{gameFilePath}, file_size = #{fileSize} WHERE game_id = #{gameId}")
    int updateGameFile(@Param("gameId") long gameId,
                       @Param("gameFilePath") String gameFilePath,
                       @Param("fileSize") Long fileSize);
    //更新版本号
    @Update("UPDATE game_center SET version = #{version} WHERE game_id = #{gameId}")
    int updateVersion(@Param("gameId") long gameId, @Param("version") String version);
    /**
     * <h5>注意：以上接口除了<code>selectGames()</code>是面向所有人的接口外，其他全是是专门给游戏创作者发布的，非游戏创作者只能通过算法答题并通关才能成为游戏创作者</h5>
     * 以下接口面向非游戏创作者的普通大众，主要包括评分，评论，下载游戏等。如果遇到需要添加的功能，我会尽力添加。
     * **/
    //下载游戏
    @Update("""
    UPDATE game_center SET upload_count = upload_count + 1 WHERE game_id = #{gameId} AND is_public = 1
    """)
    int downloadGame(@Param("gameId") long gameId);
}
