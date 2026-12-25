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

    /**
     * @说明: 举报功能，本模块将实现用户自发举报功能与DeepSeek应激查询功能。用户觉得某个游戏触发黄赌毒等相关内容时，可以点击旁边的举报键，
     * DeepSeek会应激遍历此游戏的代码，如果确实违规了，就执行
     * <pre>{@code
     *    UPDATE game_center
     *       SET is_public=0 WHERE game_id=#{gameId}
     * }</pre>
     * 举报表：
     * <pre>{@code
     * create table report_game(
     *     game_id bigint not null comment '游戏ID（对应 game_center.game_id）' primary key,
     *     create_time DATETIME DEFAULT CURRENT_TIMESTAMP
     * );
     * }</pre>
     * game_center表如下：
     <pre>{@code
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
     * 使之退回，责令创作者规范
     * @接口: 用户举报，DeepSeek巡查，DeepSeek判断是否该下架。以上接口我将按照此顺序写代码
     * @since 2026/12/21/17:36
     * @author Conan Doyle
     * **/
    //用户举报游戏
    @Insert("INSERT IGNORE INTO report_game(game_id) VALUES (#{gameId})")
    int userReportGame(@Param("gameId") long gameId);
    /**
     * 写审核留痕：DeepSeek 按 game_id 查 game_center.game_file_path，读取该 HTML 源码并分段审核，
     * 判定违规则把 is_public 置 0；无论结论如何都把结果写入 game_audit_record 便于追溯。
     * 具体实现见 GameAuditService。
     */
    @Insert("""
        INSERT INTO game_audit_record(game_id, violation, reason, chunk_count)
        VALUES (#{gameId}, #{violation}, #{reason}, #{chunkCount})
        """)
    int insertAuditRecord(@Param("gameId") long gameId, @Param("violation") int violation,
                          @Param("reason") String reason, @Param("chunkCount") int chunkCount);
}
