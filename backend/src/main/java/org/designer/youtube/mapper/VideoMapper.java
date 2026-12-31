package org.designer.youtube.mapper;

import org.apache.ibatis.annotations.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;



/**
 *
 * <h1>视频模块</h1>
 * -- 视频（供 <code>VideoMapper</code>使用）
 * <pre>{@code
 *
 *     CREATE TABLE IF NOT EXISTS video(
 *          id          BIGINT AUTO_INCREMENT PRIMARY KEY,
 *          user_id     VARCHAR(13) NOT NULL,
 *          title       varchar(200) NOT NULL,
 *          video_path  varchar(500),
 *          view_count  INT NOT NULL DEFAULT 0,
 *          create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
 *          FOREIGN KEY (user_id) REFERENCES user_information(user_id) ON DELETE CASCADE
 *     );
 *
 *}
 * </pre>
 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 * easy to think it that id is a user number
 *          but actually its mean is a video number!
 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 * **/
public interface VideoMapper {
    //增加我的视频，返回受影响行数（1 表示成功，0 表示失败）
    @Insert("""
    INSERT INTO video(user_id,title,video_path,is_short,duration_sec,is_vertical,is_vip_only,ip_location)
    VALUES(#{userId},#{title},#{videoPath},#{isShort},#{durationSec},#{isVertical},#{isVipOnly},#{ipLocation})
    """)
    int uploadVideo(@Param("userId")        String userId,
                    @Param("title")         String title,
                    @Param("videoPath")     String videoPath,
                    @Param("isShort")       int isShort,
                    @Param("durationSec")   int durationSec,
                    @Param("isVertical")    int isVertical,
                    @Param("isVipOnly")     int isVipOnly,
                    @Param("ipLocation")    String ipLocation); // 新增参数

    //取刚上传视频的自增ID：必须与 uploadVideo 在同一事务中调用（Service 方法上加 @Transactional）
    @Select("SELECT LAST_INSERT_ID()")
    long selectLastVideoId();
    //显示视频标题，不限任何条件
    @Select("""
    SELECT title FROM video
    """)
    List<Map<String,Object>> selectVideoTitle();
    //查看某人的视频，根据用户id（附带点赞数，供个人主页展示）
    //viewerId：看的人。非空时把"这个视频屏蔽了 viewerId"的视频过滤掉（视频级屏蔽，不再整站隐藏）
    @Select("""
    <script>
    SELECT v.*,
           (SELECT COUNT(*) FROM video_like vl WHERE vl.video_id = v.id) AS like_count
    FROM video v
    WHERE v.user_id=#{userId}
      AND (v.is_public = 1 OR v.user_id = #{viewerId})
    <if test="viewerId != null and viewerId != ''">
        AND NOT EXISTS (
            SELECT 1 FROM video_shield vs
            WHERE vs.video_id = v.id
              AND vs.user_id = #{viewerId}
        )
    </if>
    ORDER BY v.create_time DESC
    </script>
    """)
    List<Map<String,Object>> selectVideo(@Param("userId") String userId,
                                         @Param("viewerId") String viewerId);
    //按照视频标题查询视频
    @Select("""
    <script>
    SELECT * FROM video WHERE title=#{title}
      AND is_kids = 0
      AND (is_public = 1 OR user_id = #{viewerId})
    </script>
    """)
    List<Map<String,Object>> selectVideoByTitle(@Param("title") String title,
                                                 @Param("viewerId") String viewerId);
    // 查全部视频+UP主信息（包含了屏蔽过滤）
    // 视频级屏蔽：只藏"被这个视频屏蔽"的那条，不再因为屏蔽一个人就藏掉他的全部视频
    @Select("""
            <script>
            SELECT v.id, v.user_id, v.title, v.video_path, v.create_time, v.view_count, v.is_public,
                   (SELECT COUNT(*) FROM video_like vl WHERE vl.video_id = v.id) AS like_count,
                   u.nickname AS uploader, u.avatar AS uploader_avatar
            FROM video v
            LEFT JOIN user_information u ON v.user_id = u.user_id
            <where>
                AND v.is_kids = 0
                AND (v.is_public = 1 OR v.user_id = #{viewerId})
                <if test="viewerId != null and viewerId != ''">
                    AND NOT EXISTS (
                        SELECT 1 FROM video_shield vs
                        WHERE vs.video_id = v.id
                          AND vs.user_id = #{viewerId}
                    )
                </if>
            </where>
            </script>
            """)
    List<Map<String,Object>> selectVideoAndUpInformation(@Param("viewerId") String viewerId);
    // 首页「未观看」筛选：从全站列表里剔掉当前用户 watch_history 已有的视频
    // watch_history 主键是 (user_id, video_id)，所以这里用 NOT EXISTS 走主键，不需要额外建索引
    @Select("""
            <script>
            SELECT v.id, v.user_id, v.title, v.video_path, v.create_time, v.view_count, v.is_public,
                   (SELECT COUNT(*) FROM video_like vl WHERE vl.video_id = v.id) AS like_count,
                   u.nickname AS uploader, u.avatar AS uploader_avatar
            FROM video v
            LEFT JOIN user_information u ON v.user_id = u.user_id
            <where>
                AND v.is_kids = 0
                AND (v.is_public = 1 OR v.user_id = #{userId})
                AND NOT EXISTS (
                    SELECT 1 FROM watch_history h
                    WHERE h.user_id = #{userId}
                      AND h.video_id = v.id
                )
                <if test="userId != null and userId != ''">
                    AND NOT EXISTS (
                        SELECT 1 FROM video_shield vs
                        WHERE vs.video_id = v.id
                          AND vs.user_id = #{userId}
                    )
                </if>
            </where>
            ORDER BY v.create_time DESC
            LIMIT 200
            </script>
            """)
    List<Map<String,Object>> selectUnwatchedVideos(@Param("userId") String userId);
    //显示全部视频（仅自己可见的只给本人）
    @Select("""
    <script>
    SELECT * FROM video
    WHERE is_kids = 0
      AND (is_public = 1 OR user_id = #{viewerId})
    </script>
    """)
    List<Map<String,Object>> selectAllVideo(@Param("viewerId") String viewerId);
    //根据up主的昵称查询他的所有视频
    @Select("""
    <script>
    SELECT * FROM video WHERE user_id=#{userId}
      AND (is_public = 1 OR user_id = #{viewerId})
    </script>
    """)
    List<Map<String,Object>> selectVideosByUpName(@Param("userId") String userId,
                                                  @Param("viewerId") String viewerId);
    /**接下来实现一下功能：
     * selectVideoById	        按视频 ID 查询单个视频详情
     * searchVideo	            按标题模糊搜索视频（LIKE ?）
     * selectVideoPathById	    查询视频存储路径（用于播放/删除）
     * editVideoTitle	        修改自己的视频标题
     * deleteMyVideo	        删除自己的视频
     * **/
   /** 按视频 ID 查询单个视频详情（带点赞数与UP主昵称，播放页一次请求拿全），现在已经弃用并移除。
    * @deprecated
    *
    * **/
   @Select("""
   SELECT v.id, v.user_id, v.title, v.video_path, v.create_time, v.view_count,
          (SELECT COUNT(*) FROM video_like vl WHERE vl.video_id = v.id) AS like_count,
          u.nickname AS uploader, u.avatar AS uploader_avatar
   FROM video v
   LEFT JOIN user_information u ON v.user_id = u.user_id
   WHERE v.id=#{id}
   """)
   List<Map<String,Object>> selectVideoByIdButWasAbandoned(@Param("id")long id);
    @Select("""
    <script>
    SELECT v.id, v.user_id, v.title, v.video_path, v.cover_path, v.create_time, v.view_count, v.is_vip_only, v.is_public,
           (SELECT COUNT(*) FROM video_like vl WHERE vl.video_id = v.id) AS like_count,
           u.nickname AS uploader, u.avatar AS uploader_avatar
    FROM video v
    LEFT JOIN user_information u ON v.user_id = u.user_id
    WHERE v.id=#{id}
      AND (v.is_public = 1 OR v.user_id = #{viewerId})
    <if test="viewerId != null and viewerId != ''">
        AND NOT EXISTS (
            SELECT 1 FROM video_shield vs
            WHERE vs.video_id = v.id
              AND vs.user_id = #{viewerId}
        )
    </if>
    </script>
    """)
    List<Map<String,Object>> selectVideoById(@Param("id") long id, @Param("viewerId") String viewerId);
    //模糊搜索
    @Select("""
    <script>
    SELECT v.id, v.user_id, v.title, v.video_path, v.create_time, v.view_count, v.is_public,
           (SELECT COUNT(*) FROM video_like vl WHERE vl.video_id = v.id) AS like_count,
           u.nickname AS uploader, u.avatar AS uploader_avatar
    FROM video v
    LEFT JOIN user_information u ON v.user_id = u.user_id
    WHERE v.title LIKE CONCAT('%', #{keyword}, '%')
      AND v.is_kids = 0
      AND (v.is_public = 1 OR v.user_id = #{viewerId})
    ORDER BY v.create_time DESC
    </script>
    """)
    List<Map<String, Object>> searchVideo(@Param("keyword") String keyword,
                                          @Param("viewerId") String viewerId);

