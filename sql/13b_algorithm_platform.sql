-- =====================================================================
-- 13b_algorithm_platform.sql
-- 在线算法刷题平台：题库、考试记录、考试题目、判题提交记录 + 游戏创作者身份字段
--
-- 文件名排在 13 之后、14 之前：14_algorithm_bank.sql 的题库 INSERT 依赖这里的 algorithm 表，
-- 所以请按文件名顺序执行（13 -> 13b -> 14）。
--
-- 可重复执行：
--   - 四张表均用 CREATE TABLE IF NOT EXISTS，已存在则跳过；
--   - user_information.is_game_creator 先查 information_schema，不存在才 ALTER
--     （MySQL 8.0 的 ADD COLUMN 不支持 IF NOT EXISTS）。
--
-- 说明：
--   algorithm.question_answer 存 JSON：{"gen": 随机测试数据生成器(Python),
--   "sol": 参考解法(Python)}，判题时由 AlgorithmJudgeService 交给 harness.py 运行。
--   题库内容由 14_algorithm_bank.sql 导入（也可改 sql/algorithm_seed.py 后重新生成）。
-- =====================================================================
USE youtube;

CREATE TABLE IF NOT EXISTS algorithm
(
    id                BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    question_no       BIGINT       NOT NULL COMMENT '题号',
    title             VARCHAR(200) NOT NULL COMMENT '题目标题',
    question_text     TEXT         NOT NULL COMMENT '题目描述',
    question_answer   TEXT         NOT NULL COMMENT '本题答案（JSON：gen 随机生成器 / sol 参考解）',
    difficulty        TINYINT      DEFAULT 1 COMMENT '难度：1简单 2中等 3困难',
    created_at        DATETIME     DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    testcase_count    INT          NOT NULL DEFAULT 10 COMMENT '测试用例数量(10-1000)',
    time_limit        INT          NOT NULL DEFAULT 1000 COMMENT '时间限制ms',
    memory_limit      INT          NOT NULL DEFAULT 256 COMMENT '内存限制MB',
    support_languages VARCHAR(100) DEFAULT 'C,C++,Java,C#,Python',
    PRIMARY KEY (id),
    UNIQUE KEY question_no (question_no)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_0900_ai_ci COMMENT = 'Youtube_Algo算法题库';

CREATE TABLE IF NOT EXISTS exam_record
(
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    user_id    VARCHAR(13) NOT NULL,
    start_time DATETIME    NOT NULL,
    end_time   DATETIME    NULL,
    duration   INT         NULL COMMENT '考试时长(分钟)',
    score      INT         DEFAULT 0 COMMENT '总分0-11',
    is_passed  TINYINT     DEFAULT 0 COMMENT '是否≥4分',
    status     TINYINT     DEFAULT 0 COMMENT '0进行中 1已提交 2超时',
    PRIMARY KEY (id),
    KEY fk_exam_user (user_id),
    CONSTRAINT fk_exam_user FOREIGN KEY (user_id) REFERENCES user_information (user_id) ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_0900_ai_ci COMMENT = '考试记录';

CREATE TABLE IF NOT EXISTS exam_question
(
    id          BIGINT  NOT NULL AUTO_INCREMENT,
    exam_id     BIGINT  NOT NULL,
    question_id BIGINT  NOT NULL,
    difficulty  TINYINT NOT NULL,
    score       INT     NOT NULL COMMENT '2/3/4',
    user_score  INT     DEFAULT 0,
    PRIMARY KEY (id),
    KEY fk_eq_exam (exam_id),
    KEY fk_eq_question (question_id),
    CONSTRAINT fk_eq_exam FOREIGN KEY (exam_id) REFERENCES exam_record (id) ON DELETE CASCADE,
    CONSTRAINT fk_eq_question FOREIGN KEY (question_id) REFERENCES algorithm (id) ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_0900_ai_ci COMMENT = '考试题目';

CREATE TABLE IF NOT EXISTS submission
(
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    user_id     VARCHAR(13) NOT NULL,
    question_id BIGINT      NOT NULL,
    exam_id     BIGINT      NULL COMMENT '练习为NULL',
    mode        TINYINT     NOT NULL COMMENT '1练习 2考试',
    language    VARCHAR(20) NOT NULL COMMENT 'C/C++/Java/C#/Python',
    code        TEXT        NOT NULL,
    status      VARCHAR(30) NULL COMMENT 'AC/WA/TLE/CE/RE',
    score       INT         DEFAULT 0,
    submit_time DATETIME    DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY fk_sub_user (user_id),
    KEY fk_sub_question (question_id),
    KEY fk_sub_exam (exam_id),
    CONSTRAINT fk_sub_exam FOREIGN KEY (exam_id) REFERENCES exam_record (id) ON DELETE SET NULL,
    CONSTRAINT fk_sub_question FOREIGN KEY (question_id) REFERENCES algorithm (id) ON DELETE CASCADE,
    CONSTRAINT fk_sub_user FOREIGN KEY (user_id) REFERENCES user_information (user_id) ON DELETE CASCADE
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_0900_ai_ci COMMENT = '代码提交记录';

-- 游戏创作者身份：算法考试总分 ≥ 4 分自动置 1（可在游戏中心/功能空间发布游戏）
SET @has_is_game_creator := (SELECT COUNT(*)
                             FROM information_schema.COLUMNS
                             WHERE TABLE_SCHEMA = DATABASE()
                               AND TABLE_NAME = 'user_information'
                               AND COLUMN_NAME = 'is_game_creator');
SET @ddl := IF(@has_is_game_creator = 0,
               'ALTER TABLE user_information ADD COLUMN is_game_creator TINYINT NULL DEFAULT 0 COMMENT ''是否为游戏创作者：0否 1是''',
               'SET @is_game_creator_exists = 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 验证：四张表应存在，is_game_creator 列应存在
-- SHOW TABLES LIKE 'exam_%'; SHOW COLUMNS FROM user_information LIKE 'is_game_creator';
