package org.designer.youtube.controller;
/**
 * imitate youtube，2026
 * Copyright © 2026 /10/10. All rights reserved.
 *
 * @author: Jya Yijya (Tanmoku Kitaajya),China
 * at website www.github.com/Kitaajya in github
 *
 *
 *
 * 第120行左右的模糊搜索我预埋了sleep，提醒只有交会员才能解除
 *
 * @time: 2026/9/25~2026/10/10
 *
 * @version 1.0
 *
 *
 *
 *
 *
 *
 * 截止2026/11/04/11:59，我自己都不知道怎么改视频屏蔽功能，一屏蔽某人或某些人，他/他们就完全看不到我的所有视频，但这不是我想要的，
 * 我想要的是对于我发布的某个视频或某些视频，拥有对某人或某些人的屏蔽功能，而不是一下子对他/他们屏蔽我所有的视频。这个bug我至今都改不了。
 * 根据DeepSeek的启示，在屏蔽表里添加视频id，否则被屏蔽者会看不到我的所有视频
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
 *
 *
 *
 * **/

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.service.VideoFileService;
import org.designer.youtube.service.VideoService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import reactor.core.publisher.Flux;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * @since 2026/10/11/11:00
 * @author Kitaajya/Conan Doyle
 *
 *
 * **/


@RestController
@RequiredArgsConstructor
@RequestMapping("/api/video")
public class VideoController {
    private final VideoService vs;
    private final VideoFileService vfs;
    private final ChatClient client;
    private final Logger log= LoggerFactory.getLogger(VideoController.class);

    //上传视频文件（文件本体真正传到服务器并落盘，返回可直接播放的 URL）
    //clientDurationSec / clientVertical：浏览器上传前读出的时长与是否竖屏，
    //  供服务器没有 ffprobe、探测失败时兜底判定短视频；读不出来传 -1，-1 表示不参与兜底
    @PostMapping("/upload/file")
    public Result<Map<String, Object>> uploadVideoFile(@RequestParam String userId,
                                                       @RequestParam String title,
                                                       @RequestParam MultipartFile file,
                                                       @RequestParam(defaultValue = "-1") int clientDurationSec,
                                                       @RequestParam(defaultValue = "-1") int clientVertical,
                                                       @RequestParam(defaultValue = "0") int isVipOnly,
                                                       HttpServletRequest request) { // 新增
        return vfs.uploadFile(userId, title, file, clientDurationSec, clientVertical, isVipOnly, request);
    }

    //上传视频（旧方式：只登记服务器上的路径字符串，文件本体不经过服务器）
    @PostMapping("/upload")
    public Result<Map<String, Object>> uploadVideo(@RequestParam String userId,
                                                   @RequestParam String title,
                                                   @RequestParam String videoPath,
                                                   HttpServletRequest request) {
        return vs.uploadVideo(userId, title, videoPath, request);
    }

    //显示视频标题
    @GetMapping("/show/title")
    public Result<List<Map<String, Object>>> selectVideoTitle() {
        return Result.success(vs.selectVideoTitle());
    }

    //查看某人的视频，根据用户id；viewerId=看的人（视频级屏蔽过滤用，不传=不过滤）
    @GetMapping("/select")
    public Result<List<Map<String, Object>>> selectVideo(@RequestParam String userId,
                                                         @RequestParam(required = false, defaultValue = "") String viewerId) {
        return Result.success(vs.selectVideo(userId, viewerId));
    }

    //按照视频标题查询视频
    @GetMapping("/select/video/title")
    public Result<List<Map<String, Object>>> selectVideoByTitle(@RequestParam String title,
                                                               @RequestParam(required = false, defaultValue = "") String viewerId) {
        return Result.success(vs.selectVideoByTitle(title, viewerId));
    }

