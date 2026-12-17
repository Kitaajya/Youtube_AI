package org.designer.youtube.service;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.mapper.GameCommentMapper;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class GameCommentService {
    private final GameCommentMapper gameCommentMapper;

    // 查某游戏的评论
    public Result<List<Map<String, Object>>> selectByGame(Long gameId) {
        return Result.success(gameCommentMapper.selectByGame(gameId));
    }

    public Result<Integer> countByGame(Long gameId) {
        return Result.success(gameCommentMapper.countByGame(gameId));
    }

    // 写评论：commentId 由前端 YT.randId() 生成 13 位随机串（与项目视频评论一致），
    // 后端不负责生成 ID；gameId 是 game_center 自增的 BIGINT，两者互不干扰。
    // 一级评论 parentId 传 null。
    public Result<String> insert(String commentId, Long gameId, String userId, String parentId, String contents) {
        if (userId == null || userId.isBlank()) return Result.fail("请先登录");
        if (commentId == null || commentId.isBlank()) return Result.fail("缺少评论ID");
        if (contents == null || contents.isBlank()) return Result.fail("评论内容不能为空");
        if (contents.length() > 2000) return Result.fail("评论最多 2000 字");
        if (gameCommentMapper.countById(commentId) > 0) return Result.fail("评论ID重复");
        gameCommentMapper.insert(commentId, gameId, userId, parentId, contents);
        return Result.success("评论成功", commentId);
    }

    // 改评论：先查存在再改，不用 UPDATE 影响行数判成败（同值更新返回 0）
    public Result<Void> update(String commentId, String userId, String contents) {
        if (contents == null || contents.isBlank()) return Result.fail("评论内容不能为空");
        if (gameCommentMapper.countById(commentId) == 0) return Result.fail("评论不存在");
        gameCommentMapper.update(commentId, userId, contents);
        return Result.success();
    }

    // 删评论
    public Result<Void> delete(String commentId, String userId) {
        if (gameCommentMapper.countById(commentId) == 0) return Result.fail("评论不存在");
        gameCommentMapper.delete(commentId, userId);
        return Result.success();
    }
}
