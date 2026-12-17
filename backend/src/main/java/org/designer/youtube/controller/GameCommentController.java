package org.designer.youtube.controller;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.service.GameCommentService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/game/comment")
@RequiredArgsConstructor
public class GameCommentController {
    private final GameCommentService gameCommentService;

    // 查某游戏的评论
    @GetMapping("/select")
    public Result<List<Map<String, Object>>> select(@RequestParam Long gameId) {
        return gameCommentService.selectByGame(gameId);
    }

    @GetMapping("/count")
    public Result<Integer> count(@RequestParam Long gameId) {
        return gameCommentService.countByGame(gameId);
    }

    // 写评论：commentId 由前端 YT.randId() 生成；parentId 不传 = 一级评论，传了 = 回复某条评论
    @PostMapping("/insert")
    public Result<String> insert(@RequestParam String commentId,
                                 @RequestParam Long gameId,
                                 @RequestParam String userId,
                                 @RequestParam(required = false) String parentId,
                                 @RequestParam String contents) {
        return gameCommentService.insert(commentId, gameId, userId, parentId, contents);
    }

    @PostMapping("/update")
    public Result<Void> update(@RequestParam String commentId,
                               @RequestParam String userId,
                               @RequestParam String contents) {
        return gameCommentService.update(commentId, userId, contents);
    }

    @PostMapping("/delete")
    public Result<Void> delete(@RequestParam String commentId,
                               @RequestParam String userId) {
        return gameCommentService.delete(commentId, userId);
    }
}
