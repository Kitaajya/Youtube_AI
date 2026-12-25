package org.designer.youtube.mapper;


import org.apache.ibatis.annotations.*;

import java.util.List;
import java.util.Map;

/**
 *
 *
 * @since 2026/12/23/14:00
 * @author Conan Doyle
 *
 * @说明: 对未满18岁的未成年小孩开发一个有时长限制的video模块，且需经过解锁。此模块由家长处理年龄、小孩性别及爱好。
 * 普通视频的is_kids默认为0，在主页显示。只有特标不会进入Youtube主页里，而是进入youtube kids模块里。
 * 要想进入此模块，需要开锁。
 * <code>video</code>数据库：
 * <pre>{@code
 * -- auto-generated definition
 * create table video
 * (
 *     id           bigint auto_increment
 *         primary key,
 *     user_id      varchar(13)                        not null,
 *     title        varchar(200)                       not null,
 *     video_path   varchar(500)                       null,
 *     view_count   int      default 0                 not null,
 *     create_time  datetime default CURRENT_TIMESTAMP null,
 *     cover_path   varchar(500)                       null,
 *     is_short     tinyint  default 0                 null,
 *     duration_sec int      default 0                 not null comment '视频时长(秒)',
 *     is_vertical  tinyint  default 0                 not null comment '1=竖屏',
 *     is_vip_only  tinyint  default 0                 not null comment '1=会员专享视频',
 *     is_public    tinyint  default 1                 not null comment '1=公开 0=私密',
 *     boost        int      default 0                 not null comment '该视频收到的油币数',
 *     is_kids      tinyint  default 0                 not null comment '0=普通 1=儿童可见',
 *     constraint fk_video_user
 *         foreign key (user_id) references user_information (user_id)
 *             on delete cascade
 * );
 *
 * create index idx_kids
 *     on video (is_kids, is_public);
 *
 * create index idx_short_time
 *     on video (is_short asc, create_time desc);
 *
 * create index idx_video_title
 *     on video (title);
 *
 * create index idx_video_user
 *     on video (user_id);
 * }</pre>
 * <code>Youtube Kids</code>数据库(此数据库不存储视频)：
 * <pre>{@code
 * create table IF NOT EXISTS kids_video_information(
 *     username varchar(20), -- 如果此账号与登录的Youtube号不一致，禁止登录。为了防止某些人冒充此账号登录kids
 *     user_id varchar(13),
 *     password long
 * );}</pre>
 *
 * **/
public interface YoutubeKidsVideoMapper {
    /**
     * @说明: 向Youtube kids添加视频，把is_kids设置成1
     * @since 2026/12/23/14:41
     * @author Conan Doyle
     * **/
    @Insert("""
    INSERT INTO video(user_id,title,video_path,is_short,duration_sec,is_vertical,is_vip_only,is_kids)
    VALUES(#{userId},#{title},#{videoPath},#{isShort},#{durationSec},#{isVertical},#{isVipOnly},#{isKids})
    """)
    int addKidsVideo(@Param("userId")       String userId,
                    @Param("title")         String title,
                    @Param("videoPath")     String videoPath,
                    @Param("isShort")       int isShort,
                    @Param("durationSec")   int durationSec,
                    @Param("isVertical")    int isVertical,
                    @Param("isVipOnly")     int isVipOnly,
                    @Param("isKids")        int isKids);
    /**
     * @说明: 视频作者把当前视频设置成儿童视频，执行<code>UPDATE video SET is_kids=1 WHERE user_id=#{userId} AND id=#{id}</code>，
     * 这样能保证改动的视频是视频作者本人的，其他人无法改动，因为id-userId绑定了。设置按钮在视频下方的三个点里
     * @since 2026/12/23/14:49
     * @author Conan Doyles
     * **/
    @Update("""
    UPDATE video SET is_kids=1 WHERE user_id=#{userId} AND id=#{id}
    """)
    int setKidsOnKnownVideo(@Param("userId") String userId,@Param("id") long id);
    /**
     * @说明: 查看kids视频，所有的。
     */
    @Select("SELECT * FROM video WHERE is_kids=1")
    List<Map<String,Object>> selectKidsVideo();
    /**
     * @说明: 我删除我自己投稿的视频，注意视频id是long类型！
     * **/
    @Delete("""
    DELETE FROM video WHERE id=#{id} AND user_id=#{userId}
    """)
    int deleteKidsVideo(@Param("id") long id,@Param("userId") String userId);
    /**
     * @说明: 第三方删除Youtube Kids视频，不需要经过视频作者本人同意。本接口将用在DeepSeek AI审核上
     * @see #deleteKidsVideo(long, String)
     * @注意: 相较于<code>int deleteKidsVideo(id,userId)</code>，不需要经过<code>userId</code>的筛选
     * **/
    @Delete("DELETE FROM video WHERE id=#{id}")
    int deleteKidsVideoWithoutAuthor(@Param("id") long id);
    /**
     * @说明: 根据id搜索Youtube kids视频
     * @see #setKidsOnKnownVideo(String, long)
     *
     * **/
    @Select("SELECT * FROM video WHERE is_kids=1 AND id=#{id}")
    List<Map<String,Object>> selectVideoById(@Param("id") long id);
}
