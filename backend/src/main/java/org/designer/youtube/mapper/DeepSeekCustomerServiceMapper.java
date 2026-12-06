package org.designer.youtube.mapper;


import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;
import java.util.Map;

/**
 * DeepSeek智能客服
 *
 * @since 2026/12/06/15:11
 * @author Conan Doyle
 *
 * @说明:
 * <div>
 * 本网站要做一个智能客服，模型是DeepSeek，对于不知道怎么用此网站时，用户可以自主调用DeepSeek智能客服询问，
 * DeepSeek智能客服可以根据用户的问题提供用户想要的入口或指导。例如：用户提问：在哪里搜索视频？DeepSeek回答：在本
 * 网站的靠上方有一个搜索框，点击即可搜索想要的视频。DeepSeek也可以直接提供入口，用户点击此入口即可直接进入到搜索界面，
 * 不必根据繁琐的指导去主动查询。
 * 另外，就算用户没有登录，即处于游客模式，DeepSeek客服也可以工作。
 *
 * </div>

 *
 *
 *
 *
 *
 *
 *
 *
 *
 *
 * **/


public interface DeepSeekCustomerServiceMapper {

    /**
     * 把与客服聊天的内容写入历史表与查询历史对话
     * @since 2026/12/06/16:05
     * @author Conan Doyle
     *
     * @param msgId     消息ID（RandomlyCreateID 生成的13位字符串）
     * @param userId    所属用户
     * @param sessionId 会话ID，同一轮对话共用一个
     * @param role      'user'=用户提问 / 'assistant'=客服回答
     * @param contents  消息正文（回答里的 [去搜索](/index.html) 标记原样存）
     * @return 受影响行数，1 表示写入成功
     */
    @Insert("""
    INSERT INTO customer_service_history(msg_id, user_id, session_id, role, contents)
    VALUES (#{msgId}, #{userId}, #{sessionId}, #{role}, #{contents})
    """)
    int writeHistoryInCustomerServiceTable(@Param("msgId") String msgId,
                                           @Param("userId") String userId,
                                           @Param("sessionId") String sessionId,
                                           @Param("role") String role,
                                           @Param("contents") String contents);

    @Select("""
    SELECT msg_id, role, contents, create_time
    FROM customer_service_history
    WHERE user_id = #{userId} AND session_id = #{sessionId}
    ORDER BY create_time ASC
    """)
    List<Map<String, Object>> selectDeepSeekCustomerServiceHistory(@Param("userId") String userId,
                                            @Param("sessionId") String sessionId);


}