    // 查全部视频+UP主信息
    @GetMapping("/select/videos/upinfor")
    public Result<List<Map<String, Object>>> selectVideoAndUpInformation(
            @RequestParam(required = false, defaultValue = "") String viewerId) {
        // viewerId 是当前看视频的人，如果没登录就是空
        return Result.success(vs.selectVideoAndUpInformation(viewerId));
    }
    //根据up主的昵称查询他的所有视频
    @GetMapping("/select/videos/upname")
    public Result<List<Map<String, Object>>> selectVideosByUpName(@RequestParam String userId,
                                                                 @RequestParam(required = false, defaultValue = "") String viewerId) {
        return Result.success(vs.selectVideosByUpName(userId, viewerId));
    }

    //首页「未观看」筛选：从全站列表里剔除我已经看过的视频
    @GetMapping("/select/unwatched")
    public Result<List<Map<String, Object>>> selectUnwatchedVideos(@RequestParam String userId) {
        return vs.selectUnwatchedVideos(userId);
    }

    //显示全部视频
    @GetMapping("/select/all/videos")
    public Result<List<Map<String, Object>>> selectAllVideo(@RequestParam(required = false, defaultValue = "") String viewerId) {
        return Result.success(vs.selectAllVideo(viewerId));
    }

    //按视频 ID 查询单个视频详情
    //viewerId=正在看的人：如果这个视频把他屏蔽了，返回空数组，播放页会提示不可见
    @GetMapping("/select/video/single/infor")
    public Result<List<Map<String, Object>>> selectVideoById(@RequestParam long id,
                                                             @RequestParam(required = false, defaultValue = "") String viewerId) {
        return Result.success(vs.selectVideoById(id, viewerId));
    }

    //模糊搜索
    @GetMapping("/select/like")
    public Result<List<Map<String, Object>>> searchVideo(@RequestParam String keyword,
                                                        @RequestParam(required = false, defaultValue = "") String viewerId) throws InterruptedException {
        Thread.sleep(500);
        return Result.success(vs.searchVideo(keyword, viewerId));
    }

    //查询视频存储路径（用于播放/删除）
    @GetMapping("/select/path")
    public Result<List<Map<String, Object>>> selectVideoPathById(@RequestParam long id,
                                                                @RequestParam(required = false, defaultValue = "") String viewerId) {
        return Result.success(vs.selectVideoPathById(id, viewerId));
    }

    //修改自己的视频标题
    @PostMapping("/edit/title")
    public Result<Map<String, Object>> editTitle(@RequestParam String newTitle, @RequestParam long id,
                                                 @RequestParam String userId) {
        return vs.editTitle(newTitle, id, userId);
    }

