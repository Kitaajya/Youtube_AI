package org.designer.youtube.service;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.mapper.FunctionSpaceMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * <h5>本功能将实现游戏中心、游戏中心、课堂、Youtube音乐这三大功能，如果后续有其他功能需要添加我会尽力实现</h5>
 * @since 2026/12/17
 * @author Conan Doyle
 * **/

@Service
@RequiredArgsConstructor

public class FunctionSpaceService {
    private final int GAME_NAME_MAX_SIZE=50;
    private final int GAME_INTRODUCTION_MAX_SIZE =10000;
    private final int VERSION_MAX_SIZE = 30;
    private final FunctionSpaceMapper functionSpaceMapper;
    private final GameFileService gameFileService;
    private final GameAuditService gameAuditService;
    /**
     * <h1>游戏中心区(GameCenter)</h1>
     * @功能: 主要实现添加游戏、下架游戏（软下架）、修改游戏名、添加与编辑游戏介绍、决定是否上架、查看评分等功能。
     *      更主要的，后续我会提供游戏区域供创作者发表到里面以便游客在线游玩。
     * @since 2026/12/17/13:38
     * @author Conan Doyle
     *
     * <p>具体数据库表实现</p>
     * <pre>{@code
     * CREATE TABLE IF NOT EXISTS game_center
     * (
     *     game_id           BIGINT PRIMARY KEY AUTO_INCREMENT,
     *     game_name         VARCHAR(50),
     *     is_public         tinyint,                            -- 是否上架，如果is_public==0,就是未上架，反之等于1就是上架
     *     game_introduction TEXT,                               -- 游戏介绍
     *     create_time       DATETIME DEFAULT CURRENT_TIMESTAMP, -- 上架日期
     *     score INT                                             -- 评分，一共五颗星，一颗星一分，score范围∈[0,5]
     * );
     *
     * ALTER TABLE game_center ADD COLUMN upload_count BIGINT DEFAULT 0;
     *
     * -- 上传游戏：封面/视频/游戏包/版本（见 sql/11_game_center.sql、sql/13_game_upload.sql）
     * ALTER TABLE game_center
     *     ADD COLUMN cover_path     VARCHAR(500),
     *     ADD COLUMN video_path     VARCHAR(500),
     *     ADD COLUMN game_file_path VARCHAR(500),
     *     ADD COLUMN file_size      BIGINT,
     *     ADD COLUMN version        VARCHAR(30) DEFAULT '1.0.0';
     *
     * }</pre>
     * **/

    //添加游戏（可选带封面图/宣传视频/游戏包/版本号；文件先经 /api/function/upload/* 上传拿到文件名）
    @Transactional
    public Result<Map<String, Object>> addGame(String gameName, String gameIntroduction,
                                               String coverPath, String videoPath,
                                               String gameFilePath, String version){
        if(gameName == null || gameName.trim().isEmpty()) return Result.fail("游戏名不能为空！");
        gameName = gameName.trim();
        if(gameIntroduction == null || gameIntroduction.trim().isEmpty()) return Result.fail("游戏简介不能为空！");
        if(gameName.length()>GAME_NAME_MAX_SIZE) return Result.fail("游戏名过长！");
        if(gameIntroduction.length()> GAME_INTRODUCTION_MAX_SIZE) return Result.fail("游戏简介过长！");

        String cover = blankToNull(coverPath);
        if (cover != null) {
            if (!gameFileService.isValidCoverName(cover)) return Result.fail("封面图文件名不合法，请重新上传！");
            if (!gameFileService.mediaExists(cover)) return Result.fail("封面图文件不存在，请重新上传！");
        }
        String video = blankToNull(videoPath);
        if (video != null) {
            if (!gameFileService.isValidVideoName(video)) return Result.fail("宣传视频文件名不合法，请重新上传！");
            if (!gameFileService.mediaExists(video)) return Result.fail("宣传视频文件不存在，请重新上传！");
        }
        String pkg = blankToNull(gameFilePath);
        Long fileSize = null;
        if (pkg != null) {
            if (!gameFileService.isValidPackageName(pkg)) return Result.fail("游戏包文件名不合法，请重新上传！");
            Path p = gameFileService.packagePath(pkg);
            if (p == null) return Result.fail("游戏包文件不存在，请重新上传！");
            try {
                fileSize = Files.size(p);
            } catch (IOException e) {
                return Result.fail("读取游戏包大小失败！");
            }
        }
        version = (version == null || version.trim().isEmpty()) ? "1.0.0" : version.trim();
        if (version.length() > VERSION_MAX_SIZE) return Result.fail("版本号过长！");

        int k=functionSpaceMapper.addGame(gameName, gameIntroduction, cover, video, pkg, fileSize, version);
        // @Transactional 保证和 INSERT 同一条连接，LAST_INSERT_ID() 能拿到刚生成的自增 gameId，
        // 否则前端拿不到 gameId，无法给新游戏点上架。
        if(k==1) {
            long gameId = functionSpaceMapper.lastInsertId();
            Map<String,Object> data = new LinkedHashMap<>();
            data.put("gameId", gameId);
            data.put("gameName", gameName);
            data.put("gameIntroduction", gameIntroduction);
            data.put("coverPath", cover);
            data.put("videoPath", video);
            data.put("gameFilePath", pkg);
            data.put("fileSize", fileSize);
            data.put("version", version);
            return Result.success("添加成功", data);
        }
        return Result.fail("上传失败！");
    }

