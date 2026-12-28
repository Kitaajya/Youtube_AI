package org.designer.youtube.service;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.mapper.AlgorithmExam;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.ollama.OllamaChatModel;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Flux;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 在线算法刷题平台业务层：
 *  - 练习模式：题库列表 / 题目详情 / 随机自测 / 自定义输入运行 / 提交判题（无计时，不计分）；
 *  - 考试模式：随机组卷（2 简单×2 分 + 1 中等×3 分 + 1 困难×4 分 = 11 分）、60 分钟倒计时、
 *              单题首次 AC 记分、交卷 / 超时自动结算，总分 ≥ 4 分授予游戏创作者身份（is_game_creator=1）。
 */
@Service
@RequiredArgsConstructor
public class AlgorithmExamService {

    private final AlgorithmExam algorithmExam;
    private final AlgorithmJudgeService judge;

    private static final int EXAM_DURATION_MINUTES = 60;
    private static final int PASS_SCORE = 4;
    private static final int MAX_CODE_LENGTH = 65536;
    private static final Set<String> LANGUAGES = Set.of("C", "C++", "Java", "C#", "Python");

    // ===================== 题库 / 练习 =====================

    public Result<List<Map<String, Object>>> listProblems(Integer difficulty, String keyword, String userId) {
        int d = difficulty == null ? 0 : difficulty;
        if (d < 0 || d > 3) d = 0;
        String kw = keyword == null ? "" : keyword.trim();
        String uid = userId == null ? "" : userId.trim();
        return Result.success(algorithmExam.selectProblems(d, kw, uid));
    }

    public Result<Map<String, Object>> problemDetail(long id, String userId) {
        Map<String, Object> p = algorithmExam.selectProblemPublic(id, userId == null ? "" : userId.trim());
        if (p == null) return Result.fail("题目不存在");
        return Result.success(p);
    }

    public Result<Map<String, Object>> overview(String userId) {
        if (isBlank(userId)) return Result.fail("请先登录");
        String uid = userId.trim();
        if (algorithmExam.countUser(uid) == 0) return Result.fail("用户不存在，请重新登录");
        touchUser(uid);
        Map<String, Object> ov = algorithmExam.selectUserOverview(uid);
        if (ov == null) ov = new LinkedHashMap<>();
        Integer flag = algorithmExam.selectCreatorFlag(uid);
        ov.put("is_creator", flag != null && flag == 1);
        ov.put("pass_score", PASS_SCORE);
        ov.put("exam_duration", EXAM_DURATION_MINUTES);
        Map<String, Object> active = algorithmExam.selectActiveExam(uid);
        if (active != null) {
            ov.put("active_exam_id", active.get("id"));
            ov.put("active_exam_remain", active.get("remain_seconds"));
            ov.put("active_exam_score", active.get("score"));
        } else {
            ov.put("active_exam_id", null);
        }
        return Result.success(ov);
    }

