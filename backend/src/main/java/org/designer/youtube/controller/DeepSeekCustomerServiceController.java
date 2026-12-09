package org.designer.youtube.controller;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.service.DeepSeekCustomerServiceService;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.web.bind.annotation.*;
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
 * 本网站的智能客服，叫医狗客服，模型是DeepSeek，对于不知道怎么用此网站时，用户可以自主调用DeepSeek智能客服询问，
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
@RestController

@RequiredArgsConstructor
@RequestMapping("/api/deepseek/customer/service")
public class DeepSeekCustomerServiceController {
    private final ChatClient client;
    private final DeepSeekCustomerServiceService deepSeekCustomerServiceService;

    @PostMapping("/history/write")
    public Result<Map<String,Object>> writeHistory(@RequestParam String msgId,
            @RequestParam String userId,
                                                   @RequestParam String sessionId, @RequestParam String role, @RequestParam String contents) {
        return deepSeekCustomerServiceService.writeHistoryInCustomerServiceTable(msgId,userId, sessionId, role, contents);
    }

    @GetMapping("/history/select")
    public List<Map<String,Object>> selectHistory(@RequestParam String userId, @RequestParam String sessionId) {
        return deepSeekCustomerServiceService.selectDeepSeekCustomerServiceHistory(userId, sessionId);
    }

    @PostMapping("/response/question")
    public Flux<String> askCustomerService(@RequestParam String question){
        return deepSeekCustomerServiceService.askCustomerService(question,client);
    }

}
