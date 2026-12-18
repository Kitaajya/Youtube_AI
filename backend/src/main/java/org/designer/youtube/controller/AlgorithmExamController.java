package org.designer.youtube.controller;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.service.AlgorithmExamService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * 在线算法刷题平台接口（练习 + 模拟考试）
 *
 * 题库列表  GET  /api/algorithm/list?difficulty=0&keyword=&userId=
 * 题目详情  GET  /api/algorithm/detail?id=&userId=
 * 我的总览  GET  /api/algorithm/overview?userId=
 * 临时测试  POST /api/algorithm/run         (userId, questionId, language, code, [customInput])
 * 提交代码  POST /api/algorithm/submit      (userId, questionId, language, code, [examId])
 * 提交记录  GET  /api/algorithm/submissions?userId=&questionId=&examId=&limit=
 * 当前考试  GET  /api/algorithm/exam/current?userId=
 * 开始考试  POST /api/algorithm/exam/start  (userId)
 * 交卷      POST /api/algorithm/exam/finish (examId, userId)
 * 考试记录  GET  /api/algorithm/exam/history?userId=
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
}