    /**
     * 临时测试：
     *  - customInput 不为 null：按自定义输入运行一次，只回传程序输出（不做答案比对）；
     *  - customInput 为 null：随机抽最多 3 组测试用例快速判题，失败时回传第一组差异方便自查。
     */
    public Result<Map<String, Object>> runCode(String userId, long questionId, String language, String code, String customInput) {
        if (isBlank(userId)) return Result.fail("请先登录后再运行代码");
        String uid = userId.trim();
        if (algorithmExam.countUser(uid) == 0) return Result.fail("用户不存在，请先登录");
        if (isBlank(code)) return Result.fail("请先编写代码");
        if (code.length() > MAX_CODE_LENGTH) return Result.fail("代码过长（最多 64KB）");
        if (language == null || !LANGUAGES.contains(language)) return Result.fail("暂不支持的语言：" + language);
        Map<String, Object> problem = algorithmExam.selectProblemForJudge(questionId);
        if (problem == null) return Result.fail("题目不存在");
        int timeLimit = num(problem.get("time_limit"));
        int memoryLimit = num(problem.get("memory_limit"));

        Map<String, Object> out = new LinkedHashMap<>();
        if (customInput != null) {
            AlgorithmJudgeService.RunOnceResult r = judge.runOnce(language, code, customInput, timeLimit, memoryLimit);
            out.put("mode", "custom");
            out.put("status", r.status);
            out.put("stdout", r.stdout);
            out.put("stderr", r.stderr);
            out.put("time_ms", r.timeMs);
            if (r.compileMessage != null) out.put("compile_message", r.compileMessage);
            return Result.success(out);
        }

        int quickCount = Math.min(3, Math.max(1, num(problem.get("testcase_count"))));
        List<AlgorithmJudgeService.TestCase> cases;
        try {
            cases = judge.prepareCases((String) problem.get("question_answer"), quickCount);
        } catch (Exception e) {
            return Result.fail("测试用例生成失败：" + e.getMessage());
        }
        AlgorithmJudgeService.JudgeResult jr = judge.judge(language, code, cases, timeLimit, memoryLimit);
        out.put("mode", "quick");
        out.put("status", jr.verdict);
        out.put("passed", jr.passed);
        out.put("total", jr.total);
        out.put("time_ms", jr.timeMs);
        if ("CE".equals(jr.verdict)) out.put("compile_message", jr.compileMessage);
        if (jr.failIndex > 0) {
            Map<String, Object> fail = new LinkedHashMap<>();
            fail.put("index", jr.failIndex);
            fail.put("input", abbreviate(jr.failInput, 800));
            fail.put("expected", abbreviate(jr.failExpected, 800));
            fail.put("actual", abbreviate(jr.failActual, 800));
            if (jr.failStderr != null && !jr.failStderr.isBlank()) fail.put("stderr", abbreviate(jr.failStderr, 800));
            out.put("fail", fail);
        }
        return Result.success(out);
    }

    /** 提交判题：练习 mode=1；考试 mode=2（首次 AC 计入该题分值，绝不泄露隐藏用例） */
    public Result<Map<String, Object>> submit(String userId, long questionId, String language, String code, Long examId) {
        if (isBlank(userId)) return Result.fail("请先登录后再提交");
        String uid = userId.trim();
        if (algorithmExam.countUser(uid) == 0) return Result.fail("用户不存在，请先登录");
        if (isBlank(code)) return Result.fail("请先编写代码");
        if (code.length() > MAX_CODE_LENGTH) return Result.fail("代码过长（最多 64KB）");
        if (language == null || !LANGUAGES.contains(language)) return Result.fail("暂不支持的语言：" + language);
        Map<String, Object> problem = algorithmExam.selectProblemForJudge(questionId);
        if (problem == null) return Result.fail("题目不存在");

        boolean isExam = examId != null && examId > 0;
        Map<String, Object> examQuestion = null;
        if (isExam) {
            touchUser(uid);
            Map<String, Object> exam = algorithmExam.selectExamById(examId);
            if (exam == null || !uid.equals(String.valueOf(exam.get("user_id")))) return Result.fail("考试不存在");
            if (num(exam.get("status")) != 0) return Result.fail("考试已结束，无法继续提交");
            examQuestion = algorithmExam.selectExamQuestion(examId, questionId);
            if (examQuestion == null) return Result.fail("该题目不属于当前考试");
        }

        int count = Math.max(1, num(problem.get("testcase_count")));
        int timeLimit = num(problem.get("time_limit"));
        int memoryLimit = num(problem.get("memory_limit"));
        List<AlgorithmJudgeService.TestCase> cases;
        try {
            cases = judge.prepareCases((String) problem.get("question_answer"), count);
        } catch (Exception e) {
            return Result.fail("判题失败：" + e.getMessage());
        }
        AlgorithmJudgeService.JudgeResult jr = judge.judge(language, code, cases, timeLimit, memoryLimit);
        boolean ac = "AC".equals(jr.verdict);
        int subScore = (isExam && ac) ? num(examQuestion.get("score")) : 0;
        algorithmExam.insertSubmission(uid, questionId, isExam ? examId : null, isExam ? 2 : 1,
                language, code, jr.verdict, subScore);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("status", jr.verdict);
        out.put("passed", jr.passed);
        out.put("total", jr.total);
        out.put("time_ms", jr.timeMs);
        out.put("mode", isExam ? 2 : 1);
        if (jr.failIndex > 0) out.put("fail_index", jr.failIndex);
        if ("CE".equals(jr.verdict)) out.put("compile_message", jr.compileMessage);

        if (isExam) {
            if (ac) {
                int updated = algorithmExam.updateExamQuestionScore(num(examQuestion.get("id")));
                int totalScore = algorithmExam.sumExamScore(examId);
                algorithmExam.updateExamScore(examId, totalScore);
                if (totalScore >= PASS_SCORE) algorithmExam.grantCreatorFromExams(uid);
                out.put("scored_now", updated > 0);
                out.put("question_score", num(examQuestion.get("score")));
            }
            Map<String, Object> exam = algorithmExam.selectExamById(examId);
            out.put("exam_score", num(exam.get("score")));
            out.put("exam_is_passed", num(exam.get("is_passed")) == 1);
            out.put("remain_seconds", exam.get("remain_seconds"));
            Integer flag = algorithmExam.selectCreatorFlag(uid);
            out.put("is_creator", flag != null && flag == 1);
        }
        return Result.success(out);
    }

