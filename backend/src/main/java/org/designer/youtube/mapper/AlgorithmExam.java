package org.designer.youtube.mapper;

import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/**
 * @功能:
 * 本模块将像力扣那样实现算法练习与考试，练习部分没有计时器，考试部分有计时器。
 * 考试一共4到题，两道简单题，一道中等题，一道困难题。分数分布2,2,3,4，共11分。分数≥4即可获得游戏创作者的身份。
 * 获得游戏创作者身份的人可以在本网站上发布和临时创作在线游戏的权利。
 * 本模块有临时测试功能和提交代码功能。具备语言有C/C++，Java，C#，Python。
 * 本模块的Mapper层存有题库100道题，考试按照简道-简单-中等-困难梯度随机出题。
 * 每道题有10~1000个随机测试用例，根据调用Random类实现产生随机用例。
 * @since 2026/12/18/12:10
 * @author Conan Doyle
 *
 *
 * **/
public interface AlgorithmExam {

    /**
     *
     *
     * 题库列表（difficulty=0 表示全部；keyword 可匹配标题或题号）。
     * solved：当前用户练习模式是否已经 AC 过该题（游客/未登录传空串，恒为 0）。
     */
    @Select("""
            SELECT a.id, a.question_no, a.title, a.difficulty, a.testcase_count, a.time_limit,
                   a.memory_limit, a.support_languages,
                   EXISTS(SELECT 1 FROM submission s
                          WHERE s.user_id = #{userId} AND s.question_id = a.id
                            AND s.mode = 1 AND s.status = 'AC') AS solved
            FROM algorithm a
            WHERE (#{difficulty} = 0 OR a.difficulty = #{difficulty})
              AND (#{keyword} = '' OR a.title LIKE CONCAT('%', #{keyword}, '%')
                   OR CAST(a.question_no AS CHAR) = #{keyword})
            ORDER BY a.difficulty, a.question_no
            """)
    List<Map<String, Object>> selectProblems(@Param("difficulty") int difficulty,
                                             @Param("keyword") String keyword,
                                             @Param("userId") String userId);

    /** 做题页题目信息（不含参考答案 question_answer） */
    @Select("""
            SELECT a.id, a.question_no, a.title, a.question_text, a.difficulty, a.testcase_count,
                   a.time_limit, a.memory_limit, a.support_languages,
                   EXISTS(SELECT 1 FROM submission s
                          WHERE s.user_id = #{userId} AND s.question_id = a.id
                            AND s.mode = 1 AND s.status = 'AC') AS solved
            FROM algorithm a
            WHERE a.id = #{id}
            """)
    Map<String, Object> selectProblemPublic(@Param("id") long id, @Param("userId") String userId);

    /** 判题时读取完整题目（含 question_answer：JSON 格式的随机用例生成器与参考解） */
    @Select("SELECT * FROM algorithm WHERE id = #{id}")
    Map<String, Object> selectProblemForJudge(@Param("id") long id);

    /** 按难度随机抽题（组卷用）：limit=2 抽两道简单，limit=1 抽中等/困难 */
    @Select("""
            SELECT id, title, difficulty, testcase_count, time_limit, memory_limit
            FROM algorithm
            WHERE difficulty = #{difficulty}
            ORDER BY RAND()
            LIMIT #{limit}
            """)
    List<Map<String, Object>> pickRandomByDifficulty(@Param("difficulty") int difficulty,
                                                     @Param("limit") int limit);

    // ===================== 用户 / 统计 =====================

    @Select("SELECT COUNT(*) FROM user_information WHERE user_id = #{userId}")
    int countUser(@Param("userId") String userId);

    @Select("SELECT is_game_creator FROM user_information WHERE user_id = #{userId} LIMIT 1")
    Integer selectCreatorFlag(@Param("userId") String userId);

    @Update("UPDATE user_information SET is_game_creator = 1 WHERE user_id = #{userId} AND is_game_creator = 0")
    int grantCreator(@Param("userId") String userId);

    @Select("""
            SELECT
              (SELECT COUNT(*) FROM algorithm) AS total_problems,
              (SELECT COUNT(DISTINCT question_id) FROM submission
                WHERE user_id = #{userId} AND mode = 1 AND status = 'AC') AS solved,
              (SELECT COUNT(*) FROM submission WHERE user_id = #{userId}) AS total_submit,
              (SELECT COUNT(*) FROM exam_record WHERE user_id = #{userId}) AS exam_count,
              (SELECT COALESCE(MAX(score), 0) FROM exam_record WHERE user_id = #{userId}) AS best_score
            """)
    Map<String, Object> selectUserOverview(@Param("userId") String userId);

    // ===================== 考试 =====================

    /** 把已超过结束时间但状态仍为「进行中」的考试标记为超时，并按得分回写 is_passed */
    @Update("""
            UPDATE exam_record
            SET status = 2, is_passed = IF(score >= 4, 1, 0)
            WHERE user_id = #{userId} AND status = 0 AND end_time < NOW()
            """)
    int expireExams(@Param("userId") String userId);

    /** 历史上任何一场考试 ≥4 分即授予游戏创作者身份（幂等） */
    @Update("""
            UPDATE user_information u
            JOIN exam_record e ON e.user_id = u.user_id
            SET u.is_game_creator = 1
            WHERE u.user_id = #{userId} AND u.is_game_creator = 0 AND e.is_passed = 1
            """)
    int grantCreatorFromExams(@Param("userId") String userId);