    //查询视频存储路径（用于播放/删除）
    @Select("""
    <script>
    SELECT video_path FROM video WHERE id=#{id}
      AND (is_public = 1 OR user_id = #{viewerId})
    </script>
    """)
    List<Map<String,Object>> selectVideoPathById(@Param("id") long id,
                                                 @Param("viewerId") String viewerId);

    //修改自己的视频标题
    @Update("""
    UPDATE video SET title=#{newTitle} WHERE id=#{id} AND user_id=#{userId}
    """)
    int editTitle(@Param("newTitle") String newTitle,@Param("id") long id,@Param("userId") String userId);
    //删除自己的视频
    @Delete("""
    DELETE FROM video WHERE id=#{id} AND user_id=#{userId}
    """)
    int deleteMyVideo(@Param("id") long id,@Param("userId") String userId);

    //***********************************************************评论区模块***********************************************************
    /**
     * -- 视频评论表
     * <pre>{@code
     *      CREATE TABLE IF NOT EXISTS video_comment(
     *              comment_id  VARCHAR(13) PRIMARY KEY,
     *              video_id    BIGINT NOT NULL,
     *              user_id     varchar(13) NOT NULL,
     *              parent_id   VARCHAR(13) NULL,
     *              contents    TEXT NOT NULL,
     *              create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
     *              FOREIGN KEY (video_id) REFERENCES video(id) ON DELETE CASCADE
     *      );}
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     * </pre>
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     */

     //查看此视频的所有评论，根据id（视频id）；关联用户表带出昵称与头像
     //   comment_type / emoji_id / emoji_owner 是表情评论的落库字段；emoji_url 按来源拼好前端可直接用的地址：
     //     official -> emoji_item.file_name（/emoji 静态目录）；user -> user_emoji.file_name
     //     （emoji_ 前缀的是上传到 video.storage.dir 的文件，走 /videos/**）
     //
    @Select("""
    SELECT vc.comment_id, vc.video_id, vc.user_id, vc.contents, vc.parent_id, vc.create_time,
           vc.comment_type, vc.emoji_id, vc.emoji_owner, vc.ip_location, vc.pictures,
           CASE
             WHEN ei.file_name IS NOT NULL THEN CONCAT('/emoji/', ei.file_name)
             WHEN ue.file_name IS NOT NULL AND LEFT(ue.file_name, 6) = 'emoji_' THEN CONCAT('/videos/', ue.file_name)
             WHEN ue.file_name IS NOT NULL THEN CONCAT('/emoji/', ue.file_name)
             ELSE NULL
           END AS emoji_url,
           u.nickname AS commenter, u.avatar AS commenter_avatar,
           (SELECT COUNT(*) FROM comment_like cl WHERE cl.comment_id = vc.comment_id) AS like_count,
           (SELECT COUNT(*) FROM comment_like cl WHERE cl.comment_id = vc.comment_id AND cl.user_id = #{userId}) AS my_liked
    FROM video_comment vc
    LEFT JOIN user_information u ON vc.user_id = u.user_id
    LEFT JOIN emoji_item ei ON vc.emoji_owner = 'official' AND ei.emoji_id = vc.emoji_id
    LEFT JOIN user_emoji  ue ON vc.emoji_owner = 'user'     AND ue.emoji_id = vc.emoji_id
    WHERE vc.video_id=#{videoId}
      AND NOT EXISTS (
          SELECT 1 FROM video_shield vs
          WHERE vs.video_id = vc.video_id
            AND vs.user_id = vc.user_id
      )
      AND NOT EXISTS (
          SELECT 1 FROM user_block ub
          WHERE ub.blocked_user_id = vc.user_id
            AND ub.user_id = (SELECT user_id FROM video WHERE id = vc.video_id)
      )
""")
    List<Map<String,Object>> selectCommentsById(@Param("videoId") long videoId, @Param("userId") String userId);
    //删除我的评论
    @Delete("""
    DELETE FROM video_comment WHERE user_id=#{myUserId} AND video_id=#{videoId} AND comment_id=#{commentId}
    """)
    int deleteSelfComment(@Param("myUserId") String myUserId,
                          @Param("videoId")  long videoId,
                          @Param("commentId") String commentId);
    //修改我的评论
    @Update("""
    UPDATE video_comment SET contents=#{newContent} WHERE comment_id=#{commentId} AND user_id=#{myUserId}
    """)
    int editSelfComment(@Param("newContent") String newContent,
                        @Param("commentId")  String commentId,
                        @Param("myUserId")   String myUserId);
    //对video_id为videoId的视频增添我的评论（parentId 传 null 表示一级评论）
    @Insert("""
    INSERT INTO video_comment(comment_id, video_id, user_id, contents, parent_id, ip_location)
    VALUES(#{commentId}, #{videoId}, #{userId}, #{content}, #{parentId}, #{ipLocation})
    """)
    int addComment(@Param("commentId")  String commentId,
                   @Param("videoId")    long videoId,
                   @Param("userId")     String userId,
                   @Param("content")    String content,
                   @Param("parentId")   String parentId,
                   @Param("ipLocation") String ipLocation);
    //查某条评论下的全部回复（楼中楼）；与主列表一样带出表情评论的 url，否则回复里的表情会渲染成空气泡
    @Select("""
    SELECT vc.comment_id, vc.user_id, vc.contents, vc.create_time,
           vc.comment_type, vc.emoji_id, vc.emoji_owner, vc.ip_location, vc.pictures,
           CASE
             WHEN ei.file_name IS NOT NULL THEN CONCAT('/emoji/', ei.file_name)
             WHEN ue.file_name IS NOT NULL AND LEFT(ue.file_name, 6) = 'emoji_' THEN CONCAT('/videos/', ue.file_name)
             WHEN ue.file_name IS NOT NULL THEN CONCAT('/emoji/', ue.file_name)
             ELSE NULL
           END AS emoji_url,
           u.nickname AS commenter, u.avatar AS commenter_avatar
    FROM video_comment vc
    LEFT JOIN user_information u ON vc.user_id = u.user_id
    LEFT JOIN emoji_item ei ON vc.emoji_owner = 'official' AND ei.emoji_id = vc.emoji_id
    LEFT JOIN user_emoji  ue ON vc.emoji_owner = 'user'     AND ue.emoji_id = vc.emoji_id
    WHERE vc.parent_id = #{parentId}
    ORDER BY vc.create_time ASC
    """)
    List<Map<String,Object>> selectRepliesByParent(@Param("parentId") String parentId);
    //***********************************************************点赞模块***********************************************************
    /**
     * 点赞一律以 video_like 表为唯一口径（一条记录 = 一次点赞）：
     * 联合主键 (video_id, user_id) 保证一人一视频只能赞一次。
     * 播放计数正在打算实现！
     * 所以重复点赞不会产生脏数据，也不需要 video.like_quantity 这个冗余计数列。
     * 删视频时该表的记录由外键 ON DELETE CASCADE 自动清理。
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     *
     */