    public Result<List<Map<String, Object>>> submissions(String userId, Long questionId, Long examId, Integer limit) {
        if (isBlank(userId)) return Result.fail("请先登录");
        String uid = userId.trim();
        long qid = questionId == null ? 0L : questionId;
        long eid = examId == null ? 0L : examId;
        int lim = limit == null || limit <= 0 ? 30 : Math.min(limit, 100);
        return Result.success(algorithmExam.selectSubmissions(uid, qid, eid, lim));
    }

    // ===================== 考试 =====================

    @Transactional(rollbackFor = Exception.class)
    public Result<Map<String, Object>> examStart(String userId) {
        if (isBlank(userId)) return Result.fail("请先登录");
        String uid = userId.trim();
        if (algorithmExam.countUser(uid) == 0) return Result.fail("用户不存在，请先登录");
        touchUser(uid);

        Map<String, Object> active = algorithmExam.selectActiveExam(uid);
        if (active != null) {
            return Result.success("你有一场进行中的考试，已为你继续", buildExam(active));
        }
        List<Map<String, Object>> easy = algorithmExam.pickRandomByDifficulty(1, 2);
        List<Map<String, Object>> medium = algorithmExam.pickRandomByDifficulty(2, 1);
        List<Map<String, Object>> hard = algorithmExam.pickRandomByDifficulty(3, 1);
        if (easy.size() < 2 || medium.isEmpty() || hard.isEmpty()) {
            return Result.fail("题库中题目不足，暂时无法组卷");
        }
        algorithmExam.insertExamRecord(uid, EXAM_DURATION_MINUTES);
        long examId = algorithmExam.lastInsertId();
        for (Map<String, Object> q : easy) {
            algorithmExam.insertExamQuestion(examId, num(q.get("id")), 1, 2);
        }
        algorithmExam.insertExamQuestion(examId, num(medium.get(0).get("id")), 2, 3);
        algorithmExam.insertExamQuestion(examId, num(hard.get(0).get("id")), 3, 4);

        Map<String, Object> exam = algorithmExam.selectExamById(examId);
        return Result.success("考试开始，限时 " + EXAM_DURATION_MINUTES + " 分钟", buildExam(exam));
    }

    public Result<Map<String, Object>> examCurrent(String userId) {
        if (isBlank(userId)) return Result.fail("请先登录");
        String uid = userId.trim();
        if (algorithmExam.countUser(uid) == 0) return Result.fail("用户不存在，请重新登录");
        touchUser(uid);
        Map<String, Object> active = algorithmExam.selectActiveExam(uid);
        if (active == null) return Result.success("当前没有进行中的考试", null);
        return Result.success(buildExam(active));
    }

