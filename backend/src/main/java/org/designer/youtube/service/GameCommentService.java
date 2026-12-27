package org.designer.youtube.service;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.designer.youtube.RandomlyCreateID;
import org.designer.youtube.common.Result;
import org.designer.youtube.mapper.GameCommentMapper;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class GameCommentService {
    private final GameCommentMapper gameCommentMapper;
    private final IpLocationService ipLocationService;

    // 查某游戏的评论（带当前查看者是否点赞 my_liked / 点赞数 like_count）
    public Result<List<Map<String, Object>>> selectByGame(Long gameId, String viewerId) {
        String v = (viewerId == null) ? "" : viewerId;
        return Result.success(gameCommentMapper.selectByGame(gameId, v));
    }

    public Result<Integer> countByGame(Long gameId) {
        return Result.success(gameCommentMapper.countByGame(gameId));
    }

    // 写评论：commentId 由前端 YT.randId() 生成 13 位随机串（与项目视频评论一致），
    // 后端不负责生成 ID；gameId 是 game_center 自增的 BIGINT，两者互不干扰。
    // 一级评论 parentId 传 null。
    public Result<String> insert(String commentId, Long gameId, String userId, String parentId, String contents,
                                 HttpServletRequest request) {
        if (userId == null || userId.isBlank()) return Result.fail("请先登录");
        if (commentId == null || commentId.isBlank()) return Result.fail("缺少评论ID");
        if (contents == null || contents.isBlank()) return Result.fail("评论内容不能为空");
        if (contents.length() > 2000) return Result.fail("评论最多 2000 字");
        if (gameCommentMapper.countById(commentId) > 0) return Result.fail("评论ID重复");
        gameCommentMapper.insert(commentId, gameId, userId, parentId, contents,
                ipLocationService.resolveFromRequest(request));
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

    // ---------- 点赞（复刻视频评论区） ----------
    @Transactional
    public Result<Map<String, Object>> toggleCommentLike(String me, String commentId) {
        if (me == null || me.isBlank()) return Result.fail("请先登录");
        if (commentId == null || commentId.isBlank()) return Result.fail("评论ID不能为空");
        boolean wasLiked = gameCommentMapper.likedByMe(me, commentId) > 0;
        if (wasLiked) {
            gameCommentMapper.removeCommentLike(me, commentId);
        } else {
            try {
                gameCommentMapper.addCommentLike(me, commentId);
            } catch (Exception e) {
                log.error("游戏评论点赞失败 commentId={}", commentId, e);
                return Result.fail("点赞写入失败：" + e.getMessage());
            }
        }
        return Result.success("操作成功", Map.of(
                "liked", gameCommentMapper.likedByMe(me, commentId) > 0,
                "count", gameCommentMapper.countCommentLikes(commentId)));
    }

    // ---------- 举报（复刻视频评论区） ----------
    public Result<Map<String, Object>> report(String commentId, String userId, String reason, String detail) {
        if (commentId == null || commentId.isBlank()) return Result.fail("评论ID不能为空");
        if (userId == null || userId.isBlank())       return Result.fail("请先登录");
        if (reason == null || reason.isBlank())       return Result.fail("举报原因不能为空");
        if (detail != null && detail.length() > 500)  return Result.fail("补充说明不能超过500字");

        String reportId = new RandomlyCreateID().createId(); // 13 位随机串
        try {
            int k = gameCommentMapper.report(
                    reportId, commentId, userId, reason, detail,
                    0, null, LocalDateTime.now());
            return k != 0 ? Result.success("举报成功！", Map.of()) : Result.fail("举报失败！");
        } catch (DuplicateKeyException e) {
            return Result.fail("不能重复举报！");
        } catch (Exception e) {
            return Result.fail("评论不存在或已被删除");
        }
    }

    // 我举报过的评论ID（前端渲染"已举报"态，刷新后仍保持）
    public Result<List<String>> selectMyReports(String userId, long gameId) {
        if (userId == null || userId.isBlank()) return Result.success(List.of());
        return Result.success(gameCommentMapper.selectMyReportedCommentIds(userId, gameId));
    }

    // ---------- DeepSeek 审核被举报的游戏评论 ----------
    // 拉 status=0 的举报 → 组装 JSON → DeepSeek 判定 → 违规删评论、其余驳回。
    // client 为 null 时优雅降级（只入库不审核），不阻塞举报主流程。
    @Transactional
    public Result<String> checkReportedComments(ChatClient client) {
        if (client == null) return Result.fail("AI 审核服务未就绪");

        List<String> pendingIds = gameCommentMapper.getPendingReportCommentIds();
        if (pendingIds == null || pendingIds.isEmpty()) return Result.success("当前没有待处理的举报");

        List<Map<String, Object>> toAudit = new ArrayList<>();
        for (String cid : pendingIds) {
            Map<String, Object> row = gameCommentMapper.getCommentForAudit(cid);
            if (row != null) toAudit.add(row);
        }
        if (toAudit.isEmpty()) return Result.success("待处理举报对应的评论均已不存在");

        StringBuilder sb = new StringBuilder("[\n");
        for (int i = 0; i < toAudit.size(); i++) {
            Map<String, Object> c = toAudit.get(i);
            String id = String.valueOf(c.get("commentId"));
            String content = String.valueOf(c.get("contents"));
            String reason = String.valueOf(c.get("reason"));
            content = content.replace("\\", "\\\\").replace("\"", "\\\"")
                    .replace("\n", "\\n").replace("\r", "");
            if (content.length() > 300) content = content.substring(0, 300) + "...";
            sb.append("  {\"comment_id\":\"").append(id)
                    .append("\",\"contents\":\"").append(content)
                    .append("\",\"report_reason\":\"").append(reason).append("\"}");
            if (i < toAudit.size() - 1) sb.append(",");
            sb.append("\n");
        }
        sb.append("]");

        String systemPrompt = """
        你是严格的内容审核员。
        输入是用户举报的游戏评论 JSON 数组，每条含 comment_id、contents、report_reason。
        report_reason 是举报人给出的理由（porn/abuse/ad/spam/illegal/other），仅供参考，
        最终以评论正文是否真的违规为准（色情、辱骂、暴恐、政治敏感、广告引流）。
        你必须只返回一个 JSON 数组，元素为判定违规的 comment_id 字符串，形如 ["id1","id2"]；
        如果没有任何违规，返回 []。不要输出任何解释或 markdown 代码块。
        """;
        String aiResponse;
        try {
            aiResponse = client.prompt().system(systemPrompt).user("请审核以下被举报的游戏评论：\n" + sb)
                    .call().content();
        } catch (Exception e) {
            log.error("游戏评论举报审核 AI 调用失败", e);
            return Result.fail("AI 审核服务调用失败：" + e.getMessage());
        }

        // 解析 + 取交集防幻觉
        Set<String> pendingSet = new HashSet<>(pendingIds);
        List<String> finalIds = new ArrayList<>();
        for (String id : parseViolationIds(aiResponse))
            if (pendingSet.contains(id) && !finalIds.contains(id)) finalIds.add(id);

        int deleted = 0, rejected = 0;
        for (Map<String, Object> c : toAudit) {
            String cid = String.valueOf(c.get("commentId"));
            if (finalIds.contains(cid)) {
                try { deleted += gameCommentMapper.deleteCommentById(cid); }
                catch (Exception e) { log.error("删除违规游戏评论失败 commentId={}", cid, e); }
            } else {
                rejected += gameCommentMapper.rejectReports(cid);
            }
        }
        log.info("游戏评论举报审核完成：待审 {} 条，违规 {} 条，删除 {} 行，驳回 {} 条",
                toAudit.size(), finalIds.size(), deleted, rejected);
        return Result.success("审核完毕：待审 " + toAudit.size() + " 条，违规 "
                + finalIds.size() + " 条已删除，其余 " + rejected + " 条举报已驳回");
    }

    // 解析 AI 返回的 comment_id 数组，容错 markdown 代码块和前后解释文字
    private List<String> parseViolationIds(String aiResponse) {
        if (aiResponse == null || aiResponse.isBlank()) return List.of();
        String s = aiResponse.trim();
        if (s.startsWith("```")) {
            int firstNl = s.indexOf('\n');
            int lastFence = s.lastIndexOf("```");
            if (firstNl > 0 && lastFence > firstNl) s = s.substring(firstNl + 1, lastFence).trim();
        }
        int lb = s.indexOf('['), rb = s.lastIndexOf(']');
        if (lb < 0 || rb <= lb) { log.warn("AI 返回格式无法解析：{}", aiResponse); return List.of(); }
        String arr = s.substring(lb + 1, rb).trim();
        if (arr.isEmpty()) return List.of();
        List<String> ids = new ArrayList<>();
        for (String part : arr.split(",")) {
            String id = part.trim().replaceAll("^\"|\"$", "");
            if (!id.isEmpty()) ids.add(id);
        }
        return ids;
    }
}