    //删除自己的视频
    @DeleteMapping("/delete/videos")
    public Result<Map<String, Object>> deleteMyVideo(@RequestParam long id,@RequestParam String userId) {
        return vs.deleteMyVideo(id, userId);
    }
    //***********************************************************评论区模块***********************************************************
    //查看此视频的所有评论，根据id（视频id）
    @GetMapping("/get/all/comments")
    public Result<List<Map<String,Object>>> selectCommentsById(@RequestParam long videoId,@RequestParam(required = false) String userId){
        return Result.success(vs.selectCommentsById(videoId,userId));
    }
    //删除我的评论
    @DeleteMapping("/delete/my/comments")
    public Result<Map<String,Object>>deleteSelfComment(@RequestParam String myUserId,
                                                       @RequestParam long videoId,
                                                       @RequestParam  String commentId){
        return  vs.deleteSelfComment(myUserId, videoId, commentId) ;
    }
    //修改我的评论
    @PostMapping("/edit/my/comments")
    public Result<Map<String,Object>> editSelfComment(@RequestParam String newContent,@RequestParam String commentId,@RequestParam String myUserId) {
        return vs.editSelfComment(newContent, commentId, myUserId);
    }
    //对video_id为videoId的视频增添我的评论（parentId 不传/传 null 表示一级评论）
    @PostMapping("/add/my/comments")
    public Result<Map<String,Object>> addComment(@RequestParam String commentId,@RequestParam long videoId,
                                                 @RequestParam String userId,
                                                 @RequestParam String content,
                                                 @RequestParam(required = false) String parentId,
                                                 HttpServletRequest request) {
        return vs.addComment(commentId, videoId, userId, content, parentId, request);
    }
    /** 上传评论配图：落盘到 video.storage.dir，返回 /videos/cmt_xxx 地址 */
    @PostMapping("/upload/comment/image")
    public Result<Map<String, Object>> uploadCommentImage(@RequestParam("file") MultipartFile file) {
        return vfs.uploadCommentImage(file);
    }
    /** 发送带图片的评论（pictures 为逗号分隔的 /videos/cmt_xxx URL，可为空） */
    @PostMapping("/add/pictures/comments")
    public Result<Map<String, Object>> addPicturesComment(@RequestParam String commentId,
                                                          @RequestParam long videoId,
                                                          @RequestParam String userId,
                                                          @RequestParam(required = false) String content,
                                                          @RequestParam(required = false) String parentId,
                                                          @RequestParam(required = false) String pictures,
                                                          HttpServletRequest request) {
        return vs.sendPictures2VideoComments(commentId, videoId, userId, content, parentId, pictures, request);
    }
    //查某条评论下的全部回复（楼中楼）
    @GetMapping("/select/parent/comments")
    public Result<List<Map<String,Object>>>selectRepliesByParent(@RequestParam String parentId){
        return Result.success(vs.selectRepliesByParent(parentId));
    }
    /**
    显示点赞数 + 我是否赞过
    注意：路径必须是 /select/like/count，不能再用 /select/like，
          否则与上面的模糊搜索接口重名，Spring 启动会抛 Ambiguous mapping
     **/
    @GetMapping("/select/like/count")
    public Result<Map<String,Object>> selectLikeQuantity(@RequestParam long id,
                                                         @RequestParam(required = false) String userId) {
        if (vs.selectVideoById(id, userId == null ? "" : userId).isEmpty()) return Result.fail("视频不存在或已被删除");
        Map<String, Object> data = new HashMap<>();
        data.put("like_count", vs.selectLikeQuantity(id));
        data.put("liked", userId != null && !userId.isBlank() && vs.isLiked(id, userId));
        return Result.success(data);
    }
    //启动点赞
    @PostMapping("/add/like")
    public Result<Map<String,Object>>addLike(@RequestParam long id,@RequestParam String userId) {
        return vs.addLike(id,userId);
    }
    //取消点赞
    @PostMapping("/cancel/like")
    public Result<Map<String,Object>> cancelLike(@RequestParam long id, @RequestParam String userId) {
        return vs.cancelLike(id, userId);
    }
    /**
     * 油币投币：参数 videoId、userId（投币者）、quantity（1-3）。
     * 返回 data：quantity / balance（我的余额）/ video_boost（视频获币）/ my_boost（我已投数量）
     */
    @PostMapping("/boost")
    public Result<Map<String,Object>> sendBoosts(@RequestParam long videoId,
                                                  @RequestParam String userId,
                                                  @RequestParam int quantity) {
        return vs.sendBoosts(videoId, userId, quantity);
    }

    /** 查询投币信息：我的余额、该视频获币数、我已投的数量 */
    @GetMapping("/boost/info")
    public Result<Map<String,Object>> boostInfo(@RequestParam long videoId,
                                                 @RequestParam(required = false) String userId) {
        return vs.getBoostInfo(videoId, userId == null ? "" : userId);
    }

    //播放计数加一（播放页加载时调用一次，返回数据库回读的真实播放量）
    @PostMapping("/add/view")
    public Result<Map<String,Object>> addVideoView(@RequestParam long id) {
        return vs.addVideoView(id);
    }

