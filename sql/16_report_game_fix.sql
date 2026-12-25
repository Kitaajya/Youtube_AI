-- =====================================================================
-- 16_report_game_fix.sql
-- 修正举报游戏表 report_game：删除冗余字段 will_game_file_path
--
-- 问题说明：
--   举报时 userReportGame 只 INSERT game_id，will_game_file_path 永远为 NULL；
--   DeepSeek 审核时按 game_id 去 game_center.game_file_path 查游戏包路径即可，
--   举报表无需再冗余存一份路径。该字段属于设计冗余，予以删除。
--
-- 另外修正 game_id 主键定义：
--   原建表把 game_id 写成 auto_increment，但它是引用 game_center.game_id 的外键语义，
--   自增会导致举报记录与真实游戏对不上；应去掉 auto_increment。
--
-- 执行环境：MySQL 8.0，库 youtube
-- 注意：MySQL 8.0 的 DROP COLUMN 不支持 IF EXISTS，重复执行会报
--       "Can't DROP ...; check that column/key exists"，已删则跳过本句即可。
-- =====================================================================

-- 1) 删除冗余路径字段（若已删可跳过此句）
ALTER TABLE report_game DROP COLUMN will_game_file_path;

-- 2) 去掉 game_id 的自增属性（若主键本就不是自增可跳过此句）
--    MySQL 需先 drop primary key 再重新 add，且该列必须已是 NOT NULL
ALTER TABLE report_game MODIFY game_id BIGINT NOT NULL;
ALTER TABLE report_game DROP PRIMARY KEY;
ALTER TABLE report_game ADD PRIMARY KEY (game_id);

-- ---------------------------------------------------------------------
-- 干净重建用的最终表结构（如需从零建表，直接用下面这条替代上面所有 ALTER）：
-- ---------------------------------------------------------------------
-- CREATE TABLE IF NOT EXISTS report_game (
--     game_id     BIGINT NOT NULL COMMENT '游戏ID（对应 game_center.game_id）',
--     create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
--     PRIMARY KEY (game_id)
-- ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='游戏举报表';

-- 验证
-- SHOW COLUMNS FROM report_game;