    //视频是否存在（点赞前先校验，避免外键异常返回 500）
    @Select("""
    SELECT COUNT(*) FROM video WHERE id=#{id} FOR UPDATE
    """)
    int countVideo(@Param("id") long id);

    //点赞：INSERT IGNORE 让重复点赞静默忽略，返回 1=新点赞，0=之前已经赞过
    @Insert("""
    INSERT IGNORE INTO video_like(video_id, user_id) VALUES(#{id}, #{userId})
    """)
    int addLike(@Param("id") long id, @Param("userId") String userId);

    //取消点赞：返回 1=取消成功，0=本来就没赞过
    @Delete("""
    DELETE FROM video_like WHERE video_id=#{id} AND user_id=#{userId}
    """)
    int cancelLike(@Param("id") long id, @Param("userId") String userId);

    //显示点赞数（聚合 video_like，与列表口径完全一致）
    @Select("""
    SELECT COUNT(*) FROM video_like WHERE video_id=#{id}
    """)
    long selectLikeQuantity(@Param("id") long id);

    //当前用户是否赞过这个视频（>0 表示已赞）
    @Select("""
    SELECT COUNT(*) FROM video_like WHERE video_id=#{id} AND user_id=#{userId}
    """)
    int selectMyLike(@Param("id") long id, @Param("userId") String userId);
    //播放计数加一（只做一次 UPDATE，新值请调 selectViewCount 回读）
    @Update("""
    UPDATE video SET view_count=view_count+1 WHERE id=#{id}
    """)
    int addVideoView(@Param("id") long id);

    //回读当前播放量（配合 addVideoView 使用，返回真实数值而非受影响行数）
    @Select("SELECT view_count FROM video WHERE id=#{id}")
    Long selectViewCount(@Param("id") long id);
    /**
     * 添加收藏功能
     * @since 2026/10/13/09:45
     * @author Conan Doyle
     *
     <div>

        <h3>1. 收藏夹本体：一人可建多个</h3>
        <pre>{@code
        CREATE TABLE IF NOT EXISTS playlist(
               playlist_id  VARCHAR(13)  NOT NULL,               -- 收藏夹ID，RandomlyCreateID 13位字符串，前端 randId() 生成
               user_id      VARCHAR(13)  NOT NULL,               -- 归属人（谁能改名/删除/加视频）
               name         VARCHAR(100) NOT NULL,               -- 收藏夹名称
               description  VARCHAR(500) NULL,                   -- 简介，可空
               is_public    TINYINT(1)   NOT NULL DEFAULT 1,     -- 1=公开（他人可见） 0=仅自己可见
               create_time  DATETIME     DEFAULT CURRENT_TIMESTAMP,
               PRIMARY KEY  (playlist_id),
               UNIQUE KEY uk_playlist_name (user_id, name),     -- 同一人不允许两个同名收藏夹，查询也更友好
               KEY idx_playlist_user (user_id, create_time),    -- "我的收藏夹列表"按创建时间走索引
               CONSTRAINT fk_playlist_user FOREIGN KEY (user_id)
               REFERENCES user_information(user_id) ON DELETE CASCADE
        ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
        }</pre>
        <h3>2. 收藏夹内容：一条记录 = 一次收藏（多对多中间表，与 <code>video_like</code>/<code>subscription</code> 同构）</h3>
        <pre>{@code
        CREATE TABLE IF NOT EXISTS playlist_video(
               playlist_id        VARCHAR(13) NOT NULL,                -- 属于哪个收藏夹
               video_id           BIGINT      NOT NULL,                -- 收藏了哪条视频（video.id 是 BIGINT，这里必须同为 BIGINT）
               create_time        DATETIME    DEFAULT CURRENT_TIMESTAMP, -- 收藏时间，支持"最近收藏优先"排序
               PRIMARY KEY        (playlist_id, video_id),             -- 联合主键 = 同一收藏夹里一个视频只能出现一次
               KEY idx_pv_video (video_id, playlist_id),        -- 反查"这视频被哪些收藏夹收了"
               CONSTRAINT fk_pv_playlist FOREIGN KEY (playlist_id)
               REFERENCES playlist(playlist_id) ON DELETE CASCADE,   -- 删收藏夹，内容跟着没
               CONSTRAINT fk_pv_video FOREIGN KEY (video_id)
               REFERENCES video(id) ON DELETE CASCADE                -- 删视频，所有收藏夹里的引用自动清
               ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
        }</pre>
    </div>
     *
     *
     *
     * **/
    //建立收藏夹，不是把视频放进收藏夹里，因为收藏夹还没创建呢！
    @Insert("""
    INSERT INTO playlist(playlist_id,user_id,name,description,is_public) values
                (#{pList},#{userId},#{name},#{description},#{isPublic})
    """)
    int createLikeFormat(@Param("pList")       String pList,
                         @Param("userId")      String userId,
                         @Param("name")        String name,
                         @Param("description") String description,
                         @Param("isPublic")    int isPublic
    );
    //把视频放进收藏夹里
    @Insert("""
    INSERT IGNORE INTO playlist_video(playlist_id,video_id) values(#{pList},#{videoId})
    """)
    int addToLikeList(@Param("pList")  String pList,

                      @Param("videoId")long videoId);
    //取消收藏
    @Delete("""
    DELETE FROM playlist where playlist_id=#{pList} and user_id=#{userId}
    """)
    int deleteLike(@Param("pList") String pList,
                   @Param("userId") String userId);
    //从收藏夹里移出一个视频（deleteLike 是整个收藏夹没了，这个是单条移出）
    @Delete("""
    DELETE FROM playlist_video where playlist_id=#{pList} and video_id=#{videoId}
    """)
    int removeFromLikeList(@Param("pList") String pList, @Param("videoId") long videoId);