    /**
     * 收藏夹的一系列操作
     *
     *
     *
     *
     *
     * **/
    //建立收藏夹，不是把视频放进收藏夹里，因为收藏夹还没创建呢！
    @PostMapping("/create/like/format")
    public Result<Map<String,Object>> createLikeFormat(@RequestParam String pList,
                                                       @RequestParam String userId,
                                                       @RequestParam String name,
                                                       @RequestParam String description,
                                                       @RequestParam int isPublic){
        return vs.createLikeFormat(pList, userId, name, description, isPublic);
    }
    //取消收藏
    @DeleteMapping("/delete/like")
    public Result<Map<String,Object>> deleteLike(@RequestParam String pList,
                                                 @RequestParam String userId){
        try{
            //延迟两秒
            Thread.sleep(2000);
        }
        catch (Exception e){
            log.error("休眠线程发生异常!{}",e.getMessage());
        }
        return vs.deleteLike(pList, userId);
    }
    //把视频放进收藏夹
    @PostMapping("/add/to/like")
    public Result<Map<String,Object>> addToLikeList(@RequestParam String pList,
                                                    @RequestParam long videoId){
        return vs.addToLikeList(pList, videoId);
    }
    //从收藏夹移出一个视频（收藏夹保留）
    @DeleteMapping("/remove/from/like")
    public Result<Map<String,Object>> removeFromLikeList(@RequestParam String pList,
                                                         @RequestParam long videoId){
        return vs.removeFromLikeList(pList, videoId);
    }
    //切换收藏夹可见性：isPublic 1=公开 0=私密（只能改自己的收藏夹）
    @PostMapping("/edit/like/format/public")
    public Result<Map<String,Object>> updateLikeFormatPublic(@RequestParam String pList,
                                                             @RequestParam String userId,
                                                             @RequestParam int isPublic){
        return vs.updateLikeFormatPublic(pList, userId, isPublic);
    }
    //收藏夹列表：owner=夹子归属人 viewer=当前访问者 videoId=用于回显"这条视频收进了哪些夹"
    @GetMapping("/select/like/format")
    public Result<List<Map<String,Object>>> selectLikeFormats(@RequestParam String owner,
                                                              @RequestParam String viewer,
                                                              @RequestParam(defaultValue = "0") long videoId){
        return Result.success(vs.selectLikeFormats(owner, viewer, videoId));
    }
    //某个收藏夹里的视频
    @GetMapping("/select/like/format/videos")
    public Result<List<Map<String,Object>>> selectLikeFormatVideos(@RequestParam String pList,
                                                                  @RequestParam(required = false, defaultValue = "") String viewerId){
        return Result.success(vs.selectLikeFormatVideos(pList, viewerId));
    }
    //清空收藏夹
    @DeleteMapping("/clear/list")
    public Result<Map<String,Object>> clearLikeList(@RequestParam String pList){
        return vs.clearLikeList(pList);
    }
    //我的通知列表：最新在前，带触发人昵称头像、摘要、未读标记
    @GetMapping("/notify")
    public Result<List<Map<String,Object>>>selectMyNotifications(@RequestParam String me,
                                                         @RequestParam int size,@RequestParam int offset){
        return Result.success(vs.selectMyNotifications(me, size, offset));
    }
    //写入一条通知
    @PostMapping("/insert/notify")
    public Result<Map<String,Object>>insertNotify(@RequestParam String notifyId,
                                                  @RequestParam String toUser,
                                                  @RequestParam String fromUser,@RequestParam  String type,
                                                  @RequestParam Long videoId, @RequestParam String commentId,
                                                  @RequestParam String contents){
        return vs.insertNotify(notifyId, toUser, fromUser, type, videoId, commentId, contents);
    }
    //查视频作者与标题（点赞/收藏通知要用）
    @PostMapping("/select/owner")
    public Result<Map<String,Object>> selectVideoOwner(@RequestParam long id){
        return vs.selectVideoOwner(id);
    }
    //查某条评论的作者（回复了你的评论->要通知被回复的人，不是视频作者）
    @GetMapping("/select/comment")
    public String selectCommentOwner(@RequestParam String commentId){
        return vs.selectCommentOwner(commentId);
    }
    //消除未读的通知红点：把发给我的所有未读通知标记为已读
    @PostMapping("/notify/read/all")
    public Result<Map<String,Object>> readAndRemoveRedDot(@RequestParam String me){
        return vs.readAndRemoveRedDot(me);
    }

