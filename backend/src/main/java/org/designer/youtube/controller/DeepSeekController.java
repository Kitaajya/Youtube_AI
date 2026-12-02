package org.designer.youtube.controller;

import org.designer.youtube.service.*;
import org.designer.youtube.mapper.ProhibitedWords;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;


@RestController
@RequestMapping("/api/deepseek")
public class DeepSeekController {
    private final VideoService videoService;
    private final DeepSeekTest deepSeekTest;
    private final ChatClient client;
    private final UserInformationService userInformationService;
    private final DynamicService dynamicService;
    private final PrivateMessageService privateMessageService;
    private final ProhibitedWords prohibitedWords;
    public DeepSeekController(DeepSeekTest deepSeekTest,VideoService videoService,
                              ChatClient.Builder cb,
                              UserInformationService userInformationService,
                              DynamicService dynamicService,
                              PrivateMessageService privateMessageService,
                              ProhibitedWords prohibitedWords){
        this.deepSeekTest=deepSeekTest;
        this.videoService=videoService;
        this.client=cb.build();
        this.userInformationService=userInformationService;
        this.dynamicService=dynamicService;
        this.privateMessageService=privateMessageService;
        this.prohibitedWords=prohibitedWords;
    }
    @GetMapping("/ask/deepseek")
    public String askDeepseek(@RequestParam String question){
        return deepSeekTest.ask(question);
    }
    @GetMapping("/stream")
    public Flux<String> streamAsk(@RequestParam String question){
        return deepSeekTest.streamAsk(question);
    }
    /** 把数据库的内容塞给 DeepSeek
     * @since  2026/10/21/17:10
     * @author Conan Doyle
     * **/
    @GetMapping("/analyze/likes")
    public Flux<String> getCommentLike(@RequestParam String question) {
        return videoService.getCommentLike(this.client,question);
    }
    @GetMapping("/analyze/user")
    public Flux<String> getUserInformationForDeepSeek(@RequestParam String question){
        return userInformationService.getUserInformationForDeepSeek(this.client,question);
    }
    //把动态评论塞给DeepSeek，主要是动态模块
    @GetMapping("/analyze/dynamic/comments")
    public Flux<String> getCommentsForDeepSeek(@RequestParam String question){
        return dynamicService.getCommentsForDeepSeek(this.client,question);
    }
    //把表情包塞给DeepSeek
    @GetMapping("/analyze/private/message/emoji")
    public Flux<String> getPrivateMessageEmoji(@RequestParam String question){
        return privateMessageService.getPrivateMessageEmojiForDeepSeek(this.client,question);
    }
    /**
     * 把视频id为id`(特定视频)的评论区喂给DeepSeek，并让它总结评论
     * **/
    @GetMapping("/analyze/video/comments")
    public Flux<String> selectSpecialVideoCommentsForDeepSeek(@RequestParam long vid,@RequestParam String question){
        return videoService.selectSpecialVideoCommentsForDeepSeek(this.client,vid,question);
    }
    /**
     * 把成员信息塞给DeepSeek
     * 2023/10/27/10:21
     */
    @GetMapping("/analyze/private/message/member")
    public Flux<String> selectGroupMemberInformationForDeepSeek(@RequestParam String groupId,@RequestParam String question){
        return privateMessageService.selectGroupMemberForDeepSeek(this.client,groupId,question);
    }

    /**
     * @since 2026/12/02
     * @author Conan Doyle
     * @功能: 防止敏感词出现，禁止在主界面的DeepSeek里带敏感词问问题，如果存在敏感词，就立刻发送：我无法回答此内容！
     * @作用位于: Youtube主页的DeepSeek智能体
     * @区别: 不是群聊里的DeepSeek智能体，也不是视频评论区的DeepSeek智能体
     *
     * **/
    @PostMapping("/analyze/banned/words")
    public boolean banToAnswer(@RequestParam String question){
        return prohibitedWords.banToAnswer(question) > 0;
    }
}
