package org.designer.youtube.controller;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.service.GameCommentService;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/game/comment")
@RequiredArgsConstructor
public class GameCommentController {
    private final GameCommentService gameCommentService;
    private final ChatClient client;

    // 查某游戏的评论（viewerId = 当前查看者，用于算 my_liked；不传则全 0）
    @GetMapping("/select")
    public Result<List<Map<String, Object>>> select(@RequestParam Long gameId,
                                                    @RequestParam(required = false, defaultValue = "") String viewerId) {
        return gameCommentService.selectByGame(gameId, viewerId);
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
                                 @RequestParam String contents,
                                 HttpServletRequest request) {
        return gameCommentService.insert(commentId, gameId, userId, parentId, contents, request);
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

    // ---------- 点赞（复刻视频评论区） ----------
    // 切换点赞：返回 {liked, count}
    @PostMapping("/like")
    public Result<Map<String, Object>> toggleLike(@RequestParam String me,
                                                  @RequestParam String commentId) {
        return gameCommentService.toggleCommentLike(me, commentId);
    }

    // ---------- 举报（复刻视频评论区） ----------
    @PostMapping("/report")
    public Result<Map<String, Object>> report(@RequestParam String commentId,
                                              @RequestParam String userId,
                                              @RequestParam String reason,
                                              @RequestParam(required = false) String detail) {
        return gameCommentService.report(commentId, userId, reason, detail);
    }

    // 我举报过的评论ID（gameId 不传=全部）
    @GetMapping("/my/reports")
    public Result<List<String>> myReports(@RequestParam String userId,
                                          @RequestParam(required = false, defaultValue = "0") long gameId) {
        return gameCommentService.selectMyReports(userId, gameId);
    }

    // DeepSeek 审核被举报的游戏评论（违规删除、其余驳回）
    @PostMapping("/check/reported")
    public Result<String> checkReported() {
        return gameCommentService.checkReportedComments(this.client);
    }
}