    // 上传/更换视频封面（只能改自己的视频）
    @PostMapping("/upload/cover")
    public Result<Map<String, Object>> uploadCover(@RequestParam long videoId,
                                                   @RequestParam String userId,
                                                   @RequestParam MultipartFile file) {
        return vfs.uploadCover(videoId, userId, file);
    }
    //新增观看历史功能，可查询和删除，此处为查询观看历史，一次查询分200条数据，防止因数据过多而查询变慢
    @GetMapping("/select/history")
    public Result<List<Map<String,Object>>> selectHistory(@RequestParam String userId){
        return vs.selectHistory(userId);
    }
    //上传我看过的视频，自动上传，看过视频后就可以在历史区块里查找此视频
    @PostMapping("/insert/history")
    public Result<Map<String,Object>> insertHistory(@RequestParam String userId,@RequestParam long videoId){
        return vs.insertHistory(userId,videoId);
    }
    //看短视频
    @GetMapping("/select/short")
    public Result<List<Map<String,Object>>>selectShortFeed(@RequestParam(defaultValue ="10") int size,
                                                           @RequestParam(defaultValue = "0") int offset,
                                                           @RequestParam(required = false, defaultValue = "") String viewerId) {
        return vs.selectShortFeed(size, offset, viewerId);
    }
    //给这条视频下的评论点个赞，顺便显示这条评论的点赞数。
    @PostMapping("/add/comment/like")
    public Result<Map<String,Object>> toggleCommentLike(@RequestParam String me,@RequestParam String commentId){
        return vs.toggleCommentLike(me, commentId);
    }
    /**
     * @since 2026/10/27/10:55
     * @author Kitaajya/Conan Doyle
     * @功能  审查视频标题
     * 关于审查视频标题
     *
     *
     * **/
    @PostMapping("/check/video/title")
    public Result<Map<String,Object>> checkTitle(@RequestParam long videoId){
        boolean isPass=vs.checkTitle(videoId);
        if(isPass) return Result.success("视频标题通过审核！",Map.of("video_id",videoId));
        return Result.fail("视频标题不通过！");
    }
    /**
     *
     * 自动检测并删除违规评论**/
    @PostMapping("/delete/auto/prohibited/comment")
    public Result<String> deleteCommentByDeepSeek(@RequestParam long videoId) {
        //现在升级成不用作者本人，DeepSeek就能杀死违规评论了
        //Map<String, Object> owner = vs.selectVideoOwner(videoId);
        //if (owner == null) return Result.fail("视频不存在");
        //if (!userId.equals(String.valueOf(owner.get("user_id")))) {
        //    return Result.fail("无权操作：仅视频作者可审核");
        //}
        return vs.auditAndDeleteComments(this.client,videoId);
    }
    @PostMapping("/select/comments/at_deepseek")
    public Flux<String> detectCommentsIsHaveAtDeepSeek(@RequestParam long videoId){
        return vs.detectCommentsIsHaveAtDeepSeek(this.client,videoId);
    }

    /**
     *   @since  2026/11/02/10:55
     *   @author Kitaajya/Conan Doyle
     *
     *   @功能  获取全站视频热榜 热度算法：播放量 * 0.3 + 点赞量 * 0.7 (通过联表统计点赞数)
     *
     *
     */
    @GetMapping("/select/hot/video")
    public Result<List<Map<String, Object>>>selectHotVideos(@RequestParam(required = false, defaultValue = "") String viewerId){
        return vs.selectHotVideos(viewerId);
    }