    public Result<Map<String, Object>> examFinish(long examId, String userId) {
        if (isBlank(userId)) return Result.fail("请先登录");
        String uid = userId.trim();
        Map<String, Object> exam = algorithmExam.selectExamById(examId);
        if (exam == null) return Result.fail("考试不存在");
        if (!uid.equals(String.valueOf(exam.get("user_id")))) return Result.fail("无权操作这场考试");
        touchUser(uid);
        exam = algorithmExam.selectExamById(examId);
        int status = num(exam.get("status"));
        if (status == 0) {
            int score = algorithmExam.sumExamScore(examId);
            algorithmExam.updateExamScore(examId, score);
            algorithmExam.finishExam(examId, uid);
            algorithmExam.grantCreatorFromExams(uid);
            exam = algorithmExam.selectExamById(examId);
            return Result.success("交卷成功", buildExam(exam));
        }
        return Result.success(status == 2 ? "考试已超时自动交卷" : "已交卷", buildExam(exam));
    }

    public Result<List<Map<String, Object>>> examHistory(String userId) {
        if (isBlank(userId)) return Result.fail("请先登录");
        String uid = userId.trim();
        if (algorithmExam.countUser(uid) == 0) return Result.fail("用户不存在，请重新登录");
        touchUser(uid);
        return Result.success(algorithmExam.selectExamHistory(uid));
    }

    // ===================== 私有工具 =====================

    /** 每次访问用户相关接口时顺手处理：超时考试结算 + 历史达标考试的创作者身份补发 */
    private void touchUser(String uid) {
        algorithmExam.expireExams(uid);
        algorithmExam.grantCreatorFromExams(uid);
    }

    private Map<String, Object> buildExam(Map<String, Object> exam) {
        if (exam == null) return null;
        Map<String, Object> out = new LinkedHashMap<>(exam);
        long examId = num(exam.get("id"));
        out.put("questions", algorithmExam.selectExamQuestions(examId));
        return out;
    }

    private static int num(Object o) {
        if (o == null) return 0;
        if (o instanceof Number n) return n.intValue();
        try {
            return Integer.parseInt(String.valueOf(o).trim());
        } catch (Exception e) {
            return 0;
        }
    }

    private static boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private static String abbreviate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max) + "…";
    }

    /**
     * @说明: 角色与功能：医狗客服“<code>艾米丽·黛儿</code>”，用于解答用户在刷题过程中不懂的问题。
     * 刷题时用户可随意调用该客服。客服基于 DeepSeek 模型，且只能回答本题相关内容，
     * 其他内容不得回复。
     *
     * @param questionId   问题的题号
     * @param client       ChatClient 类的对象
     * @param userQuestion 用户的提问
     * @author Conan Doyle
     * @since 2026/12/18/21:19
     */
    public Flux<String> solveQuestionOnAlgorithm(long questionId, ChatClient client, String userQuestion) {
        if (client == null) return Flux.just("AI 服务暂不可用，请稍后再试");
        if (isBlank(userQuestion)) return Flux.just("请先输入你想问的问题");
        if (userQuestion.length() > 1000) return Flux.just("问题过长，请精简到 1000 字以内");

        Map<String, Object> problem = algorithmExam.selectProblemPublic(questionId, "");
        if (problem == null) return Flux.just("题目不存在，无法解答");

        String difficulty = switch (num(problem.get("difficulty"))) {
            case 1 -> "简单";
            case 2 -> "中等";
            case 3 -> "困难";
            default -> "未知";
        };
        String questionText = problem.get("question_text") == null ? "" : String.valueOf(problem.get("question_text"));
        if (questionText.length() > 4000) questionText = questionText.substring(0, 4000) + "…";

        String systemPrompt = """
                你是「艾米丽·黛儿」，一位算法刷题高手，正在陪用户做下面这一道题。
                只回答与这道题相关的问题；无关话题、其他题目一律回复“这个问题超出本题范围，我不能回答”。
                不知道就说不知道，不要编造题目中没有的条件或结论。
                可以给参考代码，但必须先讲清思路、关键步骤和复杂度，不要只扔代码。
                回答使用中文，简洁清晰。

                本题信息（唯一可依据的题目内容）：
                题号：%d
                标题：%s
                难度：%s
                题面：
                %s
                """.formatted(questionId, String.valueOf(problem.get("title")), difficulty, questionText);

        return client.prompt().system(systemPrompt).user(userQuestion).stream().content();
    }
}
