-- ============================================================
-- 视频评论区发送图片（支持一条评论配 0~9 张图）
-- 方案：图片文件落盘到 video.storage.dir，URL 走已映射的 /videos/**
--      多张图片 URL 用英文逗号分隔，存进 pictures 字段
--      comment_type 扩展为 text / image / text_image / emoji / text_emoji
-- ============================================================
ALTER TABLE video_comment
    ADD COLUMN pictures TEXT NULL COMMENT '评论配图URL，多张用英文逗号分隔，走 /videos/**' AFTER ip_location;

-- 验证
SHOW COLUMNS FROM video_comment LIKE 'pictures';