    /**
     * 我的某个视频屏蔽某些人（视频级屏蔽）
     * 必传 videoId：只对这个视频生效，不会再让被屏蔽的人看不到我其它视频
     *
     */
    @PostMapping("/obscure/users")
    public Result<Map<String,Object>> obscureMyVideo(@RequestParam String upId,
                                                     @RequestParam long videoId,
                                                     @RequestParam List<String> userIds){
        return vs.obscureMyVideo(upId, videoId, userIds);
    }
    /**
     * 解除屏蔽，批量解除
     * videoId 可选：不传=解除我全部视频里对这些人的屏蔽；传=只解除这个视频下的屏蔽
     * **/
    @PostMapping("/cancel/obscure")
    public Result<Map<String,Object>> cancelShieldBatch(@RequestParam String upId,
                                                        @RequestParam(required = false) Long videoId,
                                                        @RequestParam List<String> userIds){
        return vs.cancelShieldBatch(upId, videoId, userIds);
    }
    /**
     * 查看我屏蔽的人的信息，同时传递我屏蔽的人数
     * @param videoId 可选：不传=我所有视频的屏蔽名单；传=只看这个视频的
     * **/
    @GetMapping("/select/my/obscured/user")
    public Result<List<Map<String,Object>>> selectObscuredUsersInformation(@RequestParam String upId,
                                                                          @RequestParam(required = false) Long videoId){
        log.info("屏蔽的人共有{}",vs.countHowManyPeopleIObscured(upId));
        return vs.selectObscuredUsersInformation(upId, videoId);
    }
    /**
     * @since 2026/11/05/16:57
     * @author Kitaajya/Conan Doyle
     * @功能 禁止某人评论我的视频，但是可以看我的视频。
     * **/
    @PostMapping("/ban/comment")
    public Result<Map<String,Object>> blockUser(@RequestParam String upId,
                                                  @RequestParam String userId){
        return vs.blockUser(upId, userId);
    }
    @PostMapping("/unban/comment")
    public Result<Map<String,Object>> unblockUser(@RequestParam String upId,
                                                  @RequestParam String userId){
        return vs.unblockUser(upId, userId);
    }
    //查询我屏蔽了谁，同时传递我屏蔽的人数
    @GetMapping("/select/my/blocked/users")
    public Result<List<Map<String,Object>>> selectBlockedUsers(@RequestParam String upId) {
        return Result.success(vs.selectBlockedUsers(upId));
    }

    /**
     * 举报视频评论
     *
     * @param commentId 被举报的评论ID
     * @param userId    举报人用户ID
     * @param reason    举报原因，如 porn/abuse/ad/spam/illegal/other
     * @param detail    补充说明，可空，最长 500 字
     * @return 成功/失败结果
     * @since 2026/11/09/09:14
     * @author Conan Doyle
     */
    @PostMapping("/report")
    public Result<Map<String,Object>> report(@RequestParam String commentId,
                                             @RequestParam String userId,
                                             @RequestParam String reason,
                                             @RequestParam(required = false) String detail) {
        return vs.report(commentId, userId, reason, detail);
    }
    /**
     * @说明: DeepSeek 审核被举报的评论：拉待审->批量送审->按结果删/驳回。
     * 只处理 status=0 的举报，已处理过的不会重复送审。
     *
     * @since 2026/11/09/15:31
     * @author Conan Doyle
     *
     */
    @PostMapping("/check/reported/comments")
    public Result<String> checkReportedComments(){
        return vs.checkReportedComments(this.client);
    }

