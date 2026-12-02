-- 主页 DeepSeek 敏感词过滤
-- 每行一个敏感词；主页提问命中任意一词时，AI 直接回复「我无法回答此内容！」
-- 只对主页 DeepSeek 生效，不影响群聊与视频评论区的 DeepSeek
CREATE TABLE IF NOT EXISTS prohibit_words (
  id BIGINT NOT NULL AUTO_INCREMENT,
  message VARCHAR(50) DEFAULT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 敏感词由使用者自行维护，例如：
-- INSERT INTO prohibit_words(message) VALUES ('示例敏感词');
