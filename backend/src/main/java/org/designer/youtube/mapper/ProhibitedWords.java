package org.designer.youtube.mapper;

import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

public interface ProhibitedWords {
    /**
     * @since 2026/12/02
     * @author Conan Doyle
     * @功能: 防止敏感词出现，禁止在主界面的DeepSeek里带敏感词问问题，如果存在敏感词，就立刻发送：我无法回答此内容！
     * @作用位于: Youtube主页的DeepSeek智能体
     * @区别: 不是群聊里的DeepSeek智能体，也不是视频评论区的DeepSeek智能体
     *
     * @param question 用户在主页 DeepSeek 输入框里提交的原文
     * @return 命中敏感词的条数，大于 0 表示问题中包含敏感词
     *
     * 用 LOCATE 而不是 LIKE，避免敏感词本身含 % / _ 时被当成通配符误判。
     * 一条 SQL 完成判断，无需先查表再在 Java 里遍历。
     * **/
    @Select("""
        SELECT COUNT(*) FROM prohibit_words
        WHERE message IS NOT NULL AND message <> ''
          AND LOCATE(message, #{question}) > 0
    """)
    int banToAnswer(@Param("question") String question);
}
