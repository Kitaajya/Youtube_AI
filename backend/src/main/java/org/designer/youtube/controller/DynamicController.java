package org.designer.youtube.controller;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.service.DynamicService;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/dynamic")
public class DynamicController {
    private final DynamicService dynamicService;
    @GetMapping("/dynamic/select/all")
    //查-写-删-修
    public Result<List<Map<String, Object>>> selectDynamic(@RequestParam String id,
                                            @RequestParam String content,
                                            @RequestParam LocalDateTime createTime) {
        return Result.success(dynamicService.selectDynamic(id, content, createTime));
    }
    @PostMapping("/dynamic/write")
    public Result<Map<String,Object>> writeDynamic(@RequestParam String content,@RequestParam String id,@RequestParam String userId){
        return Result.success(dynamicService.writeDynamic(content,id,userId));
    }
    @DeleteMapping("/dynamic/delete")
    public Result<Map<String,Object>> deleteDynamic(@RequestParam String id,@RequestParam LocalDateTime createTime){
        return Result.success(dynamicService.deleteDynamic(id, createTime));
    }
    @PostMapping("/dynamic/edit")
    public Result<Map<String,Object>> editDynamic(@RequestParam String newContent, @RequestParam String id,
                                                  @RequestParam LocalDateTime createTime){
        return Result.success(dynamicService.editDynamic(newContent, id, createTime));
    }

    //动态流：userId 不传=全站动态，「我的动态」传当前用户
    @GetMapping("/dynamic/list")
    public Result<List<Map<String, Object>>> listDynamic(@RequestParam(required = false) String userId,
                                                         @RequestParam(defaultValue = "1") int page,
                                                         @RequestParam(defaultValue = "20") int size) {
        return Result.success(dynamicService.listDynamic(userId, page, size));
    }

    //某人动态总数（左栏统计）
    @GetMapping("/dynamic/count")
    public Result<Long> countDynamic(@RequestParam String userId) {
        return Result.success(dynamicService.countDynamic(userId));
    }

    //动态里 @ 他人：targetUserIds 逗号分隔，可传多个（非好友也能 @，被拉黑的会被跳过）
    //service 已经返回 Result，这里直接返回，不能再套一层 Result.success
    @PostMapping("/dynamic/at")
    public Result<Map<String,Object>> atUsers(@RequestParam String id,
                                              @RequestParam String userId,
                                              @RequestParam(required = false) String targetUserIds) {
        return dynamicService.atUsers(id, userId, targetUserIds);
    }

    //这条动态 @ 了谁
    @GetMapping("/dynamic/at/list")
    public Result<List<Map<String,Object>>> listMentions(@RequestParam String id) {
        return Result.success(dynamicService.listMentions(id));
    }
}