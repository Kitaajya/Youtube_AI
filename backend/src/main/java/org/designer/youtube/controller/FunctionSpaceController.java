package org.designer.youtube.controller;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.service.FunctionSpaceService;
import org.designer.youtube.service.GameFileService;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;


/**
 * <h5>本功能将实现游戏中心、游戏中心、课堂、Youtube音乐这三大功能，如果后续有其他功能需要添加我会尽力实现</h5>
 * @since 2026/12/17
 * @author Conan Doyle
 * **/
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/function")
public class FunctionSpaceController {
    private final FunctionSpaceService functionSpaceService;
    private final GameFileService gameFileService;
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
     * }</pre>
     * **/
    //上传游戏封面图：先上传拿到 coverPath，再传给 add/game 或 edit/game/files
    @PostMapping("/upload/cover")
    public Result<Map<String,Object>> uploadCover(@RequestParam("file") MultipartFile file) {
        return gameFileService.uploadCover(file);
    }
    //上传游戏宣传视频：先上传拿到 videoPath
    @PostMapping("/upload/video")
    public Result<Map<String,Object>> uploadVideo(@RequestParam("file") MultipartFile file) {
        return gameFileService.uploadVideo(file);
    }
    //上传游戏包：先上传拿到 gameFilePath，文件落在 game.storage.dir，只能经 /download/game 下载
    @PostMapping("/upload/package")
    public Result<Map<String,Object>> uploadPackage(@RequestParam("file") MultipartFile file) {
        return gameFileService.uploadPackage(file);
    }
    //添加游戏（可选带封面图/宣传视频/游戏包/版本号）
    @PostMapping("/add/game")
    public Result<Map<String,Object>> addGame(@RequestParam String gameName,
                                              @RequestParam String gameIntroduction,
                                              @RequestParam(required = false) String coverPath,
                                              @RequestParam(required = false) String videoPath,
                                              @RequestParam(required = false) String gameFilePath,
                                              @RequestParam(required = false) String version){
        return functionSpaceService.addGame(gameName, gameIntroduction, coverPath, videoPath, gameFilePath, version);
    }
    //更新已有游戏的封面/视频/游戏包/版本（传了哪个字段就更新哪个；旧文件自动清理）
    @PostMapping("/edit/game/files")
    public Result<Map<String,Object>> editGameFiles(@RequestParam long gameId,
                                                    @RequestParam(required = false) String coverPath,
                                                    @RequestParam(required = false) String videoPath,
                                                    @RequestParam(required = false) String gameFilePath,
                                                    @RequestParam(required = false) String version) {
        return functionSpaceService.editGameFiles(gameId, coverPath, videoPath, gameFilePath, version);
    }
    //上架游戏
    @PostMapping("/success/is_public")
    public Result<Map<String,Object>> successGame(@RequestParam long gameId) {
        return functionSpaceService.successGame(gameId);
    }
    //下架游戏
    @PostMapping("/fail/is_public")
    public Result<Map<String,Object>> failGame(@RequestParam long gameId){
        return functionSpaceService.failGame(gameId);
    }
    //修改游戏名
    @PostMapping("/edit/game/name")
    public Result<Map<String,Object>> editGameName(@RequestParam String newGameName,@RequestParam long gameId){
        return functionSpaceService.editGameName(newGameName, gameId);
    }
    //修改游戏简介
    @PostMapping("/edit/game/introduction")
    public Result<Map<String,Object>>editGameIntroduction(@RequestParam long gameId,@RequestParam String gameIntroduction) {
        return functionSpaceService.editGameIntroduction(gameId,gameIntroduction);
    }
    //查看游戏，不局限于自己的，其他游戏也可以看，任何人都可以通过此接口查看游戏情况
    @GetMapping("/select/games")
    public Result<List<Map<String,Object>>>selectGames(){
        return functionSpaceService.selectGames();
    }
    //功能空间管理用：全部游戏（含未上架的），方便刚添加的游戏直接上架/编辑
    @GetMapping("/select/all/games")
    public Result<List<Map<String,Object>>>selectAllGames(){
        return functionSpaceService.selectAllGames();
    }
    /**
     * <h5>注意：以上接口除了<code>selectGames()</code>是面向所有人的接口外，其他全是是专门给游戏创作者发布的，非游戏创作者只能通过算法答题并通关才能成为游戏创作者</h5>
     * 以下接口面向非游戏创作者的普通大众，主要包括评分，评论，下载游戏等。如果遇到需要添加的功能，我会尽力添加。
     * **/
    //下载游戏信息 + 计数（返回 downloadUrl，前端据此触发真实文件下载）
    @GetMapping("/select/game")
    public Result<Map<String,Object>>downloadGame(@RequestParam long gameId) {
        return functionSpaceService.downloadGame(gameId);
    }
    //真实下载游戏包（流式附件），不计数；计数在 /select/game 里完成
    @GetMapping("/download/game")
    public ResponseEntity<?> downloadGameFile(@RequestParam long gameId) {
        Result<Map<String,Object>> r = functionSpaceService.prepareDownload(gameId);
        if (!r.isSuccess()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(r);
        }
        Map<String,Object> d = r.getData();
        Path path = (Path) d.get("packagePath");
        String storedName = String.valueOf(d.get("gameFilePath"));
        String ext = gameFileService.extensionOfStored(storedName);
        String baseName = String.valueOf(d.get("gameName")).replaceAll("[\\\\/:*?\"<>|\\r\\n]", "_").trim();
        if (baseName.isEmpty()) baseName = "game_" + gameId;
        String downloadName = ext.isEmpty() ? baseName : baseName + "." + ext;
        ContentDisposition cd = ContentDisposition.attachment()
                .filename(downloadName, StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .contentLength(path.toFile().length())
                .header(HttpHeaders.CONTENT_DISPOSITION, cd.toString())
                .body(new FileSystemResource(path));
    }
    //在线试玩网页游戏（.html/.htm 游戏包，例如游戏工坊导出的单文件作品）：不计数，内联输出
    //CSP sandbox 响应头让它在不透明源里运行：脚本/画布正常，但读不到本站 Cookie/存储、也调不动本站接口
    @GetMapping("/play/game")
    public ResponseEntity<?> playGame(@RequestParam long gameId) {
        Result<Map<String,Object>> r = functionSpaceService.preparePlay(gameId);
        if (!r.isSuccess()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(r);
        }
        Map<String,Object> d = r.getData();
        Path path = (Path) d.get("packagePath");
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "html", StandardCharsets.UTF_8))
                .contentLength(path.toFile().length())
                .header("Content-Security-Policy", "sandbox allow-scripts allow-pointer-lock allow-modals allow-popups")
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(new FileSystemResource(path));
    }

    //举报游戏（面向所有登录用户）：写入举报表后由 DeepSeek 异步审核游戏源码，违规则下架，不阻塞前端
    @PostMapping("/report/game")
    public Result<Map<String,Object>> reportGame(@RequestParam long gameId) {
        return functionSpaceService.userReportGame(gameId);
    }
}

