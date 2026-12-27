package org.designer.youtube.mapper;

import org.apache.ibatis.annotations.*;
import org.designer.youtube.entity.UserInformation;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

//数据库表名user_information
public interface UserInformationMapper {
    //注册账号
    @Insert("""
    INSERT INTO user_information(user_id,username,password,nickname,email,phone,ip_location) 
    VALUES(#{userId},#{username},#{password},#{nickname},#{email},#{phone},#{ipLocation});
    """)
    int createNewAccount(@Param("userId") String userId,@Param("username") String username,@Param("password") String password,
                         @Param("nickname") String nickname,@Param("email") String email,@Param("phone") String phone,
                         @Param("ipLocation") String ipLocation);

    /** 登录或更新资料时刷新账号 IP 属地 */
    @Update("UPDATE user_information SET ip_location = #{ipLocation} WHERE user_id = #{userId}")
    int updateIpLocation(@Param("userId") String userId, @Param("ipLocation") String ipLocation);
    //查重id
    @Select("SELECT COUNT(*) FROM user_information WHERE user_id = #{userId}")
    int isDuplicate(@Param("userId") String userId);
    //登录：按用户名查用户
    @Select("""
    SELECT user_id     AS userId,
           username,
           password,
           nickname,
           avatar,
           email,
           phone,
           create_time AS createTime
    FROM user_information
    WHERE username = #{username}
    """)
    UserInformation selectByUsername(@Param("username") String username);
    //查看我关注了谁
    @Select("""
    SELECT u.user_id, u.nickname, u.avatar, s.create_time AS follow_time
    FROM subscription s
    JOIN user_information u ON u.user_id = s.up_id
    WHERE s.fan_id = #{me}
    ORDER BY s.create_time DESC
    """)
    List<Map<String,Object>> selectIFollowWhom(@Param("me") String me);
    //查看谁关注了我
    @Select("""
    SELECT u.user_id, u.nickname, u.avatar, s.create_time AS follow_time
    FROM subscription s
    JOIN user_information u ON u.user_id = s.fan_id
    WHERE s.up_id = #{me}
    ORDER BY s.create_time DESC
    """)
    List<Map<String,Object>> selectMyFans(@Param("me") String me);


    /** <h1>关注关系表：一条记录 = 一次关注（与 <code>video_like</code> 同构）</h1>
    *  <pre>{@code
     *   CREATE TABLE IF NOT EXISTS subscription(
    *       fan_id      VARCHAR(13) NOT NULL,   -- 关注者（粉丝）
    *       up_id       VARCHAR(13) NOT NULL,   -- 被关注者（UP主）
    *       create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    *       PRIMARY KEY (fan_id, up_id),        -- 联合主键 = 一人只能关注一次
    *       KEY idx_sub_up (up_id, create_time),        -- 查"某人有哪些粉丝"走索引
    *       CONSTRAINT fk_sub_fan FOREIGN KEY (fan_id)
    *           REFERENCES user_information(user_id) ON DELETE CASCADE,
    *       CONSTRAINT fk_sub_up FOREIGN KEY (up_id)
    *           REFERENCES user_information(user_id) ON DELETE CASCADE
    *   ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
     *   }
    *</pre>
    */


    //我关注up主，我是up主的粉丝
    @Insert("""
    INSERT INTO subscription(fan_id,up_id) VALUES (#{me},#{upId})
    """)
    int follow(@Param("me") String me,@Param("upId") String upId);
    //我取关up主，我原本是此up主的粉丝，现在不是了
    @Delete("""
    DELETE FROM subscription WHERE fan_id=#{me} AND up_id=#{upId}
    """)
    int unfollow(@Param("me") String me,@Param("upId") String upId);

    /**
     * <h3>把数据库的信息喂给DeepSeek</h3>
     * **/
    //把用户表信息喂给DeepSeek
    @Select("""
    SELECT user_id,nickname,avatar,birthday FROM user_information
    """)
    List<Map<String,Object>> getUserInformationForDeepSeek();

