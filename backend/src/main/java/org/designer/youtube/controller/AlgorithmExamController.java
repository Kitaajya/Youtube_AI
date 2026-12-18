package org.designer.youtube.controller;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.service.AlgorithmExamService;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;

import java.util.List;
import java.util.Map;

/**
 * 在线算法刷题平台接口（练习 + 模拟考试）
 *
 * <p>题库列表   GET  /api/algorithm/list?difficulty=0&keyword=[可选]&userId=[可选]
 * <p>题目详情   GET  /api/algorithm/detail?id=&userId=
 * <p>我的总览   GET  /api/algorithm/overview?userId=
 * <p>临时测试   POST /api/algorithm/run      参数: userId, questionId, language, code, [customInput]
 * <p>提交代码   POST /api/algorithm/submit   参数: userId, questionId, language, code, [examId]
 * <p>提交记录   GET  /api/algorithm/submissions?userId=&questionId=&examId=&limit=
 * <p>当前考试   GET  /api/algorithm/exam/current?userId=
 * <p>开始考试   POST /api/algorithm/exam/start   参数: userId
 * <p>交卷       POST /api/algorithm/exam/finish  参数: examId, userId
 * <p>考试记录   GET  /api/algorithm/exam/history?userId=
 * <p>AI 答疑     POST /api/algorithm/practice/ai   参数: questionId, userQuestion（流式返回）
 *
 * @author Conan Doyle
 * @since 2026-12-18
 */
@RestController
@RequestMapping("/api/algorithm")
@RequiredArgsConstructor
public class AlgorithmExamController {

    private final AlgorithmExamService algorithmExamService;

    @GetMapping("/list")
    public Result<List<Map<String, Object>>> list(@RequestParam(required = false) Integer difficulty,
                                                  @RequestParam(required = false) String keyword,
                                                  @RequestParam(required = false) String userId) {
        return algorithmExamService.listProblems(difficulty, keyword, userId);
    }

    @GetMapping("/detail")
    public Result<Map<String, Object>> detail(@RequestParam long id,
                                              @RequestParam(required = false) String userId) {
        return algorithmExamService.problemDetail(id, userId);
    }

    @GetMapping("/overview")
    public Result<Map<String, Object>> overview(@RequestParam String userId) {
        return algorithmExamService.overview(userId);
    }

    @PostMapping("/run")
    public Result<Map<String, Object>> run(@RequestParam String userId,
                                           @RequestParam long questionId,
                                           @RequestParam String language,
                                           @RequestParam String code,
                                           @RequestParam(required = false) String customInput) {
        return algorithmExamService.runCode(userId, questionId, language, code, customInput);
    }

    @PostMapping("/submit")
    public Result<Map<String, Object>> submit(@RequestParam String userId,
                                              @RequestParam long questionId,
                                              @RequestParam String language,
                                              @RequestParam String code,
                                              @RequestParam(required = false) Long examId) {
        return algorithmExamService.submit(userId, questionId, language, code, examId);
    }

    @GetMapping("/submissions")
    public Result<List<Map<String, Object>>> submissions(@RequestParam String userId,
                                                         @RequestParam(required = false) Long questionId,
                                                         @RequestParam(required = false) Long examId,
                                                         @RequestParam(required = false, defaultValue = "30") Integer limit) {
        return algorithmExamService.submissions(userId, questionId, examId, limit);
    }

    @GetMapping("/exam/current")
    public Result<Map<String, Object>> examCurrent(@RequestParam String userId) {
        return algorithmExamService.examCurrent(userId);
    }

    @PostMapping("/exam/start")
    public Result<Map<String, Object>> examStart(@RequestParam String userId) {
        return algorithmExamService.examStart(userId);
    }

    @PostMapping("/exam/finish")
    public Result<Map<String, Object>> examFinish(@RequestParam long examId,
                                                  @RequestParam String userId) {
        return algorithmExamService.examFinish(examId, userId);
    }

    @GetMapping("/exam/history")
    public Result<List<Map<String, Object>>> examHistory(@RequestParam String userId) {
        return algorithmExamService.examHistory(userId);
    }

    private final ChatClient client;

    /**
     * 角色与功能：医狗客服“艾米丽·黛儿”，解答用户在刷题过程中不懂的问题。
     * 只能回答本题相关内容，其他内容不得回复；结果以流式文本返回。
     *
     * @param questionId   题目的内部 id（与题目详情接口一致）
     * @param userQuestion 用户的提问
     */
    @PostMapping("/practice/ai")
    public Flux<String> solveQuestionOnAlgorithm(@RequestParam long questionId, @RequestParam String userQuestion) {
        return algorithmExamService.solveQuestionOnAlgorithm(questionId, client, userQuestion);
    }
}
