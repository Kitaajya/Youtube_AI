-- =====================================================================
-- 游戏中心评论表（楼中楼结构与 video_comment / content_comments 完全一致）
--   一条评论 comment_id 用 RandomlyCreateID 生成的 13 位随机字符串
--   game_id / user_id 为外键，删游戏或删用户时评论跟着级联删除
--   parent_id 为 NULL 表示一级评论，有值表示回复某条评论（自引用级联删除）
-- 字符集/排序规则必须与 game_center、user_information 逐字一致，否则外键报 3780
-- =====================================================================
USE youtube;

CREATE TABLE IF NOT EXISTS game_comment (
    comment_id  VARCHAR(13)  NOT NULL COMMENT '评论ID，13位随机字符串',
    game_id     BIGINT       NOT NULL COMMENT '属于哪个游戏',
    user_id     VARCHAR(13)  NOT NULL COMMENT '谁评的',
    parent_id   VARCHAR(13)  NULL COMMENT 'NULL=一级评论，有值=回复某条评论（楼中楼）',
    contents    TEXT         NOT NULL COMMENT '评论内容',
    create_time DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
    PRIMARY KEY (comment_id),
    KEY idx_gcomment_game (game_id),
    KEY idx_gcomment_parent (parent_id),
    CONSTRAINT fk_gcomment_game FOREIGN KEY (game_id)
        REFERENCES game_center(game_id) ON DELETE CASCADE,
    CONSTRAINT fk_gcomment_user FOREIGN KEY (user_id)
        REFERENCES user_information(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_gcomment_parent FOREIGN KEY (parent_id)
        REFERENCES game_comment(comment_id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- 验证：SHOW CREATE TABLE game_comment\G