    //更新游戏资料文件：传了哪些就更新哪些（封面/宣传视频/游戏包/版本号），并清理被替换的旧文件
    @Transactional
    public Result<Map<String,Object>> editGameFiles(long gameId, String coverPath, String videoPath,
                                                    String gameFilePath, String version) {
        Map<String,Object> row = functionSpaceMapper.selectGameRow(gameId);
        if (row == null || row.isEmpty()) return Result.fail("游戏不存在！");

        String newCover = blankToNull(coverPath);
        if (newCover != null) {
            if (!gameFileService.isValidCoverName(newCover)) return Result.fail("封面图文件名不合法，请重新上传！");
            if (!gameFileService.mediaExists(newCover)) return Result.fail("封面图文件不存在，请重新上传！");
        }
        String newVideo = blankToNull(videoPath);
        if (newVideo != null) {
            if (!gameFileService.isValidVideoName(newVideo)) return Result.fail("宣传视频文件名不合法，请重新上传！");
            if (!gameFileService.mediaExists(newVideo)) return Result.fail("宣传视频文件不存在，请重新上传！");
        }
        String newPkg = blankToNull(gameFilePath);
        Long newSize = null;
        if (newPkg != null) {
            if (!gameFileService.isValidPackageName(newPkg)) return Result.fail("游戏包文件名不合法，请重新上传！");
            Path p = gameFileService.packagePath(newPkg);
            if (p == null) return Result.fail("游戏包文件不存在，请重新上传！");
            try {
                newSize = Files.size(p);
            } catch (IOException e) {
                return Result.fail("读取游戏包大小失败！");
            }
        }
        String newVersion = version == null ? null : version.trim();
        if (newVersion != null) {
            if (newVersion.isEmpty()) return Result.fail("版本号不能为空！");
            if (newVersion.length() > VERSION_MAX_SIZE) return Result.fail("版本号过长！");
        }
        if (newCover == null && newVideo == null && newPkg == null && newVersion == null) {
            return Result.fail("没有要更新的内容！");
        }

        String oldCover = str(row.get("cover_path"));
        String oldVideo = str(row.get("video_path"));
        String oldPkg = str(row.get("game_file_path"));

        if (newCover != null) functionSpaceMapper.updateCoverPath(gameId, newCover);
        if (newVideo != null) functionSpaceMapper.updateVideoPath(gameId, newVideo);
        if (newPkg != null) functionSpaceMapper.updateGameFile(gameId, newPkg, newSize);
        if (newVersion != null) functionSpaceMapper.updateVersion(gameId, newVersion);

        // 入库成功后清理被替换掉的旧文件（只清理后端生成的文件名）
        if (newCover != null && !newCover.equals(oldCover)) gameFileService.deleteStored(oldCover);
        if (newVideo != null && !newVideo.equals(oldVideo)) gameFileService.deleteStored(oldVideo);
        if (newPkg != null && !newPkg.equals(oldPkg)) gameFileService.deleteStored(oldPkg);

        Map<String,Object> data = new LinkedHashMap<>();
        data.put("gameId", gameId);
        data.put("coverPath", newCover != null ? newCover : oldCover);
        data.put("videoPath", newVideo != null ? newVideo : oldVideo);
        data.put("gameFilePath", newPkg != null ? newPkg : oldPkg);
        data.put("fileSize", newPkg != null ? newSize : row.get("file_size"));
        data.put("version", newVersion != null ? newVersion : row.get("version"));
        return Result.success("更新成功！", data);
    }