    @Insert("""
            INSERT INTO exam_record (user_id, start_time, end_time, duration, score, is_passed, status)
            VALUES (#{userId}, NOW(), DATE_ADD(NOW(), INTERVAL #{duration} MINUTE), #{duration}, 0, 0, 0)
            """)
    int insertExamRecord(@Param("userId") String userId, @Param("duration") int duration);

    @Select("SELECT LAST_INSERT_ID()")
    long lastInsertId();

    @Insert("""
            INSERT INTO exam_question (exam_id, question_id, difficulty, score, user_score)
            VALUES (#{examId}, #{questionId}, #{difficulty}, #{score}, 0)
            """)
    int insertExamQuestion(@Param("examId") long examId,
                           @Param("questionId") long questionId,
                           @Param("difficulty") int difficulty,
                           @Param("score") int score);

    @Select("""
            SELECT id, user_id, duration, score, is_passed, status,
                   DATE_FORMAT(start_time, '%Y-%m-%dT%H:%i:%s') AS start_time,
                   DATE_FORMAT(end_time, '%Y-%m-%dT%H:%i:%s') AS end_time,
                   GREATEST(TIMESTAMPDIFF(SECOND, NOW(), end_time), 0) AS remain_seconds
            FROM exam_record
            WHERE user_id = #{userId} AND status = 0 AND end_time >= NOW()
            ORDER BY id DESC LIMIT 1
            """)
    Map<String, Object> selectActiveExam(@Param("userId") String userId);

    @Select("""
            SELECT id, user_id, duration, score, is_passed, status,
                   DATE_FORMAT(start_time, '%Y-%m-%dT%H:%i:%s') AS start_time,
                   DATE_FORMAT(end_time, '%Y-%m-%dT%H:%i:%s') AS end_time,
                   GREATEST(TIMESTAMPDIFF(SECOND, NOW(), end_time), 0) AS remain_seconds
            FROM exam_record
            WHERE id = #{examId}
            """)
    Map<String, Object> selectExamById(@Param("examId") long examId);

    @Select("""
            SELECT eq.id, eq.question_id, eq.difficulty, eq.score, eq.user_score,
                   a.question_no, a.title, a.testcase_count, a.time_limit, a.memory_limit
            FROM exam_question eq
            JOIN algorithm a ON a.id = eq.question_id
            WHERE eq.exam_id = #{examId}
            ORDER BY eq.difficulty, eq.id
            """)
    List<Map<String, Object>> selectExamQuestions(@Param("examId") long examId);

    @Select("""
            SELECT eq.id, eq.question_id, eq.difficulty, eq.score, eq.user_score,
                   a.question_no, a.title, a.testcase_count, a.time_limit, a.memory_limit
            FROM exam_question eq
            JOIN algorithm a ON a.id = eq.question_id
            WHERE eq.exam_id = #{examId} AND eq.question_id = #{questionId}
            """)
    Map<String, Object> selectExamQuestion(@Param("examId") long examId, @Param("questionId") long questionId);

    /** 某道考试题首次 AC 时记分（user_score=0 才更新，重复 AC 不重复加分） */
    @Update("UPDATE exam_question SET user_score = score WHERE id = #{id} AND user_score = 0")
    int updateExamQuestionScore(@Param("id") long id);

    @Select("SELECT COALESCE(SUM(user_score), 0) FROM exam_question WHERE exam_id = #{examId}")
    int sumExamScore(@Param("examId") long examId);

    @Update("UPDATE exam_record SET score = #{score}, is_passed = IF(#{score} >= 4, 1, 0) WHERE id = #{examId}")
    int updateExamScore(@Param("examId") long examId, @Param("score") int score);

    @Update("""
            UPDATE exam_record
            SET status = 1, end_time = NOW()
            WHERE id = #{examId} AND user_id = #{userId} AND status = 0
            """)
    int finishExam(@Param("examId") long examId, @Param("userId") String userId);

    @Select("""
            SELECT id, duration, score, is_passed, status,
                   DATE_FORMAT(start_time, '%Y-%m-%dT%H:%i:%s') AS start_time,
                   DATE_FORMAT(end_time, '%Y-%m-%dT%H:%i:%s') AS end_time
            FROM exam_record
            WHERE user_id = #{userId}
            ORDER BY id DESC LIMIT 20
            """)
    List<Map<String, Object>> selectExamHistory(@Param("userId") String userId);

    // ===================== 提交记录 =====================

    @Insert("""
            INSERT INTO submission (user_id, question_id, exam_id, mode, language, code, status, score)
            VALUES (#{userId}, #{questionId}, #{examId,jdbcType=BIGINT}, #{mode}, #{language}, #{code}, #{status}, #{score})
            """)
    int insertSubmission(@Param("userId") String userId,
                         @Param("questionId") long questionId,
                         @Param("examId") Long examId,
                         @Param("mode") int mode,
                         @Param("language") String language,
                         @Param("code") String code,
                         @Param("status") String status,
                         @Param("score") int score);

    @Select("""
            SELECT s.id, s.question_id, a.question_no, a.title, s.exam_id, s.mode, s.language,
                   s.status, s.score,
                   DATE_FORMAT(s.submit_time, '%Y-%m-%dT%H:%i:%s') AS submit_time
            FROM submission s
            JOIN algorithm a ON a.id = s.question_id
            WHERE s.user_id = #{userId}
              AND (#{questionId} = 0 OR s.question_id = #{questionId})
              AND (#{examId} = 0 OR s.exam_id = #{examId})
            ORDER BY s.id DESC
            LIMIT #{limit}
            """)
    List<Map<String, Object>> selectSubmissions(@Param("userId") String userId,
                                                @Param("questionId") long questionId,
                                                @Param("examId") long examId,
                                                @Param("limit") int limit);
}