    //切换收藏夹可见性：WHERE 带 user_id，只能改自己的；返回 0=夹子不存在或无权限
    @Update("""
    UPDATE playlist SET is_public=#{isPublic} where playlist_id=#{pList} and user_id=#{userId}
    """)
    int updateLikeFormatPublic(@Param("pList") String pList,
                               @Param("userId") String userId,
                               @Param("isPublic") int isPublic);

    /**
     * 某人的收藏夹列表（前端收藏弹窗 + 频道页收藏夹标签用）：
     * 自己的全部可见；别人的只看公开（is_public=1）。
     * video_count=夹内视频数；in_list=当前这条视频是否已在该夹（收藏按钮回显，EXISTS 子查询）。
     * DATE_FORMAT 防 Map 序列化时间戳，与私信收件箱同款处理。
     */
    @Select("""
    SELECT p.playlist_id, p.name, p.description, p.is_public,
           DATE_FORMAT(p.create_time, '%Y-%m-%d %H:%i:%S') AS create_time,
           COUNT(pv.video_id) AS video_count,
           EXISTS(SELECT 1 FROM playlist_video x
                   WHERE x.playlist_id = p.playlist_id AND x.video_id = #{videoId}) AS in_list
    FROM playlist p
    LEFT JOIN playlist_video pv ON pv.playlist_id = p.playlist_id
    WHERE p.user_id = #{owner} AND (p.is_public = 1 OR p.user_id = #{viewer})
    GROUP BY p.playlist_id, p.name, p.description, p.is_public, p.create_time
    ORDER BY p.create_time DESC
    """)
    List<Map<String,Object>> selectLikeFormats(@Param("owner") String owner,
                                               @Param("viewer") String viewer,
                                               @Param("videoId") long videoId);

    //某个收藏夹里的视频（收藏夹详情页用）
    @Select("""
    <script>
    SELECT v.id, v.user_id, v.title, v.video_path, v.view_count,
           DATE_FORMAT(pv.create_time, '%Y-%m-%d %H:%i:%S') AS fav_time
    FROM playlist_video pv
    JOIN video v ON v.id = pv.video_id
    WHERE pv.playlist_id = #{pList}
      AND (v.is_public = 1 OR v.user_id = #{viewerId})
    ORDER BY pv.create_time DESC
    </script>
    """)
    List<Map<String,Object>> selectLikeFormatVideos(@Param("pList") String pList,
                                                    @Param("viewerId") String viewerId);
    //清空某个文件夹
    @Delete("""
    DELETE FROM playlist WHERE playlist_id=#{pList}
    """)
    int clearLikeList(@Param("pList") String pList);

    /**
     *
     * 新消息通知表
     *
     *
     *
     *
     * **/


    //我的通知列表：最新在前，带触发人昵称头像、摘要、未读标记
    @Select("""
    SELECT n.notify_id, n.type, n.video_id, n.comment_id, n.contents, n.is_read,
           DATE_FORMAT(n.create_time, '%Y-%m-%d %H:%i:%S') AS create_time,
           u.user_id AS from_user, u.nickname, u.avatar
    FROM notification n
    JOIN user_information u ON u.user_id = n.from_user
    WHERE n.to_user = #{me}
    ORDER BY n.create_time DESC
    LIMIT #{size} OFFSET #{offset}
    """)
    List<Map<String, Object>> selectMyNotifications(@Param("me")     String me,
                                                    @Param("size")   int size,
                                                    @Param("offset") int offset);


    //***********************************************************消息通知模块***********************************************************
    /**
     *
     *
     * @since 2026/10/14/23:00
     * @说明: 新增消息功能
     *
     *
     *
     *
     *
     *
     * **/
    //写入一条通知（通知失败不应影响主业务，Service 层用 try-catch 包住）
    @Insert("""
    INSERT INTO notification(notify_id,to_user,from_user,type,video_id,comment_id,contents)
    VALUES(#{notifyId},#{toUser},#{fromUser},#{type},#{videoId},#{commentId},#{contents})
    """)
    int insertNotify(@Param("notifyId")  String notifyId,
                     @Param("toUser")    String toUser,
                     @Param("fromUser")  String fromUser,
                     @Param("type")      String type,
                     @Param("videoId")   Long videoId,
                     @Param("commentId") String commentId,
                     @Param("contents")  String contents)    ;

    //查视频作者与标题（点赞/收藏通知要用）
    @Select("SELECT user_id, title FROM video WHERE id=#{id}")
    Map<String,Object> selectVideoOwner(@Param("id") long id);

    //查某条评论的作者（回复了你的评论->要通知被回复的人，不是视频作者）
    @Select("SELECT user_id FROM video_comment WHERE comment_id=#{commentId}")
    String selectCommentOwner(@Param("commentId") String commentId);

    /**
     * 截止2026/10/15/20:17，此设计有通知已读后不会消失通知红点，而是继续存在。这是一个已知的bug。
     * deepseek给我的提示是is_read永远没有改变，需要一个@Update使之置1（0表示未读，1表示已读）
     *
     * **/

    //消除未读的通知红点：把发给我的所有未读通知标记为已读
    @Update("""
    UPDATE notification SET is_read=1
    WHERE to_user=#{me} AND is_read=0
    """)
    int readAndRemoveRedDot(@Param("me") String me);
    //新增封面功能，添加封面
    @Update("""
    UPDATE video SET cover_path=#{coverPath} WHERE id=#{id} AND user_id=#{userId}
    """)
    int updateCover(@Param("coverPath") String coverPath,
                    @Param("id") long id,
                    @Param("userId") String userId);
    //新增观看历史功能，可查询和删除，此处为查询观看历史，一次查询分200条数据，防止因数据过多而查询变慢
    @Select("""
    SELECT h.video_id,
           h.watch_time,
           v.title,
           v.video_path,
           v.cover_path,
           v.view_count,
           -- 删除冗余列
           (SELECT COUNT(*) FROM video_like vl WHERE vl.video_id = v.id) AS like_count,
           v.create_time,
           u.nickname AS uploader,
           u.avatar   AS uploader_avatar
    FROM watch_history h
    LEFT JOIN video v            ON h.video_id = v.id
    LEFT JOIN user_information u ON v.user_id  = u.user_id
    WHERE h.user_id = #{userId}
      AND (v.is_public = 1 OR v.user_id = #{userId})
    ORDER BY h.watch_time DESC
    LIMIT 200
    """)
    List<Map<String,Object>> selectHistory(@Param("userId") String userId);