    //上架游戏
    @Transactional
    public Result<Map<String,Object>> successGame(long gameId){
        int k=functionSpaceMapper.successGame(gameId);
        if(k==1) return Result.success("上架成功！",Map.of("gameId",gameId));
        return Result.fail("请重新上架！");
    }
    //下架游戏
    @Transactional
    public Result<Map<String,Object>> failGame(long gameId){
        int k= functionSpaceMapper.failGame(gameId);
        if(k==1) return Result.success("下架成功！",Map.of("gameId",gameId));
        return Result.fail("请重新下架！");
    }
    //修改游戏名
    public Result<Map<String,Object>> editGameName(String newGameName,long gameId){
        if(newGameName.isEmpty()) return Result.fail("游戏名不得为空！");
        if(newGameName.length()>GAME_NAME_MAX_SIZE) return Result.fail("游戏名不宜过长！");
        int k=functionSpaceMapper.editGameName(newGameName, gameId);
        if(k==1) return Result.success("修改成功！",Map.of("newGameName",newGameName,"gameId",gameId));
        return Result.fail("修改失败！");
    }
    //修改游戏介绍，此接口也可以直接当做添加游戏介绍的功能，Update注解不影响原游戏介绍是否有值
    public Result<Map<String,Object>>editGameIntroduction(long gameId,String gameIntroduction){
        if(gameIntroduction.isEmpty()) return Result.fail("游戏介绍不得为空！");
        if(gameIntroduction.length()>GAME_INTRODUCTION_MAX_SIZE) return Result.fail("游戏介绍过长！");
        int k=functionSpaceMapper.editGameIntroduction(gameId, gameIntroduction);
        if(k==1) return Result.success("修改成功！",Map.of("gameId",gameId,"gameIntroduction",gameIntroduction));
        return Result.fail("请重新修改！");
    }
    //查看游戏，不局限于自己的，其他游戏也可以看，任何人都可以通过此接口查看游戏情况
    public Result<List<Map<String,Object>>>selectGames(){
        return Result.success(functionSpaceMapper.selectGames());
    }
    //功能空间管理用：全部游戏（含未上架），前端管理页据此展示并上架/下架
    public Result<List<Map<String,Object>>>selectAllGames(){
        return Result.success(functionSpaceMapper.selectAllGames());
    }
    /**
     * <h5>注意：以上接口除了<code>selectGames()</code>是面向所有人的接口外，其他全是是专门给游戏创作者发布的，非游戏创作者只能通过算法答题并通关才能成为游戏创作者</h5>
     * 以下接口面向非游戏创作者的普通大众，主要包括评分，评论，下载游戏等。如果遇到需要添加的功能，我会尽力添加。
     * **/
    //下载游戏（计数 + 返回下载地址）：/api/function/select/game
    @Transactional
    public Result<Map<String,Object>>downloadGame(long gameId){
        Result<Map<String,Object>> prepared = prepareDownload(gameId);
        if (!prepared.isSuccess()) return prepared;
        Map<String,Object> info = prepared.getData();
        int k = functionSpaceMapper.downloadGame(gameId);
        if (k != 1) return Result.fail("下载失败，请确认游戏已上架！");
        Map<String,Object> data = new LinkedHashMap<>();
        data.put("gameId", gameId);
        data.put("gameName", info.get("gameName"));
        data.put("gameFilePath", info.get("gameFilePath"));
        data.put("fileSize", info.get("fileSize"));
        data.put("version", info.get("version"));
        data.put("downloadUrl", "/api/function/download/game?gameId=" + gameId);
        return Result.success("开始下载", data);
    }