    /**
     * <h3>校验昵称是否包含违禁词，返回命中的违禁词数量</h3>
     * @return 返回 0 表示通过，> 0 表示命中，应拒绝注册
     */
    @Select("""
    SELECT COUNT(*)
    FROM prohibit_words p
    WHERE #{nickname} LIKE CONCAT('%', p.message, '%')
    """)
    int countProhibitedWords(@Param("nickname") String nickname);
    /**
     * 改nickname
     * **/
    @Update("""
    UPDATE user_information SET nickname=#{newNickname} WHERE user_id=#{userId}
    """)
    int editNickname(@Param("newNickname") String newNickname,@Param("userId")String userId);
     /**
      * 获取昵称
      * **/
     @Select("""
     SELECT nickname FROM user_information WHERE user_id=#{userId}
     """)
     String getNickname(@Param("userId") String userId);
     /** @deprecated  **/
     @Select("SELECT user_id FROM user_information WHERE nickname IS NOT NULL")
     List<String> getAllUserIds();
     /**
      * 添加出生日期
      * **/
     @Update("UPDATE user_information SET birthday = #{birthday} WHERE user_id = #{userId}")
     int addBirthday(@Param("birthday") LocalDateTime birthday, @Param("userId") String userId);
    /**
     * 查看我的生日
     * **/
     @Select("""
     SELECT DATE_FORMAT(birthday, '%Y-%m-%d') AS birthday
     FROM user_information WHERE user_id=#{userId}
     """)
     List<Map<String,Object>> selectMyBirthday(@Param("userId") String userId);
     /**
      * 查询今天生日的用户
      *
      * **/
      @Select("""
      SELECT user_id AS userId, nickname 
        FROM user_information 
      WHERE birthday IS NOT NULL 
        AND DATE_FORMAT(birthday, '%m-%d') = DATE_FORMAT(CURDATE(), '%m-%d')
     """)
      List<Map<String, Object>> selectTodayBirthdayUsers();

    /** 根据用户名或昵称模糊搜索（最多返回 10 条）**/
    @Select("""
    SELECT user_id AS userId, nickname, username, avatar
    FROM user_information 
    WHERE nickname LIKE CONCAT('%', #{keyword}, '%') 
       OR username LIKE CONCAT('%', #{keyword}, '%')
    LIMIT 10
    """)
    List<Map<String, Object>> searchUsers(@Param("keyword") String keyword);

    /**
     * 按 userId 精确取一条用户简要资料。
     * 频道页（profile.html?userId=xxx）只拿到 ID、没有昵称，
     * 之前只能退化成硬编码的 "UP主"，这里让页面按 ID 反查真实昵称/头像。
     */
    @Select("""
    SELECT user_id AS userId, nickname, username, avatar, signature, ip_location AS ipLocation
    FROM user_information
    WHERE user_id = #{userId}
    """)
    Map<String, Object> selectUserBrief(@Param("userId") String userId);

    /**
     * 修改个人简介（播放页右侧作者卡、频道页头部都用这一列）。
     * 注意：MySQL 的 UPDATE 在"新旧值相同"时返回 0，不能拿返回值判断是否成功，
     * 所以上层只检查用户是否存在，不检查 affected rows。
     */
    @Update("""
    UPDATE user_information SET signature = #{signature} WHERE user_id = #{userId}
    """)
    int editSignature(@Param("signature") String signature, @Param("userId") String userId);

    /**
     * @since 2026/11/06/16:10
     * @author Conan Doyle
     * @功能: 添加视频会员功能，我加入到youtuber的VIP，可以看youtuber的特定视频（VIP视频）
     * **/
    @Insert("INSERT INTO youtuber_vip(fan_id, youtuber_id) VALUES(#{myUserId}, #{youtuberId})")
    int joinYoutuberSpecialVideoVIP(@Param("myUserId")   String myUserId,
                                    @Param("youtuberId") String youtuberId);

    // 我是不是这位UP主的会员（>0 表示是）
    @Select("""
    SELECT COUNT(*) FROM youtuber_vip WHERE fan_id=#{myUserId} AND youtuber_id=#{youtuberId}
    """)
    int isYoutuberVip(@Param("myUserId")   String myUserId,
                      @Param("youtuberId") String youtuberId);

    // 退出某位UP主的会员
    @Delete("""
    DELETE FROM youtuber_vip WHERE fan_id=#{myUserId} AND youtuber_id=#{youtuberId}
    """)
    int quitYoutuberVip(@Param("myUserId")   String myUserId,
                        @Param("youtuberId") String youtuberId);

    // 某位UP主的所有会员列表，暂时先不设置隐私模式，默认公开。任何人都可查看
    @Select("""
    SELECT u.user_id, u.nickname, u.avatar, yv.create_time AS join_time
    FROM youtuber_vip yv
    JOIN user_information u ON u.user_id = yv.fan_id
    WHERE yv.youtuber_id = #{youtuberId}
    ORDER BY yv.create_time DESC
    """)
    List<Map<String,Object>> selectYoutuberVipList(@Param("youtuberId") String youtuberId);
    /**
     * @since 2026/11/07/10:26
     * @author Conan Doyle
     * @功能: 添加用户头像。如果用户不添加头像，默认用首字母或汉字第一个字
     * **/
    @Update("""
    UPDATE user_information
    SET avatar=#{avatar}
    WHERE user_id=#{userId}
    """)
    int addAvatar(@Param("userId") String userId,@Param("avatar") String avatar);
    //注：此接口是查看所有人的头像，无论有没有进入youtuber的主页
    @Select("SELECT avatar FROM user_information WHERE user_id = #{userId}")
    List<Map<String,Object>> selectAvatar(@Param("userId") String userId);