    //上传我看过的视频，自动上传，看过视频后就可以在历史区块里查找此视频
    @Insert("""
    INSERT INTO watch_history(user_id, video_id, watch_time)
    VALUES(#{userId}, #{videoId}, NOW())
    ON DUPLICATE KEY UPDATE watch_time = NOW()
     """)
    int insertHistory(@Param("userId") String userId,@Param("videoId") long videoId);



    /**
     *
     * @since 2026/10/17/10:02
     * @author Conan Doyle
     * <h1>短视频设计</h1>
     *
     *
     *
     *
     *
     *
     *
     *
     */
    //看短视频
    @Select("""
    <script>
    SELECT v.id, v.user_id, v.title, v.video_path, v.cover_path,
           v.view_count, v.duration_sec, v.create_time, v.is_public,
           (SELECT COUNT(*) FROM video_like vl WHERE vl.video_id = v.id) AS like_count,
           (SELECT COUNT(*) FROM video_comment vc WHERE vc.video_id = v.id) AS comment_count,
           u.nickname AS uploader, u.avatar AS uploader_avatar,
               CONCAT('/videos/', SUBSTRING_INDEX(SUBSTRING_INDEX(v.video_path, CHAR(92), -1), '/', -1)) AS play_url
    FROM video v
    LEFT JOIN user_information u ON v.user_id = u.user_id
    WHERE v.is_short = 1
      AND v.is_kids = 0
      AND (v.is_public = 1 OR v.user_id = #{viewerId})
    ORDER BY (v.view_count * 0.3 +
              (SELECT COUNT(*) FROM video_like vl WHERE vl.video_id = v.id) * 0.7) DESC,
             v.create_time DESC
    LIMIT #{size} OFFSET #{offset}
    </script>
    """)
    List<Map<String,Object>> selectShortFeed(@Param("size") int size, @Param("offset") int offset,
                                             @Param("viewerId") String viewerId);
    /**
     * @since  2026/10/19/14:15
     * @功能: 评论区点赞，在视频 id为id的情况下点赞此评论
     *
     *
     * **/
    //点赞：插入一条 (user_id, comment_id)。联合主键保证同一人同一评论只能赞一次，
    //重复点赞会抛 DuplicateKeyException，由 Service 捕获处理。
    @Insert("""
    INSERT INTO comment_like(user_id, comment_id) VALUES(#{me}, #{commentId})
    """)
    int addCommentLike(@Param("me") String me, @Param("commentId") String commentId);

    // 取消点赞：删掉那一行，返回1=成功取消，0=本来就没赞过
    @Delete("""
    DELETE FROM comment_like WHERE user_id=#{me} AND comment_id=#{commentId}
    """)
    int removeCommentLike(@Param("me") String me, @Param("commentId") String commentId);

    // 某条评论的赞数
    @Select("SELECT COUNT(*) FROM comment_like WHERE comment_id=#{commentId}")
    int countCommentLikes(@Param("commentId") String commentId);

    // 我赞没赞过这条（前端按钮实心/空心），附带排他锁
    @Select("SELECT COUNT(*) FROM comment_like WHERE user_id=#{me} AND comment_id=#{commentId} FOR UPDATE")
    int likedByMe(@Param("me") String me, @Param("commentId") String commentId);
    /**
     * 评论区的点赞通知
     * 2026/10/20/11:11
     * Kitaajya
     *
     * **/
    // 查评论的作者、所属视频ID、评论内容（用于发点赞通知）
    @Select("SELECT user_id, video_id, contents FROM video_comment WHERE comment_id = #{commentId}")
    Map<String, Object> selectCommentInfoForNotify(@Param("commentId") String commentId);


    /**
     * 把数据库的内容塞给DeepSeek
     *
     * **/
    //把所有点赞信息喂给DeepSeek
    @Select("""
    SELECT * FROM comment_like
    """)
    List<Map<String,Object>> getCommentLike();
    /**把视频id为id`(特定视频)的评论区喂给DeepSeek，并让它总结评论**/
    @Select("""
    SELECT * FROM video_comment WHERE video_id=#{vid}
    """)
    List<Map<String,Object>> selectSpecialVideoCommentsForDeepSeek(@Param("vid") long vid);
    /**
     * 关于视频审核，禁止色情、暴力、敏感内容|
     *
     * 检查视频标题是否合法
     * **/
    @Select("""
    SELECT pw.message
    FROM video v
    JOIN prohibit_words pw
        ON v.title LIKE CONCAT('%', pw.message, '%')
    WHERE v.id = #{videoId}
    """)
    List<String> findHitWordsByVideoId(@Param("videoId") long videoId);
    /**
     * 如果视频标题不合法，退回视频
     * **/
    @Delete("""
    DELETE FROM video where id=#{prohibitedVideoId}
    """)
    int deleteProhibitedVideo(@Param("prohibitedVideoId") long prohibitedVideoId);

    /** 内容审核违规：软下架视频（仅自己可见），作者仍可查看与申诉 */
    @Update("UPDATE video SET is_public=0 WHERE id=#{videoId}")
    int takeDownVideo(@Param("videoId") long videoId);
    /**
     * 上传前校验：查一段文本（标题）是否包含违禁词
     * 返回命中的违禁词列表，为空则表示安全
     */
    @Select("""
    SELECT message FROM prohibit_words 
    WHERE #{content} LIKE CONCAT('%', message, '%')
    """)
    List<String> findHitWordsByContent(@Param("content") String content);
    /**
     * @since 2026/10/28/22:58
     * @author Conan Doyle
     * @功能: 添加AI自动删除违规评论的功能，封装亮点。
     *
     *在controller层调用DeepSeek删除
     *
     *
     *
     *
     *
     *
     *
     *
     * **/
    //查找包含违禁词的评论ID（利用现有的 prohibit_words 表）
    @Select("""
    SELECT vc.comment_id 
    FROM video_comment vc
    JOIN prohibit_words pw ON vc.contents LIKE CONCAT('%', pw.message, '%')
    """)
    List<String> findViolationCommentIds();

