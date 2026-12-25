package org.designer.youtube.service;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.mapper.YoutubeKidsAccessMapper;
import org.designer.youtube.mapper.YoutubeKidsVideoMapper;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * YouTube Kids 模块业务层：基于用户写好的 YoutubeKidsVideoMapper，
 * 提供儿童视频列表、标记、投稿、删除，以及家长解锁密码管理。
 */
@Service
@RequiredArgsConstructor
public class YoutubeKidsVideoService {
    private final YoutubeKidsVideoMapper kidsVideoMapper;
    private final YoutubeKidsAccessMapper kidsAccessMapper;

    /** 查看全部儿童视频，并补 UP 主昵称/头像供前端卡片展示（过滤私密视频） */
    public Result<List<Map<String, Object>>> listKidsVideos(String viewerId) {
        List<Map<String, Object>> rows = kidsVideoMapper.selectKidsVideo();
        List<Map<String, Object>> out = new ArrayList<>();
        Map<String, Map<String, Object>> userCache = new HashMap<>();
        for (Map<String, Object> row : rows) {
            Object pub = row.get("is_public");
            String owner = String.valueOf(row.get("user_id"));
            if (pub != null && ((Number) pub).intValue() == 0
                    && !Objects.equals(owner, viewerId == null ? "" : viewerId)) {
                continue;
            }
            Map<String, Object> item = new LinkedHashMap<>(row);
            Map<String, Object> up = userCache.computeIfAbsent(owner,
                    id -> kidsAccessMapper.selectUploader(id));
            if (up != null) {
                item.putIfAbsent("uploader", up.get("nickname") != null ? String.valueOf(up.get("nickname")) : owner);
                item.put("uploader_avatar", up.get("avatar"));
            } else {
                item.putIfAbsent("uploader", owner);
            }
            out.add(item);
        }
        out.sort((a, b) -> {
            Object ta = a.get("create_time"), tb = b.get("create_time");
            return String.valueOf(tb == null ? "" : tb).compareTo(String.valueOf(ta == null ? "" : ta));
        });
        return Result.success(out);
    }

    /** 直接向 Kids 投稿一条视频（Mapper.addKidsVideo） */
    public Result<Map<String, Object>> addKidsVideo(String userId, String title, String videoPath,
                                                    int isShort, int durationSec, int isVertical,
                                                    int isVipOnly, int isKids) {
        if (userId == null || userId.isBlank() || title == null || title.isBlank()) {
            return Result.fail("缺少 userId 或 title");
        }
        int ok = kidsVideoMapper.addKidsVideo(userId, title, videoPath, isShort,
                durationSec, isVertical, isVipOnly, isKids == 0 ? 1 : isKids);
        return ok > 0 ? Result.success("已添加到 YouTube Kids", Map.of()) : Result.fail("添加失败");
    }

    /** 作者把自己已有的视频设为儿童视频
     * @请参见: <code>Mapper.setKidsOnKnownVideo(userId,videoId)</code>
     * */
    public Result<Void> setKidsOnKnownVideo(String userId, long videoId) {
        if (userId == null || userId.isBlank()) return Result.fail("请先登录");
        int ok = kidsVideoMapper.setKidsOnKnownVideo(userId, videoId);
        return ok > 0
                ? Result.successMessage("已设为儿童视频，该视频将从主站移入 YouTube Kids")
                : Result.fail("设置失败：只能把自己投稿的视频设为儿童视频");
    }

    /** 删除自己投稿的儿童视频（Mapper.deleteKidsVideo） */
    public Result<Void> deleteKidsVideo(String userId, long videoId) {
        if (userId == null || userId.isBlank()) return Result.fail("请先登录");
        int ok = kidsVideoMapper.deleteKidsVideo(videoId, userId);
        return ok > 0 ? Result.successMessage("已删除") : Result.fail("删除失败：只能删除自己投稿的视频");
    }

    /** 家长解锁状态：是否已设置密码 */
    public Result<Map<String, Object>> accessStatus(String userId) {
        Map<String, Object> row = kidsAccessMapper.selectAccess(userId);
        boolean hasPassword = row != null && row.get("password") != null;
        return Result.success(Map.of("hasPassword", hasPassword,
                "username", row == null || row.get("username") == null ? "" : row.get("username")));
    }

    /** 设置或修改家长解锁密码（4~8 位数字，存 kids_video_information.password） */
    public Result<Void> setPassword(String userId, String username, long password) {
        if (userId == null || userId.isBlank()) return Result.fail("请先登录");
        String pwd = String.valueOf(Math.abs(password));
        if (pwd.length() < 4 || pwd.length() > 8) return Result.fail("密码需为 4~8 位数字");
        kidsAccessMapper.upsertAccess(userId,
                username == null || username.isBlank() ? "家长" : username,
                Math.abs(password));
        return Result.successMessage("家长解锁密码已保存");
    }

    /** 校验家长解锁密码 */
    public Result<Boolean> unlock(String userId, long password) {
        Map<String, Object> row = kidsAccessMapper.selectAccess(userId);
        if (row == null || row.get("password") == null) {
            return Result.fail("尚未设置家长解锁密码，请先设置");
        }
        long expected = ((Number) row.get("password")).longValue();
        // 普通账号（未登录）也可用本机设置的 kids 密码：调用方传 kids 账号 user_id 即可
        return expected == password
                ? Result.success("解锁成功", true)
                : Result.fail("密码错误，请重试");
    }

    /**
     * @说明: 根据id搜索Youtube kids视频
     * @see #setKidsOnKnownVideo(String, long)
     *
     * **/
    public Result<List<Map<String,Object>>>selectVideoById(long id) {
        if (kidsVideoMapper.selectVideoById(id).isEmpty()) return Result.fail("视频不存在！");
        return Result.success(kidsVideoMapper.selectVideoById(id));
    }

    /**
     * @说明: 第三方删除Youtube Kids视频，不需要经过视频作者本人同意。本接口将用在DeepSeek AI审核上
     * @see #deleteKidsVideo(String, long)
       @see #selectVideoById(long)
     * @注意: 相较于<code>int deleteKidsVideo(id,userId)</code>，不需要经过<code>userId</code>的筛选
     * **/
    public Result<Map<String,Object>> deleteKidsVideoWithoutAuthor(long id){
        try {
            int k=kidsVideoMapper.deleteKidsVideoWithoutAuthor(id);
            List<Map<String,Object>> isVideoExist=kidsVideoMapper.selectVideoById(id);
            if(isVideoExist.isEmpty()) return Result.fail("视频不存在!");
            if(k==1) return Result.success("删除成功！",Map.of("id",id));
            return Result.fail("删除失败！");
        }catch (DuplicateKeyException esq){
            return Result.fail("重复删除无效！");
        }
    }
}
