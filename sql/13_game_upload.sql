-- =====================================================================
-- 13_game_upload.sql
-- 游戏中心：给 game_center 补充「游戏包 + 版本」字段，支持上传下载游戏
-- 已在真库 youtube 执行过（MySQL 8.0 的 ADD COLUMN 不支持 IF NOT EXISTS，
-- 重复执行会报 Duplicate column，请按需跳过已有列）。
--
-- 字段说明：
--   game_file_path  游戏包文件名（只存文件名，真实文件在 application.properties
--                   的 game.storage.dir 目录下，例如 D:/videos/Video_Bilibili_Practice/games）
--   file_size       游戏包大小（字节），前端格式化成 MB/KB 显示
--   version         当前版本号，默认 1.0.0
--
-- 封面图 cover_path、宣传视频 video_path 存的是 video.storage.dir 下的文件名
-- （带 gcover_ / gvideo_ 前缀），对外通过 /videos/** 访问；
-- 游戏包放单独目录，不直接静态暴露，只能走 /api/function/download/game 下载。
--
-- application.properties 需新增：
--   game.storage.dir=D:/videos/Video_Bilibili_Practice/games
-- =====================================================================

ALTER TABLE game_center
    ADD COLUMN game_file_path VARCHAR(500) NULL COMMENT '游戏包存储文件名（位于 game.storage.dir）' AFTER video_path,
    ADD COLUMN file_size      BIGINT       NULL COMMENT '游戏包大小（字节）' AFTER game_file_path,
    ADD COLUMN version        VARCHAR(30)  NULL DEFAULT '1.0.0' COMMENT '游戏版本号' AFTER file_size;

-- 验证
-- SHOW COLUMNS FROM game_center;