    //真正删除操作（这就是上面想写的 @Delete）
    @Delete("""
    DELETE FROM video_comment WHERE comment_id = #{commentId}
    """)
    int deleteComment(@Param("commentId") String commentId);
    /**
     * 获取违规词表
     * **/
    @Select("""
    SELECT * FROM prohibit_words
    """)
    List<Map<String,Object>> getProhibitedWords();
    /**获得视频下方的评论，无userId，单参，绝对不要同名重载！**/
    @Select("""
    SELECT comment_id, user_id, contents, create_time 
    FROM video_comment 
    WHERE video_id=#{videoId}
    ORDER BY create_time ASC
    """)
    List<Map<String,Object>> selectCommentsByIdOnlyOneArgument(@Param("videoId") long videoId);
    /**
     * @说明: 删除违规评论
     * **/
     @Delete("DELETE FROM video_comment WHERE comment_id = #{commentId}")
     int deleteCommentById(@Param("commentId") String commentId);
    /**
     * DeepSeek自动化删除
     * **/
    @Select("""
    SELECT comment_id, contents
    FROM video_comment
    WHERE video_id = #{videoId}
    """)
    List<Map<String, Object>> selectCommentsForAudit(@Param("videoId") long videoId);
    @Delete("DELETE FROM video_comment WHERE parent_id = #{parentId}")
    int deleteRepliesByParent(@Param("parentId") String parentId);
    /**
     * DeepSeek扫描评论表，查看是否存在某条评论存在“@DeepSeek”字段，如果存在，则意味着发表评论的人在呼叫DeepSeek需要回答问题。
     * @see #selectCommentsById(long, String)
     * **/
    @Select("SELECT COUNT(*) FROM video_comment WHERE parent_id = #{parentId} AND user_id = #{userId}")
    Integer countReplyByUser(@Param("parentId") String parentId,
                             @Param("userId") String userId);
    /**
     * 获取全站视频热榜
     * 热度算法：播放量 * 0.3 + 点赞量 * 0.7 (通过联表统计点赞数)
     */
    @Select("SELECT v.*, " +
            "       u.nickname AS up_name, " +      // 假设你想带出UP主名字
            "       u.avatar AS up_avatar, " +      // 假设你想带出UP主头像
            "       COUNT(vl.user_id) AS like_count " + // 统计真实点赞数
            "FROM video v " +
            "LEFT JOIN user_information u ON v.user_id = u.user_id " +
            "LEFT JOIN video_like vl ON v.id = vl.video_id " +
            "WHERE v.is_short = 0 " +              // 过滤掉短视频，只在主页显示长视频
            "AND (v.is_public = 1 OR v.user_id = #{viewerId}) " + // 仅自己可见的只给本人
            "GROUP BY v.id " +
            "ORDER BY (v.view_count * 0.3 + COUNT(vl.user_id) * 0.7) DESC " +
            "LIMIT 20")                            // 取前20名
    List<Map<String,Object>> selectHotVideos(@Param("viewerId") String viewerId);

    /**
     * 我的某个视频屏蔽某些人（视频级屏蔽）：
     *   <code>video_shield</code>一行 = <code>(up_id, video_id, user_id)</code>，即"这个视频不给这个人看"。
     *   同一个人可以在 A 视频被屏蔽、在 B 视频照常可见——这是和旧版全站屏蔽的本质区别。
     * 屏蔽：批量插入，<code>ON DUPLICATE KEY UPDATE</code>保证重复屏蔽幂等，不报主键冲突。
     */
    @Insert("""
    <script>
    INSERT INTO video_shield (up_id, video_id, user_id) VALUES
    <foreach collection="userIds" item="uid" separator=",">
        (#{upId}, #{videoId}, #{uid})
    </foreach>
    ON DUPLICATE KEY UPDATE create_time = create_time
    </script>
    """)
    int obscureMyVideoBatch(@Param("upId") String upId,
                            @Param("videoId") long videoId,
                            @Param("userIds") List<String> userIds);

    /**
     * 取消我的屏蔽，批量操作。
     * videoId 传 null = 解除这个 UP 主名下所有视频对这些人的屏蔽（个人主页批量清人用）；
     * 传具体视频 ID = 只解除这个视频下的屏蔽。
     * **/
    @Delete("""
    <script>
    DELETE FROM video_shield
    WHERE up_id = #{upId}
    <if test="videoId != null">
        AND video_id = #{videoId}
    </if>
      AND user_id IN
    <foreach collection="userIds" item="uid" open="(" separator="," close=")">
        #{uid}
    </foreach>
    </script>
    """)
    int cancelShieldBatch(@Param("upId")    String upId,
                          @Param("videoId") Long videoId,
                          @Param("userIds") List<String> userIds);

    /**
     * 查看我屏蔽了多少人（按人去重：同一个人被我在 3 个视频屏蔽，只算 1 个人）
     * **/
    @Select("""
    SELECT COUNT(DISTINCT user_id) FROM video_shield WHERE up_id = #{upId}
    """)
    int countHowManyPeopleIObscured(@Param("upId") String upId);

    /**
     * 查看我屏蔽的人的信息（视频级）
     * 返回 video_id / video_title，前端按视频分组展示；videoId 传 null 表示查全部视频。
     * **/
    @Select("""
    <script>
    SELECT vs.up_id, vs.video_id, vs.user_id, vs.create_time,
           u.nickname, u.avatar, v.title AS video_title
    FROM video_shield vs
    LEFT JOIN user_information u ON vs.user_id = u.user_id
    LEFT JOIN video v ON vs.video_id = v.id
    WHERE vs.up_id = #{upId}
    <if test="videoId != null">
        AND vs.video_id = #{videoId}
    </if>
    ORDER BY vs.video_id DESC, vs.create_time DESC
    </script>
    """)
    List<Map<String,Object>> selectObscuredUsersInformation(@Param("upId") String upId,
                                                            @Param("videoId") Long videoId);

    /**
     * 这个人是否被这个视频屏蔽了（评论前校验、播放页判定"不可见"都用它）
     * **/
    @Select("""
    SELECT COUNT(*) FROM video_shield WHERE video_id = #{videoId} AND user_id = #{userId}
    """)
    int countShieldByVideoAndUser(@Param("videoId") long videoId,
                                  @Param("userId") String userId);

