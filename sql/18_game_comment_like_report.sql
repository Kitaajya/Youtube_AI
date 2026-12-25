-- =====================================================================
-- 18_game_comment_like_report.sql
-- 游戏中心评论区：点赞 + 举报 两张表
--   完全复刻视频评论区（video 用 comment_like / video_comment_report），
--   但外键指向 game_comment 而不是 video_comment，两者互不干扰。
--   字符集/排序规则必须与 game_comment、user_information 逐字一致，否则外键报 3780。
--   ON DELETE CASCADE：删评论/用户时点赞与举报记录自动清除。
-- =====================================================================
USE youtube;

-- ---------- 1. 游戏评论点赞表（一人一评论只能赞一次） ----------
CREATE TABLE IF NOT EXISTS game_comment_like (
    user_id     VARCHAR(13) NOT NULL COMMENT '点赞人',
    comment_id  VARCHAR(13) NOT NULL COMMENT '被点赞的游戏评论ID',
    create_time DATETIME    DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, comment_id),
    KEY fk_gcl_comment (comment_id),
    CONSTRAINT fk_gcl_comment FOREIGN KEY (comment_id)
        REFERENCES game_comment(comment_id) ON DELETE CASCADE,
    CONSTRAINT fk_gcl_user FOREIGN KEY (user_id)
        REFERENCES user_information(user_id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- ---------- 2. 游戏评论举报表（一人一评论只能举报一次） ----------
-- status: 0=待审核 1=已处理(违规删除) 2=已驳回
CREATE TABLE IF NOT EXISTS game_comment_report (
    report_id   VARCHAR(13) NOT NULL COMMENT '举报ID，13位随机串',
    comment_id  VARCHAR(13) NOT NULL COMMENT '被举报的游戏评论ID',
    user_id     VARCHAR(13) NOT NULL COMMENT '举报人',
    reason      VARCHAR(20) NOT NULL COMMENT '举报原因 porn/abuse/ad/spam/illegal/other',
    detail      VARCHAR(500) DEFAULT NULL COMMENT '补充说明',
    status      TINYINT     NOT NULL DEFAULT 0 COMMENT '0=待审核 1=违规删除 2=已驳回',
    handle_time DATETIME    DEFAULT NULL COMMENT '处理时间',
    create_time DATETIME    DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (report_id),
    UNIQUE KEY uk_greport_once (comment_id, user_id),  -- 防重复举报
    KEY idx_greport_comment (comment_id, create_time),
    KEY idx_greport_status (status, create_time),
    CONSTRAINT fk_greport_comment FOREIGN KEY (comment_id)
        REFERENCES game_comment(comment_id) ON DELETE CASCADE,
    CONSTRAINT fk_greport_user FOREIGN KEY (user_id)
        REFERENCES user_information(user_id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- ---------- 验证 ----------
-- SHOW CREATE TABLE game_comment_like\G
-- SHOW CREATE TABLE game_comment_report\G
