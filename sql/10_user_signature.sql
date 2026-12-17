-- 10_user_signature.sql
-- 播放页右侧 UP 主卡片需要展示一句简介（对应 B 站作者卡的第二行文字）。
-- 原 user_information 只有 nickname/avatar，没有个人简介字段，这里补一列。
-- 一次性执行（MySQL 8 的 ADD COLUMN 不支持 IF NOT EXISTS，重复执行会报 1060，忽略即可）。

ALTER TABLE user_information
    ADD COLUMN signature VARCHAR(150) DEFAULT NULL COMMENT '个人简介，显示在频道页与播放页作者卡' AFTER avatar;
