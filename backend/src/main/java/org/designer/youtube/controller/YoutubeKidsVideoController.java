package org.designer.youtube.controller;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.service.YoutubeKidsVideoService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * YouTube Kids 模块 HTTP 入口。
 * 所有儿童视频共用主 video 表，仅以 is_kids=1 区分；本控制器基于 YoutubeKidsVideoMapper。
 */
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/kids")
public class YoutubeKidsVideoController {
    private final YoutubeKidsVideoService youtubeKidsVideoService;

    @GetMapping("/video/list")
    public Result<List<Map<String, Object>>> list(
            @RequestParam(required = false, defaultValue = "") String viewerId) {
        return youtubeKidsVideoService.listKidsVideos(viewerId);
    }

    @PostMapping("/video/add")
    public Result<Map<String, Object>> add(@RequestParam String userId,
                                           @RequestParam String title,
                                           @RequestParam(required = false, defaultValue = "") String videoPath,
                                           @RequestParam(required = false, defaultValue = "0") int isShort,
                                           @RequestParam(required = false, defaultValue = "0") int durationSec,
                                           @RequestParam(required = false, defaultValue = "0") int isVertical,
                                           @RequestParam(required = false, defaultValue = "0") int isVipOnly,
                                           @RequestParam(required = false, defaultValue = "1") int isKids) {
        return youtubeKidsVideoService.addKidsVideo(userId, title, videoPath, isShort, durationSec, isVertical, isVipOnly, isKids);
    }

    /** 作者把自己已有的视频设为儿童视频 */
    @PostMapping("/video/set")
    public Result<Void> setKids(@RequestParam String userId, @RequestParam long videoId) {
        return youtubeKidsVideoService.setKidsOnKnownVideo(userId, videoId);
    }

    /** 删除自己投稿的儿童视频 */
    @PostMapping("/video/delete")
    public Result<Void> delete(@RequestParam String userId, @RequestParam long id) {
        return youtubeKidsVideoService.deleteKidsVideo(userId, id);
    }

    /** 家长解锁密码是否已设置 */
    @GetMapping("/access")
    public Result<Map<String, Object>> access(@RequestParam(required = false, defaultValue = "kids") String userId) {
        return youtubeKidsVideoService.accessStatus(userId);
    }

    /** 设置/修改家长解锁密码 */
    @PostMapping("/access/set")
    public Result<Void> setPassword(@RequestParam(required = false, defaultValue = "kids") String userId,
                                    @RequestParam(required = false, defaultValue = "家长") String username,
                                    @RequestParam long password) {
        return youtubeKidsVideoService.setPassword(userId, username, password);
    }

    /** 校验家长解锁密码 */
    @PostMapping("/access/unlock")
    public Result<Boolean> unlock(@RequestParam(required = false, defaultValue = "kids") String userId,
                                  @RequestParam long password) {
        return youtubeKidsVideoService.unlock(userId, password);
    }

    /**
     * @说明: 根据id搜索Youtube kids视频
     *
     * **/
    @GetMapping("/select/video/id")
    public Result<List<Map<String,Object>>>selectVideoById(@RequestParam long id) {
        return youtubeKidsVideoService.selectVideoById(id);
    }

    /**
     * @说明: 第三方删除Youtube Kids视频，不需要经过视频作者本人同意。本接口将用在DeepSeek AI审核上
       @see #selectVideoById(long)
      * @注意: 相较于<code>int deleteKidsVideo(id,userId)</code>，不需要经过<code>userId</code>的筛选
     * **/
    @DeleteMapping("/delete/video/without/author")
    public Result<Map<String,Object>> deleteKidsVideoWithoutAuthor(@RequestParam long id){
        return youtubeKidsVideoService.deleteKidsVideoWithoutAuthor(id);
    }

}
