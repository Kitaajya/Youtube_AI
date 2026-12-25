-- =====================================================================
-- 17_game_audit_record.sql
-- 游戏内容审核留痕表：记录每次 DeepSeek 对游戏源码的审核结论
--
-- 流程：用户举报 -> report_game -> GameAuditService 读取该游戏 HTML 源码
--       分段送 DeepSeek 审核 -> 违规则 game_center.is_public=0
--       无论结论如何，都往本表写一条记录，便于追溯与避免重复审核。
-- =====================================================================

CREATE TABLE IF NOT EXISTS game_audit_record (
    audit_id    BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '审核记录ID',
    game_id     BIGINT NOT NULL COMMENT '被审核的游戏ID',
    violation   TINYINT NOT NULL DEFAULT 0 COMMENT '0=合规 1=违规',
    reason      VARCHAR(500) DEFAULT '' COMMENT '审核理由',
    chunk_count INT DEFAULT 0 COMMENT '审核的源码分段数',
    audit_time  DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '审核时间',
    INDEX idx_game_id (game_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='游戏内容审核留痕表';

-- 验证
-- SHOW CREATE TABLE game_audit_record\G