    //下载前校验（不计数）：返回 packagePath 供 Controller 流式输出文件
    public Result<Map<String,Object>> prepareDownload(long gameId) {
        Map<String,Object> row = functionSpaceMapper.selectGameRow(gameId);
        if (row == null || row.isEmpty()) return Result.fail("游戏不存在！");
        if (!isOne(row.get("is_public"))) return Result.fail("游戏未上架，暂不能下载！");
        String file = blankToNull(str(row.get("game_file_path")));
        if (file == null) return Result.fail("该游戏暂未上传游戏包！");
        Path p = gameFileService.packagePath(file);
        if (p == null) return Result.fail("游戏包文件缺失，请联系管理员！");
        Map<String,Object> data = new LinkedHashMap<>();
        data.put("packagePath", p);
        data.put("gameName", str(row.get("game_name")));
        data.put("gameFilePath", file);
        data.put("fileSize", row.get("file_size"));
        data.put("version", row.get("version"));
        return Result.success(data);
    }

    // 在线试玩（不计数）：仅网页游戏（.html/.htm）可直接在浏览器内运行，其余类型提示下载后运行
    public Result<Map<String,Object>> preparePlay(long gameId) {
        Result<Map<String,Object>> prepared = prepareDownload(gameId);
        if (!prepared.isSuccess()) return prepared;
        Map<String,Object> info = prepared.getData();
        String ext = gameFileService.extensionOfStored(str(info.get("gameFilePath")));
        if (!"html".equals(ext) && !"htm".equals(ext)) {
            return Result.fail("该游戏不是网页游戏，请下载后运行！");
        }
        return Result.success(info);
    }

    // ---------- 小工具 ----------
    private String blankToNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
    private String str(Object o) {
        return o == null ? null : String.valueOf(o);
    }
    /** tinyint 在不同驱动映射下可能是 Integer / Boolean / String，统一判断是否等于 1 */
    private boolean isOne(Object v) {
        if (v instanceof Boolean b) return b;
        if (v instanceof Number n) return n.intValue() == 1;
        return v != null && ("1".equals(String.valueOf(v).trim()) || "true".equalsIgnoreCase(String.valueOf(v).trim()));
    }
    /**
     * @说明: 举报功能，本模块将实现用户自发举报功能与DeepSeek应激查询功能。用户觉得某个游戏触发黄赌毒等相关内容时，可以点击旁边的举报键，
     * DeepSeek会应激遍历此游戏的代码，如果确实违规了，就执行
     * <pre>{@code
     *    UPDATE game_center
     *       SET is_public=0 WHERE game_id=#{gameId}
     * }</pre>
     * 举报表：
     * <pre>{@code
     * create table report_game(
     *     game_id bigint not null comment '游戏ID（对应 game_center.game_id）' primary key,
     *     create_time DATETIME DEFAULT CURRENT_TIMESTAMP
     * );
     * }</pre>
     * 使之退回，责令创作者规范
     * @接口: 用户举报，DeepSeek巡查，DeepSeek判断是否该下架。以上接口我将按照此顺序写代码
     * @since 2026/12/21/17:36
     * @author Conan Doyle
     * @注意: 不存在所谓的<code>game_id</code>不在game_center表里，因为一切都是前端操作，前端不会给你一个不存在的游戏id。不存在的东西怎么可能会出现在前端页面上呢？
     * **/
    //用户举报游戏：写入举报表后立即把审核任务丢到线程池，不阻塞用户
    @Transactional
    public Result<Map<String,Object>>userReportGame(long gameId){
        if(functionSpaceMapper.userReportGame(gameId)==1){
            gameAuditService.auditAsync(gameId);
            return Result.success("举报成功，已提交内容审核！",Map.of("gameId",gameId));
        }
        return Result.fail("举报失败或该游戏已被举报！");
    }
}
