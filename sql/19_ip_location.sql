-- =====================================================================
-- 19_ip_location.sql
-- IP 属地功能（仿 B 站）：发布内容/账号登录时解析一次并固化到记录中
--   展示时直接读 ip_location 字段，不做实时查询。
--   取值：境内省份（如 广东、北京、内蒙古、中国香港），境外国家，或「未知」。
-- =====================================================================
USE youtube;

ALTER TABLE user_information
    ADD COLUMN ip_location VARCHAR(32) DEFAULT NULL COMMENT '账号 IP 属地（注册/登录时刷新）';

ALTER TABLE video
    ADD COLUMN ip_location VARCHAR(32) DEFAULT NULL COMMENT '投稿时的 IP 属地';

ALTER TABLE video_comment
    ADD COLUMN ip_location VARCHAR(32) DEFAULT NULL COMMENT '发表评论时的 IP 属地';

ALTER TABLE dynamic
    ADD COLUMN ip_location VARCHAR(32) DEFAULT NULL COMMENT '发布动态时的 IP 属地';

ALTER TABLE game_comment
    ADD COLUMN ip_location VARCHAR(32) DEFAULT NULL COMMENT '发表游戏评论时的 IP 属地';

-- 历史数据回填：功能上线前的内容没有记录 IP，统一标为「未知」（与实时查询失败时的取值一致），
-- 这样老评论/老动态/老账号也会显示「IP属地：未知」；新发布内容会写入真实省份。
UPDATE user_information SET ip_location = '未知' WHERE ip_location IS NULL OR ip_location = '';
UPDATE video             SET ip_location = '未知' WHERE ip_location IS NULL OR ip_location = '';
UPDATE video_comment     SET ip_location = '未知' WHERE ip_location IS NULL OR ip_location = '';
UPDATE dynamic           SET ip_location = '未知' WHERE ip_location IS NULL OR ip_location = '';
UPDATE game_comment      SET ip_location = '未知' WHERE ip_location IS NULL OR ip_location = '';

-- 验证
SELECT table_name, column_name, column_type
FROM information_schema.COLUMNS
WHERE table_schema = 'youtube' AND column_name = 'ip_location'
ORDER BY table_name;
