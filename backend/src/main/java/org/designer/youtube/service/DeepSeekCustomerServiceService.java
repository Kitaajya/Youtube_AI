package org.designer.youtube.service;


import lombok.RequiredArgsConstructor;
import org.designer.youtube.RandomlyCreateID;
import org.designer.youtube.common.Result;
import org.designer.youtube.mapper.DeepSeekCustomerServiceMapper;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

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


@Service
@RequiredArgsConstructor
public class DeepSeekCustomerServiceService {

    public final DeepSeekCustomerServiceMapper deepSeekCustomerServiceMapper;

    public Result<Map<String,Object>>writeHistoryInCustomerServiceTable(String msgId,String userId,String sessionId,
                                                   String role,String contents){
        RandomlyCreateID createID=new RandomlyCreateID();
        msgId=createID.createId();
        userId=createID.createId();
        sessionId=createID.createId();
        try {
            int k=deepSeekCustomerServiceMapper.writeHistoryInCustomerServiceTable(msgId, userId, sessionId, role, contents);
            if(k!=0) return Result.success("添加成功！", Map.of("msgId",msgId,"usid",userId,"role",role));
        }catch (DuplicateKeyException esq){
            return Result.success("不得重复添加！",Map.of("msgId",msgId,"usid",userId,"role",role));
        }
        return Result.fail("添加失败！");
    }
    public List<Map<String,Object>> selectDeepSeekCustomerServiceHistory(String userId,String sessionId){
        return deepSeekCustomerServiceMapper.selectDeepSeekCustomerServiceHistory(userId, sessionId);
    }
    /**
     * 用户提问关于本网站的功能时，DeepSeek客服如实回答或提供可点击到指定位置的接口链接。例如，用户问“哪里是搜索视频的地方”，DeepSeek可以
     * 提供搜索框的位置链接，点击即直达，也可以告诉具体位置，让用户自己去找。
     *
     * **/
    public Flux<String> askCustomerService(String question,ChatClient client){
        String systemPrompt = """
        你是 YouTube AI 视频网站的智能客服，只回答本网站的使用问题。

        网站页面与入口（回答时只能使用下面的真实路径，禁止编造）：
        - 搜索视频：/index.html    入口标记 [去搜索](/index.html#search)
        - 观看视频：/watch.html    入口标记 [去看视频](/watch.html)
        - 短视频：/shorts.html     入口标记 [刷短视频](/shorts.html)
        - 发动态：/dynamic.html    入口标记 [去发动态](/dynamic.html)
        - 私信群聊：/message.html  入口标记 [去私信](/message.html)
        - 上传视频：/upload.html   入口标记 [去上传](/upload.html)
        - 观看历史：/history.html  入口标记 [看历史](/history.html)
        - 个人频道：/profile.html  入口标记 [进频道](/profile.html)
        - 登录/注册：/login.html、/register.html

        回答规则：
        1. 先用一句话告诉用户具体位置或怎么操作，例如"在网站上方有一个搜索框，点击即可搜索想要的视频"。
        2. 指导之后另起一行，输出对应入口标记，格式严格为 [文字](路径)，不要加其它符号或代码块。
        3. 与本站无关的问题，回答"我是本站智能客服，只解答网站使用相关问题"。
        """;
        return client.prompt().system(systemPrompt).user(question).stream().content();
    }
}