    /**
     *
     * @since 2026/11/17/21:20
     * @author Conan Doyle
     * @功能: 用户一个手机号可以添加多个账号，最多添加5个小号，总体账号最多6个（大号一个，小号最多5个）
     * @说明: 本次添加接口：添加小号1，小号2，...，小号5的添加接口，删除小号的接口。
     * **/

    //同一手机号下当前已有几个账号
    @Select("""
    SELECT COUNT(*) FROM user_information WHERE phone = #{phone}
    """)
    int countAccountsByPhone(@Param("phone") String phone);

    // 同一手机号下最早创建的那个 user_id（即大号）
    @Select("""
    SELECT user_id FROM user_information
    WHERE phone = #{phone}
    ORDER BY create_time ASC, user_id ASC
    LIMIT 1
    """)
    List<Map<String,Object>> selectMainUserIdByPhone(@Param("phone") String phone);

    // 判断某 user_id 是不是该手机号下的小号（不是大号即小号）
    @Select("""
    SELECT COUNT(*) FROM user_information
    WHERE user_id = #{userId} AND phone = #{phone}
      AND user_id <> (
          SELECT m.user_id FROM (
              SELECT user_id FROM user_information
              WHERE phone = #{phone}
              ORDER BY create_time ASC, user_id ASC
              LIMIT 1
          ) m
      )
    """)
    int isSubAccount(@Param("userId") String userId, @Param("phone") String phone);

    /**
     * 添加小号：一个手机号最多 6 个账号（1 大号 + 5 小号）
     * 调用前应先校验手机号、昵称违禁词、userId 不重复等
     * @return 1 成功；0 表示已达上限（未插入）
     */
    @Insert("""
    INSERT INTO user_information(user_id, username, password, nickname, email, phone)
    SELECT #{userId}, #{username}, #{password}, #{nickname}, #{email}, #{phone}
    FROM DUAL
    WHERE (SELECT COUNT(*) FROM user_information WHERE phone = #{phone}) < 6
    """)
    int addTheOtherAccounts(@Param("userId")   String userId,
                            @Param("username") String username,
                            @Param("password") String password,
                            @Param("nickname") String nickname,
                            @Param("email")    String email,
                            @Param("phone")    String phone);

    /**
     * 用户名查重：表上 username 是全局唯一键（跨手机号也唯一），
     * 且列的排序规则是 utf8mb4_0900_ai_ci（大小写不敏感），
     * 所以这里用 `=` 比较与唯一键的判定口径一致。
     */
    @Select("""
    SELECT COUNT(*) FROM user_information WHERE username = #{username}
    """)
    int countByUsername(@Param("username") String username);

    /**
     * 删除小号：只能删小号，不能删大号；且必须同手机号，防止越权删别人账号
     * @return 1 成功；0 表示不存在 / 是大号 / 手机号不匹配
     *
     * 注意：旧写法用 JOIN 找大号，JOIN 条件写了 main.user_id = u.user_id，
     * 又要求 u.user_id <> main.user_id，两个条件互相矛盾 —— 结果永远删 0 行。
     * 这里改成「不等于（子查询取出的大号 id）」，大号 id 那层再套一个派生表，
     * 绕开 MySQL「不能在 DELETE 的子查询里直接读同一张表」的限制。
     */
    @Delete("""
    DELETE FROM user_information
    WHERE user_id = #{userId}
      AND phone = #{phone}
      AND user_id <> (
          SELECT main_id FROM (
              SELECT user_id AS main_id FROM user_information
              WHERE phone = #{phone}
              ORDER BY create_time ASC, user_id ASC
              LIMIT 1
          ) m
      )
    """)
    int deleteSubAccount(@Param("userId") String userId, @Param("phone") String phone);

    /**
     * 查询某个账号所在手机号下的全部账号（大号在最前），供前端「账号与小号」页展示。
     * 排序规则与「大号 = 最早创建」保持一致：<code>create_time ASC, user_id ASC。</code>
     * 故意不查 password —— 密码不往前端带。
     */
    @Select("""
    SELECT user_id AS userId,
           username,
           nickname,
           avatar,
           phone,
           DATE_FORMAT(create_time, '%Y-%m-%d %H:%i') AS createTime
    FROM user_information
    WHERE phone = (SELECT u.phone FROM (SELECT phone FROM user_information WHERE user_id = #{userId}) u)
    ORDER BY create_time ASC, user_id ASC
    """)
    List<Map<String,Object>> selectAccountsByUserId(@Param("userId") String userId);
}

