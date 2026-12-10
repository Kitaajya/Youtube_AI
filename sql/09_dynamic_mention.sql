-- ---------- 09. 动态 @ 他人 ----------
-- 为什么单独建表：
--   dynamic 表上的 at_by_me_user_id / target_user_id 两列只能存「一个」被艾特的人，
--   而需求允许一条动态 @ 多个人（人数 ≥ 0），第二个人就会把第一个人覆盖掉；
--   另外 at_by_me_user_id 和 dynamic.user_id 是同一个值（都是发布者），纯冗余。
--   所以改成关系表，一条动态 @ N 个人就是 N 行，删动态时级联清理。
--
-- 旧列不删（可能已有数据），但新逻辑不再读写它们：
--   ALTER TABLE dynamic DROP COLUMN at_by_me_user_id, DROP COLUMN target_user_id;  -- 确认无引用后再执行

CREATE TABLE IF NOT EXISTS dynamic_mention(
    myid         VARCHAR(13) NOT NULL,               -- 哪条动态
    from_user_id VARCHAR(13) NOT NULL,               -- 谁 @ 的（发布者）
    to_user_id   VARCHAR(13) NOT NULL,               -- 被 @ 的人
    create_time  DATETIME    DEFAULT CURRENT_TIMESTAMP,
    -- 同一条动态重复 @ 同一个人只留一行，配合 mapper 里的 INSERT IGNORE 做幂等
    PRIMARY KEY (myid, to_user_id),
    KEY idx_mention_to (to_user_id),                 -- 「谁 @ 了我」走这个索引
    KEY idx_mention_from (from_user_id),
    CONSTRAINT fk_mention_dynamic FOREIGN KEY (myid)
        REFERENCES dynamic(myid) ON DELETE CASCADE,  -- 删动态，艾特记录跟着没
    CONSTRAINT fk_mention_from FOREIGN KEY (from_user_id)
        REFERENCES user_information(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_mention_to FOREIGN KEY (to_user_id)
        REFERENCES user_information(user_id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
