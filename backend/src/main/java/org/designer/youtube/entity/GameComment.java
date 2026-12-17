package org.designer.youtube.entity;

import lombok.Data;

import java.time.LocalDateTime;

/**
 * 游戏中心评论实体（对应 game_comment 表）
 * parent_id 为 NULL 表示一级评论，有值表示回复某条评论（楼中楼）
 */
@Data
public class GameComment {
    private String commentId;    // 13 位随机字符串，由 RandomlyCreateID 生成
    private Long gameId;         // 属于哪个游戏
    private String userId;       // 谁评的
    private String parentId;     // 父评论ID，NULL=一级评论
    private String contents;     // 评论内容
    private LocalDateTime createTime;
}
