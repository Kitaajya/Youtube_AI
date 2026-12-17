package org.designer.youtube.service;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

@Service
public class DeepSeekTest{
    private final ChatClient client;
    private final InitializingBean initializingBean;

    public DeepSeekTest(ChatClient.Builder c, @Qualifier("entityManagerFactory") InitializingBean initializingBean){
        this.client=c.build();
        this.initializingBean = initializingBean;
    }
    public String ask(String question){
        //客户端->提示词->用户问题->回答->内容
        return client.prompt().user(question).call().content();
    }
    public Flux<String>streamAsk(String question){
        return client.prompt().user(question).stream().content();
    }
}