    /**
     * 这个视频是不是这个 UP 主的（屏蔽前校验，防止拿别人的视频 ID 乱屏蔽）
     * **/
    @Select("""
    SELECT COUNT(*) FROM video WHERE id = #{videoId} AND user_id = #{userId}
    """)
    int countVideoOwner(@Param("videoId") long videoId,
                        @Param("userId") String userId);
    /**
     * @since 2026/11/05/16:57
     * @author Conan Doyle
     * @功能: 禁止某人评论我的视频，但是可以看我的视频。半拉黑功能
     * **/
    @Insert("""
    INSERT INTO user_block (user_id, blocked_user_id) VALUES (#{userId}, #{blockedUserId})
    ON DUPLICATE KEY UPDATE create_time = create_time
    """)
    int blockUser(@Param("userId") String userId,
                  @Param("blockedUserId") String blockedUserId);
    @Delete("""
    DELETE FROM user_block WHERE user_id = #{userId} AND blocked_user_id = #{blockedUserId}
    """)
    int unblockUser(@Param("userId") String userId,
                    @Param("blockedUserId") String blockedUserId);
    @Select("""
    SELECT blocked_user_id, create_time, u.nickname, u.avatar
    FROM user_block ub
    LEFT JOIN user_information u ON ub.blocked_user_id = u.user_id
    WHERE ub.user_id = #{upId}
    """)
    List<Map<String,Object>> selectBlockedUsers(@Param("upId") String upId);
    /**
     * @功能: 举报视频评论，被举报的评论进入Redis缓存，防止数据库被打爆，之后入库，给DeepSeek审核；DeepSeek会检查这个举报理由是否合理，
     * 并将举报结果以通知的形式返还给用户
     *
     * @param reportId  举报ID（13位随机字符串，服务端或前端生成）
     * @param commentId 被举报的评论ID
     * @param userId    举报人用户ID
     * @param reason    举报原因，如 porn/abuse/ad/spam/illegal/other
     * @param detail    补充说明，可空，最长 500 字
     * @return 成功/失败结果
     * @since 2026/11/09/09:14
     * @author Conan Doyle
     * @see #deleteCommentById(String)
     */
    @Insert("""
    INSERT INTO video_comment_report(report_id,comment_id,user_id,reason,detail,status,handle_time,create_time)
    VALUES (#{reportId},#{commentId},#{userId},#{reason},#{detail},#{status},#{handleTime},#{createTime})
    """)
    int report(@Param("reportId")   String reportId,
               @Param("commentId")  String commentId,
               @Param("userId")     String userId,
               @Param("reason")     String reason,
               @Param("detail")     String detail,
               @Param("status")     int status,                // 新建传 0
               @Param("handleTime") LocalDateTime handleTime,  // 新建传 null
               @Param("createTime") LocalDateTime createTime  );
    /**
     *
     * @since 2026/11/09/13:30
     * @author Conan Doyle
     *
     * @说明: DeepSeek审核被举报的评论，浏览举报表并做出判断。利用以上两个接口。
     * @apiNote
     * <div> <code>getCommentsId()</code>:只拿待审的评论 ID（去重）</div>
     * <div> <code>getCommentForAudit(String commentId)</code>:利用Mapper 1
     * 返回的<code>comment_id</code>查询<code>comment_id</code>对应的功能</div>
     * @return
     * <div>
     *     <code>getCommentsId()</code>-><code>comment_id</code>
     * </div>
     * <div>
     *     <code>getCommentForAudit(String commentId)</code>-><code>comment's content</code>
     * </div>
     *
     *
     **
     * */
    @Select("""
    SELECT DISTINCT comment_id
    FROM video_comment_report
    WHERE status = 0
    """)
    List<String> getCommentsId();
    @Select("""
    SELECT c.comment_id AS commentId,
           c.contents   AS contents,
           GROUP_CONCAT(DISTINCT r.reason) AS reason,
           GROUP_CONCAT(DISTINCT r.detail) AS detail
    FROM video_comment c
    JOIN video_comment_report r ON r.comment_id = c.comment_id
    WHERE c.comment_id = #{commentId} AND r.status = 0
    GROUP BY c.comment_id, c.contents
    """)
    Map<String, Object> getCommentForAudit(@Param("commentId") String commentId);
    //驳回
    @Update("""
    UPDATE video_comment_report
    SET status = 2, handle_time = NOW()
    WHERE comment_id = #{commentId} AND status = 0
    """)
    int rejectReports(@Param("commentId") String commentId);

    /**
     * @功能: 我举报过的评论（"举报历史"页用）。按举报时间倒序，最多 200 条。
     * @说明:
     *   <div>
     *       <code>LEFT JOIN video_comment</code>是为了带出被举报评论的正文摘要和它属于哪个视频，
     *          评论被 AI 判违规删掉后，举报记录会按外键 <code>ON DELETE CASCADE</code>一起消失
     *          （表结构如此），所以这里查到的通常是"待处理(0)"和"已驳回(2)"。
     *   </div>
     *   <div>
     *       <code>videoId</code>传 0 表示"我全部举报"，传具体视频 ID 就只查这个视频下的举报——
     *      播放页用它来判断"这条评论我是不是已经举报过了"。
     *   </div>
     * @since 2026/11/09/16:40
     **/
    @Select("""
    <script>
    SELECT r.report_id  AS reportId,
           r.comment_id AS commentId,
           r.reason,
           r.detail,
           r.status,
           DATE_FORMAT(r.create_time, '%Y-%m-%d %H:%i:%S') AS createTime,
           DATE_FORMAT(r.handle_time, '%Y-%m-%d %H:%i:%S') AS handleTime,
           c.video_id   AS videoId,
           c.contents   AS commentContents,
           c.user_id    AS commentUserId,
           u.nickname   AS commentUserName
    FROM video_comment_report r
    LEFT JOIN video_comment c       ON c.comment_id = r.comment_id
    LEFT JOIN user_information u    ON u.user_id    = c.user_id
    WHERE r.user_id = #{userId}
    <if test="videoId != null and videoId > 0">
        AND c.video_id = #{videoId}
    </if>
    ORDER BY r.create_time DESC
    LIMIT 200
    </script>
    """)
    List<Map<String,Object>> selectMyReports(@Param("userId")  String userId,
                                             @Param("videoId") long videoId);
    /**
     * <h1>发表视频评论，支持纯文字 / 纯表情 / 文字 + 单个表情。</h1>
     *
     * <p>与 {@link #addComment(String, long, String, String, String, String)} 的区别：本方法额外写入
     * {@code comment_type / emoji_id / emoji_owner} 三列。纯文字评论请走老方法（列走默认值）。
     *
     * <p>字段约定（见 video_comment 表注释）：
     * <ul>
     *   <li>{@code comment_type}：{@code text} / {@code emoji} / {@code text_emoji}，由 Service 推导；</li>
     *   <li>{@code emoji_owner}：{@code official}=官方库 {@code emoji_item}，
     *       {@code user}=用户库 {@code user_emoji}，决定 {@code emoji_id} 去哪张表查，
     *       <b>不是</b>表情归属者的 userId；</li>
     *   <li>{@code contents} 为 <code>NOT NULL</code>，纯表情评论传空串 {@code ""}；</li>
     *   <li>{@code parent_id} 有外键，一级评论必须传 {@code null}，不能传空串。</li>
     * </ul>
     *
     * @since 2026/11/14/23:51
     * @see #addComment(String, long, String, String, String, String)
     */
    @Insert("""
    INSERT INTO video_comment(comment_id, video_id, user_id, contents, parent_id,
                              comment_type, emoji_id, emoji_owner, ip_location)
    VALUES(#{commentId}, #{videoId}, #{userId}, #{content}, #{parentId},
           #{commentType}, #{emojiId}, #{emojiOwner}, #{ipLocation})
    """)
    int addCommentWithEmoji(@Param("commentId")   String commentId,
                            @Param("videoId")     long   videoId,
                            @Param("userId")      String userId,
                            @Param("content")     String content,
                            @Param("parentId")    String parentId,
                            @Param("commentType") String commentType,
                            @Param("emojiId")     String emojiId,
                            @Param("emojiOwner")  String emojiOwner,
                            @Param("ipLocation")  String ipLocation    );

    /** 表情评论入库前校验：官方表情必须真实存在且启用 */
    @Select("SELECT COUNT(*) FROM emoji_item WHERE emoji_id = #{emojiId} AND enabled = 1")
    int countOfficialEmoji(@Param("emojiId") String emojiId);

    /** 表情评论入库前校验：用户表情必须是当前用户自己库里（自己上传或收藏的）且未删除 */
    @Select("""
    SELECT COUNT(*) FROM user_emoji
    WHERE emoji_id = #{emojiId} AND owner_id = #{ownerId} AND enabled = 1
    """)
    int countMyUserEmoji(@Param("emojiId") String emojiId, @Param("ownerId") String ownerId);

