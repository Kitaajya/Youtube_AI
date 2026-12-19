-- =====================================================================
-- 15_boost.sql
-- 油币（boost）投币功能：
--   1. user_information.boost —— 个人油币钱包，每人默认 100
--   2. video.boost            —— 该视频收到的油币数（由默认 100 改为默认 0）
--   3. boost_record           —— 投币流水，用于限制「每个视频每人最多累计投 3 币」
--
-- 可重复执行：
--   - 列是否存在通过 information_schema 判断，不存在才 ALTER；
--   - video.boost 的初始值归零只在列默认值仍为旧值 100 时执行，
--     重复执行不会把已经收到的真实投币清零。
-- =====================================================================
USE youtube;

-- 1. 用户钱包字段（默认 100 枚）
SET @has_user_boost := (SELECT COUNT(*)
                        FROM information_schema.COLUMNS
                        WHERE TABLE_SCHEMA = DATABASE()
                          AND TABLE_NAME = 'user_information'
                          AND COLUMN_NAME = 'boost');
SET @ddl := IF(@has_user_boost = 0,
               'ALTER TABLE user_information ADD COLUMN boost INT NOT NULL DEFAULT 100 COMMENT ''油币余额：每人默认100枚'' AFTER is_game_creator',
               'SET @user_boost_exists = 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. 视频获币字段：默认值从 100 改成 0（旧数据只在第一次执行时归零）
SET @video_boost_default := (SELECT COLUMN_DEFAULT
                             FROM information_schema.COLUMNS
                             WHERE TABLE_SCHEMA = DATABASE()
                               AND TABLE_NAME = 'video'
                               AND COLUMN_NAME = 'boost');
SET @ddl := IF(@video_boost_default = '100',
               'ALTER TABLE video MODIFY COLUMN boost INT NOT NULL DEFAULT 0 COMMENT ''该视频收到的油币数''',
               'SET @video_boost_default_ok = 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @ddl := IF(@video_boost_default = '100',
               'UPDATE video SET boost = 0',
               'SET @video_boost_reset_skipped = 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 3. 投币流水表
CREATE TABLE IF NOT EXISTS boost_record
(
    id          BIGINT      NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    user_id     VARCHAR(13) NOT NULL COMMENT '投币者',
    video_id    BIGINT      NOT NULL COMMENT '被投币的视频',
    quantity    INT         NOT NULL COMMENT '本次投币数 1-3',
    create_time DATETIME    DEFAULT CURRENT_TIMESTAMP COMMENT '投币时间',
    PRIMARY KEY (id),
    KEY idx_boost_user_video (user_id, video_id),
    CONSTRAINT fk_boost_user FOREIGN KEY (user_id) REFERENCES user_information (user_id) ON DELETE CASCADE,
    CONSTRAINT fk_boost_video FOREIGN KEY (video_id) REFERENCES video (id) ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4 COMMENT = '油币投币流水';

-- 验证：
--   SHOW COLUMNS FROM user_information LIKE 'boost';
--   SHOW COLUMNS FROM video LIKE 'boost';
--   SHOW TABLES LIKE 'boost_record';
