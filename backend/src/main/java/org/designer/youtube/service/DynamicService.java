package org.designer.youtube.service;

import jakarta.servlet.http.HttpServletRequest;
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
    private final IpLocationService ipLocationService;

    /**
     *
     * <h1>查-写-删-改动态</h1>
     * <h6>以下接口分别为：查动态，写动态，删动态，修改动态，把动态喂给DeepSeek，根据作者查看动态。这些都是基础功能，故不需要单独写注释文档</h6>
     * @since 2026/10/1
     * @author Conan Doyle
     * @param id
     * @param content
     * @param createTime
     * @return 查看动态
     */


    public Result<List<Map<String,Object>>> selectDynamic(String id, String content, LocalDateTime createTime){
        return Result.success(dynamicMapper.selectDynamic(id, content, createTime));
    }
    public Result<Map<String,Object>> writeDynamic(String content,String id,String userId, HttpServletRequest request){
        log.info("测试写动态");
        String ipLocation = ipLocationService.resolveFromRequest(request);
        int k=dynamicMapper.writeDynamic(content, id, userId, ipLocation);
        if(k==0) return Result.fail("写动态失败！");
        Map<String,Object> data = new LinkedHashMap<>();
        data.put("id", id);
        return Result.success("写入成功", data);
    }
    public Result<Map<String,Object>> deleteDynamic(String id,LocalDateTime createTime){
        log.info("删除动态");
        //DELETE 命中行一定返回 1，返回 0 就是这条记录不在了（ID 或 createTime 对不上）
        int k=dynamicMapper.deleteDynamic(id, createTime);
        if(k==0) return Result.fail("动态不存在或已被删除");
        Map<String,Object> data = new LinkedHashMap<>();
        data.put("id", id);
        return Result.success("删除成功", data);
    }
    public Result<Map<String,Object>> editDynamic(String newContent,String id,LocalDateTime createTime){
        log.info("修改动态");
        //UPDATE 的影响行数是「真正变了的行数」：内容改成和原来一样时返回 0，
        //直接用 k==0 判断会把「没改动」误报成「修改失败」（改昵称那次就踩过）。
        //所以先用 COUNT 判断记录是否存在，存在就认为改成功。
        if(dynamicMapper.countByIdAndTime(id, createTime) == 0){
            return Result.fail("动态不存在或已被删除");
        }
        dynamicMapper.editDynamic(newContent, id, createTime);
        Map<String,Object> data = new LinkedHashMap<>();
        data.put("id", id);
        return Result.success("修改成功", data);
    }
    //动态列表：userId 为空就是全站动态流，否则只看这个人的动态
    public Result<List<Map<String,Object>>> listDynamic(String userId, int page, int size){
        int s = Math.min(Math.max(size, 1), 50);
        int p = Math.max(page, 1);
        int offset = (p - 1) * s;
        if(userId == null || userId.isBlank()){
            return Result.success(dynamicMapper.selectDynamicFeed(s, offset));
        }
        return Result.success(dynamicMapper.selectDynamicByUser(userId, s, offset));
    }
    public Result<Long> countDynamic(String userId){
        return Result.success(dynamicMapper.countDynamicByUser(userId));
    }

    //动态 @ 他人：非好友也能 @，被艾特者拉黑了发布者就静默跳过（不是整条失败）
    //targetUserIds 用逗号分隔传进来；同一个人重复 @ 由 INSERT IGNORE + 主键兜底
    //返回值直接是 Result<T>：失败走 Result.fail，controller 不再二次包装
    public Result<Map<String,Object>> atUsers(String myid, String fromUserId, String targetUserIds){
        if(myid == null || myid.isBlank() || fromUserId == null || fromUserId.isBlank()){
            return Result.fail("缺少动态 ID 或用户 ID");
        }
        if(dynamicMapper.countOwnDynamic(myid, fromUserId) == 0){
            return Result.fail("只能 @ 自己发布的动态");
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
        Map<String,Object> data = new LinkedHashMap<>();
        data.put("mentions", dynamicMapper.selectMentions(myid));      // 这条动态当前 @ 了谁
        data.put("skipped", skipped);                                 // 被拉黑跳过的人，前端可提示
        return Result.success(ok.isEmpty() ? "没有可 @ 的人" : "已 @ " + ok.size() + " 人", data);
    }

    //这条动态 @ 了谁
    public Result<List<Map<String,Object>>> listMentions(String myid){
        return Result.success(dynamicMapper.selectMentions(myid));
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