    /**
     * <h1>视频的隐私性设置</h1>
     * @author Conan Doyle
     * @since 2026/12/09/17:01
     *
     * @功能: 把视频设置成隐私，仅自己可见。
     * @param videoId
     * @param userId
     * @return 1 公开视频；0，隐藏视频，其他人看不见
     * <div>
     *     注意：默认<code>isPublic==1</code>。如果上传视频时想要把此视频设置成隐私，可以在上传视频的页面下方勾选“仅自己可见选项”，这个选项默认是不勾选的。
     *      如果上传视频结束后用户想要把视频设置成隐私，仅自己可见，可以在视频下方的三个竖线（设置里）勾选“仅自己可见”
     * </div>
     *
     * **/
    @Update("""
    update video set is_public=0 WHERE id=#{videoId} AND user_id=#{userId}
    """)
    int setVideoPrivate(@Param("videoId") long videoId,@Param("userId") String userId);

    /**
     * 投币boost，像B站那样实现投币，这个硬币叫油币。每人默认100个，可以增加和减少。
     * <p>
     * 投币者（sendUserId）向 videoId 对应的视频投币时，自己的钱包（user_information.boost）减少，
     * 视频获币数（video.boost）增加。两条更新放在同一条 UPDATE 中，由数据库保证原子性；
     * 同时用 {@code u.boost >= quantity} 作为条件，余额不足时整条语句不生效（返回 0），
     * 避免先查后改带来并发超扣。
     *
     * @param sendUserId    投币者用户ID
     * @param receiveUserId 视频发布者用户ID（同时校验视频归属，防止传错视频ID）
     * @param videoId       视频ID
     * @param quantity      本次投币数量，1-3
     * @return 1 表示投币成功；0 表示余额不足或视频不属于 receiveUserId
     * @since 2026/12/19/14:25
     * @author Conan Doyle
     */
    @Update("""
    UPDATE user_information u
      JOIN video v ON v.id = #{videoId} AND v.user_id = #{receiveUserId}
    SET u.boost = u.boost - #{quantity},
        v.boost = v.boost + #{quantity}
    WHERE u.user_id = #{sendUserId} AND u.boost >= #{quantity}
    """)
    int sendAndReceiveBoosts(@Param("sendUserId") String sendUserId,
                             @Param("receiveUserId") String receiveUserId,
                             @Param("videoId") long videoId,
                             @Param("quantity") int quantity);

    /** 记录一次投币流水（与上面的扣加动作放在同一事务里） */
    @Insert("""
    INSERT INTO boost_record(user_id, video_id, quantity) VALUES(#{userId}, #{videoId}, #{quantity})
    """)
    int insertBoostRecord(@Param("userId") String userId,
                          @Param("videoId") long videoId,
                          @Param("quantity") int quantity);

    /** 某人对某视频累计已投的油币数（每个视频最多累计投 3 枚） */
    @Select("""
    SELECT COALESCE(SUM(quantity), 0) FROM boost_record WHERE user_id=#{userId} AND video_id=#{videoId}
    """)
    int sumMyBoostForVideo(@Param("userId") String userId, @Param("videoId") long videoId);

    /** 查询个人油币余额 */
    @Select("SELECT boost FROM user_information WHERE user_id=#{userId}")
    Integer selectBoostBalance(@Param("userId") String userId);

    /** 查询某个视频收到的油币数（展示 Youtuber 的获币数量） */
    @Select("SELECT boost FROM video WHERE id=#{videoId}")
    Integer selectVideoBoost(@Param("videoId") long videoId);

    /** 按视频 ID 取视频文件路径（内部审核/转文字用，不区分公开与私密） */
    @Select("SELECT video_path FROM video WHERE id=#{id}")
    String selectVideoPathForWords(@Param("id") long id);

    /** 读取已提取的视频文字稿（video_word.id 与 video.id 一一对应） */
    @Select("SELECT word FROM video_word WHERE id=#{id}")
    String selectVideoWord(@Param("id") long id);

    /** 写入/更新视频文字稿：转写结果按 video.id 覆盖保存，避免重复转写 */
    @Insert("""
    INSERT INTO video_word(id, word) VALUES(#{id}, #{word})
    ON DUPLICATE KEY UPDATE word = VALUES(word)
    """)
    int upsertVideoWord(@Param("id") long id, @Param("word") String word);

    /**
     * @说明: AI总结视频表，点击视频下方的DeepSeek总结，即可让DeepSeek扫描视频中的音频，然后做出总结。
     * AI总结视频表如下：
     * <pre>{@code
     * CREATE TABLE IF NOT EXISTS video_ai_summary (
     *      id          BIGINT NOT NULL PRIMARY KEY COMMENT '对应 video.id，1:1',
     *      ai_summary  TEXT NULL COMMENT 'AI 摘要/章节结论',
     *      model       VARCHAR(64) NOT NULL DEFAULT '' COMMENT '生成模型或提示词版本',
     *      update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
     *          ON UPDATE CURRENT_TIMESTAMP COMMENT '生成/更新时间',
     *      CONSTRAINT fk_video_ai_summary_video FOREIGN KEY (id)
     *          REFERENCES video(id) ON DELETE CASCADE
     * ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
     *     COMMENT='视频 AI 摘要缓存表';}
     * </pre>
     * @implSpec 本模块将依次实现DeepSeek写入总结、查看视频总结的接口。
     * **/
    @Insert("""
    INSERT IGNORE INTO video_ai_summary(id, ai_summary) VALUES(#{id}, #{summary})
    ON DUPLICATE KEY UPDATE ai_summary = VALUES(ai_summary),
                            update_time = CURRENT_TIMESTAMP
    """)
    int insertAISummary(@Param("id") long id,@Param("summary") String summary);
    @Select(""" 
    SELECT ai_summary FROM video_ai_summary WHERE id=#{id}
    """)
    List<Map<String,Object>> selectAISummary(@Param("id") long id);

    /**
     * @since 2026/12/31/09:45
     * @author Conan Doyle
     * @说明: 在评论区中发送图片，图片数量>=0。
     *        多张图片的 URL 用英文逗号拼成 pictures 传入，由 Service 统一校验；
     *        comment_type 由 Service 推导：image（纯图）/ text_image（图文）/ text（无图）。
     *        parent_id 有外键，一级评论必须传 null，不能传空串。
     */
    @Insert("""
    INSERT IGNORE INTO video_comment(comment_id, video_id, user_id, contents, parent_id,
                              comment_type, pictures, ip_location)
    VALUES(#{commentId}, #{videoId}, #{userId}, #{content}, #{parentId},
           #{commentType}, #{pictures}, #{ipLocation})
    """)
    int sendPictures2VideoComments(@Param("commentId")   String commentId,
                                   @Param("videoId")     long   videoId,
                                   @Param("userId")      String userId,
                                   @Param("content")     String content,
                                   @Param("parentId")    String parentId,
                                   @Param("commentType") String commentType,
                                   @Param("pictures")    String pictures,
                                   @Param("ipLocation")  String ipLocation);

}