    /**
     * 我举报过的评论（"举报历史"页 / 播放页判断"这条评论我举报过没有"）
     * @param userId  举报人
     * @param videoId 可选，0/不传=我全部的举报；传具体视频 ID=只看这个视频下的
     * @since 2026/11/09/16:40
     **/
    @GetMapping("/select/my/reports")
    public Result<List<Map<String,Object>>> selectMyReports(@RequestParam String userId,
                                                            @RequestParam(required = false, defaultValue = "0") long videoId) {
        return Result.success(vs.selectMyReports(userId, videoId));
    }
    /**
     * 发表视频评论，支持纯文字 / 纯表情 / 文字 + 单个表情。
     * @since 2026/11/14/23:55
     * <p>只有 commentId / videoId / userId 必填，其余均可选：
     * <ul>
     *   <li>{@code content}：评论文字，纯表情评论可不传（后端按空串入库）；</li>
     *   <li>{@code parentId}：父评论 ID，一级评论不传或传 null；<b>不要传空串</b>（parent_id 有外键）；</li>
     *   <li>{@code commentType}：保留兼容参数，实际由服务端推导 text / emoji / text_emoji；</li>
     *   <li>{@code emojiId}：表情 ID，不传即纯文字评论；</li>
     *   <li>{@code emojiOwner}：{@code official}=官方库 emoji_item，{@code user}=我的表情 user_emoji，
     *       是<b>来源库标记</b>而不是用户 ID；不传时服务端自动探测。</li>
     * </ul>
     */
    @PostMapping("/add/comment/emoji")
    public Result<Map<String,Object>> addCommentWithEmoji(@RequestParam String commentId,
                                                          @RequestParam long videoId,
                                                          @RequestParam String userId,
                                                          @RequestParam(required = false) String content,
                                                          @RequestParam(required = false) String parentId,
                                                          @RequestParam(required = false) String commentType,
                                                          @RequestParam(required = false) String emojiId,
                                                          @RequestParam(required = false) String emojiOwner,
                                                          HttpServletRequest request){
        return vs.addCommentWithEmoji(commentId, videoId, userId, content, parentId, commentType, emojiId, emojiOwner, request);
    }

    /**
     * <h1>视频的隐私性设置</h1>
     * @author Conan Doyle
     * @since 2026/12/09/17:01
     *
     * @功能: 把视频设置成隐私，仅自己可见。
     * @param videoId
     * @param userId
     * @return 1 公开视频；0，隐藏视频，其他人看不见
     * 注意：默认isPublic==1。如果上传视频时想要把此视频设置成隐私，可以在上传视频的页面下方勾选“仅自己可见选项”，这个选项默认是不勾选的。
     * 如果上传视频结束后用户想要把视频设置成隐私，仅自己可见，可以在视频下方的三个竖线（设置里）勾选“仅自己可见”
     * **/
    @PostMapping("/set/video/private")
    public Result<Map<String,Object>> setVideoPrivate(@RequestParam long videoId,@RequestParam String userId){
        return vs.setVideoPrivate(videoId, userId);
    }

    /** 视频转文字 + DeepSeek 审核（流式：先输出转写文字，再输出审核结论） */
    @GetMapping("/words")
    public Flux<String> videosGetWords(@RequestParam long videoId){
        return vs.videosGetWords(videoId);
    }

    /** 读取视频 AI 摘要（读取缓存，不触发生成） */
    @GetMapping("/ai/summary")
    public Result<Map<String,Object>> selectAISummary(@RequestParam long videoId){
        return vs.selectAISummary(videoId);
    }

    /** 调DeepSeek生成视频AI摘要并写入video_ai_summary */
    @GetMapping("/ai/summary/generate")
    public Result<Map<String,Object>> generateAISummary(@RequestParam long videoId){
        return vs.generateAISummary(videoId);
    }

    /**
     * @since 2026/12/31/09:45
     * @author Conan Doyle
     * @说明: 在评论区中发送图片，图片数量>=0。
     *        多张图片的 URL 用英文逗号拼成 pictures 传入，由 Service 统一校验；
     *        comment_type 由 Service 推导：image（纯图）/ text_image（图文）/ text（无图）。
     *        parent_id 有外键，一级评论必须传 null，不能传空串。
     */
    @PostMapping("/send/comment/picture")
    public Result<Map<String,Object>> sendPictures2VideoComments(@RequestParam String commentId,@RequestParam long videoId,
                                                                 @RequestParam String userId,@RequestParam String content,
                                                                 @RequestParam String parentId,@RequestParam String commentType,
                                                                 @RequestParam String pictures,@RequestParam String ipLocation){
        return vs.sendPictures2VideoComments(commentId,videoId,userId,content,parentId,commentType,pictures,ipLocation);
    }
}
