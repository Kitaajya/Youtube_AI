-- =====================================================================
-- 游戏中心表
-- 说明：MySQL 没有 long 类型，Java 的 long 对应 MySQL 的 BIGINT；
--       AUTO_INCREMENT 只能用在整数列上，TEXT/BLOB 做主键必须给前缀长度且不能自增。
-- =====================================================================
USE youtube;

CREATE TABLE IF NOT EXISTS game_center
(
    game_id           BIGINT       NOT NULL AUTO_INCREMENT COMMENT '游戏ID，自增（Java 里用 Long 接收）',
    game_name         VARCHAR(50)  NOT NULL COMMENT '游戏名称',
    is_public         TINYINT      NOT NULL DEFAULT 0 COMMENT '是否上架：0=未上架，1=上架',
    game_introduction TEXT         NULL COMMENT '游戏介绍',
    cover_path        VARCHAR(500) NULL COMMENT '游戏封面图片路径（与 video_path 一致的存法）',
    video_path        VARCHAR(500) NULL COMMENT '游戏宣传视频路径',
    create_time       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '上架日期',
    score             INT          NULL COMMENT '评分，0~5 分',
    PRIMARY KEY (game_id),
    CONSTRAINT chk_game_score CHECK (score IS NULL OR score BETWEEN 0 AND 5)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 【表已存在时】CREATE IF NOT EXISTS 不会加新列，单独补这两列即可：
-- ALTER TABLE game_center
--   ADD COLUMN cover_path VARCHAR(500) NULL COMMENT '游戏封面图片路径' AFTER game_introduction,
--   ADD COLUMN video_path VARCHAR(500) NULL COMMENT '游戏宣传视频路径' AFTER cover_path;

-- 验证
-- SHOW CREATE TABLE game_center\G
