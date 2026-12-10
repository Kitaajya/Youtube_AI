package org.designer.youtube.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.designer.youtube.common.Result;
import org.designer.youtube.mapper.DynamicMapper;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
@Slf4j
@Service
@RequiredArgsConstructor
//@Cacheable，不能加缓存，因为Spring不认识Flux
public class DynamicService {
    public final DynamicMapper dynamicMapper;

    /**
     *
     * <h1>查看动态</h1>
     * <h6>以下接口分别为：写动态，删动态，修改动态，把动态喂给DeepSeek，根据作者查看动态。这些都是基础功能，故不需要单独写注释文档</h6>
     * @since 2026/10/1
     * @author Conan Doyle
     * @param id
     * @param content
     * @param createTime
     * @return 查看动态
     */


    public List<Map<String,Object>> selectDynamic(String id, String content, LocalDateTime createTime){
        return dynamicMapper.selectDynamic(id, content, createTime);
    }
    public Map<String,Object> writeDynamic(String content,String id,String userId){
        log.info("测试写动态");
        int k=dynamicMapper.writeDynamic(content, id, userId);
        if(k==0) return Map.of("success",false,"message","写动态失败！");
        return Map.of("success",true,"message","写入成功");
    }
    public Map<String,Object> deleteDynamic(String id,LocalDateTime createTime){
        log.info("删除动态");
        int k=dynamicMapper.deleteDynamic(id, createTime);
        if(k==0) return Map.of("success",false,"message","删除动态失败！");
        return Map.of("success",true,"message","成功");
    }
    public Map<String,Object> editDynamic(String newContent,String id,LocalDateTime createTime){
        log.info("修改动态");
        int k=dynamicMapper.editDynamic(newContent, id, createTime);
        if(k==0) return Map.of("success",false,"message","修改动态失败！");
        return Map.of("success",true,"message","成功");
    }
    //动态列表：userId 为空就是全站动态流，否则只看这个人的动态
    public List<Map<String,Object>> listDynamic(String userId, int page, int size){
        int s = Math.min(Math.max(size, 1), 50);
        int p = Math.max(page, 1);
        int offset = (p - 1) * s;
        if(userId == null || userId.isBlank()){
            return dynamicMapper.selectDynamicFeed(s, offset);
        }
        return dynamicMapper.selectDynamicByUser(userId, s, offset);
    }
    public long countDynamic(String userId){
        return dynamicMapper.countDynamicByUser(userId);
    }

    //动态 @ 他人：非好友也能 @，被艾特者拉黑了发布者就静默跳过（不是整条失败）
    //targetUserIds 用逗号分隔传进来；同一个人重复 @ 由 INSERT IGNORE + 主键兜底
    public Map<String,Object> atUsers(String myid, String fromUserId, String targetUserIds){
        Map<String,Object> res = new LinkedHashMap<>();
        if(myid == null || myid.isBlank() || fromUserId == null || fromUserId.isBlank()){
            res.put("success", false);
            res.put("message", "缺少动态 ID 或用户 ID");
            return res;
        }
        if(dynamicMapper.countOwnDynamic(myid, fromUserId) == 0){
            res.put("success", false);
            res.put("message", "只能 @ 自己发布的动态");
            return res;
        }
        List<String> ok = new ArrayList<>();
        List<String> skipped = new ArrayList<>();
        if(targetUserIds != null){
            for(String raw : targetUserIds.split("[,\\s]+")){
                String t = raw == null ? "" : raw.trim();
                if(t.isEmpty() || t.equals(fromUserId)) continue;      // 自己 @ 自己没意义
                if(dynamicMapper.countBlockedByTarget(fromUserId, t) > 0){
                    skipped.add(t);                                    // 被对方拉黑了，跳过
                    continue;
                }
                dynamicMapper.insertMention(myid, fromUserId, t);
                ok.add(t);
            }
        }
        res.put("success", true);
        res.put("message", ok.isEmpty() ? "没有可 @ 的人" : "已 @ " + ok.size() + " 人");
        res.put("data", dynamicMapper.selectMentions(myid));
        res.put("skipped", skipped);                                   // 被拉黑跳过的人，前端可提示
        return res;
    }

    //这条动态 @ 了谁
    public List<Map<String,Object>> listMentions(String myid){
        return dynamicMapper.selectMentions(myid);
    }

    //把动态评论塞给DeepSeek，主要是动态模块
    public Flux<String> getCommentsForDeepSeek(ChatClient client, String question){        List<Map<String,Object>> k=dynamicMapper.getDynamicCommentsForDeepSeek();
        StringBuilder sb=new StringBuilder();
        if(k==null||k.isEmpty()) sb.append("当前数据库没有任何内容。\n");
        else{
            for(Map<String,Object> map:k){
                Object commentId=map.get("comment_id");
                Object dynamicId=map.get("dynamic_id");
                Object userId=map.get("user_id");
                Object parentId=map.get("parent_id");
                Object contents=map.get("contents");
                Object createTime=map.get("create_time");
                Object contentLike=map.get("contentLike");
                sb.append("用户名为").append(userId).append("在动态id为").append(dynamicId)
                        .append("处发表了一个评论").append(contents).append("此评论发表时间为")
                        .append(createTime).append("此评论的id为").append(commentId)
                        .append(",它的父评论为").append(parentId).append(",父评论发表时间为").append(createTime)
                        .append(",对应的点赞数").append(contentLike);
            }
        }
        String systemPrompt= """
                    如果用户的问题涉及到关于查询动态评论的话，就请根据我喂给你的数据库信息如实回答。
                    如果用户问的问题不涉及动态评论问题，比如数理化、计算机代码等领域，那就不要废话，回复他。
                    """;
        String finalQuestion="动态评论表数据如下"+sb+",用户的问题是"+question;
        return client.prompt().system(systemPrompt).user(finalQuestion).stream().content();
    }

}
