package org.designer.youtube.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.designer.youtube.RandomlyCreateID;
import org.designer.youtube.common.Result;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * 游戏中心文件上传：封面图、宣传视频、游戏包。
 *
 * <p>存放位置与命名：</p>
 * <ul>
 *   <li>封面：{@code video.storage.dir/gcover_<13位随机>.<ext>}，通过 /videos/** 对外访问</li>
 *   <li>视频：{@code video.storage.dir/gvideo_<13位随机>.<ext>}，通过 /videos/** 对外访问</li>
 *   <li>游戏包：{@code game.storage.dir/gpackage_<13位随机>.<ext>}，不做静态映射，
 *       只能经 /api/function/download/game 下载（便于计数与控制访问）</li>
 * </ul>
 * 数据库只存文件名，不存绝对路径；替换文件时旧文件由 deleteStored 清理。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GameFileService {
    private final RandomlyCreateID idGen;

    /** 封面/视频所在目录（已被 /videos/** 映射） */
    @Value("${video.storage.dir}")
    private String mediaDir;

    /** 游戏包所在目录（不对外静态暴露） */
    @Value("${game.storage.dir}")
    private String gameDir;

    /** 封面图允许的格式 */
    private static final String[] IMAGE_EXT = {"jpg", "jpeg", "png", "webp", "gif"};
    /** 宣传视频允许的格式（浏览器 <video> 能播放） */
    private static final String[] VIDEO_EXT = {"mp4", "webm", "mov", "m4v", "ogv", "ogg"};
    /** 游戏包允许的格式：H5 压缩包 / 单文件网页游戏(.html) / PC 安装包 / 安卓包 */
    private static final String[] PACKAGE_EXT = {"zip", "rar", "7z", "exe", "msi", "apk", "html"};

    private static final long COVER_MAX_BYTES = 5L * 1024 * 1024;
    private static final long VIDEO_MAX_BYTES = 2048L * 1024 * 1024;
    private static final long PACKAGE_MAX_BYTES = 2048L * 1024 * 1024;

    // ---------- 对外上传接口 ----------

    /** 上传游戏封面图：落盘到视频目录，返回 coverPath（纯文件名） */
    public Result<Map<String, Object>> uploadCover(MultipartFile file) {
        return saveToDir(file, mediaDir, "gcover_", IMAGE_EXT, COVER_MAX_BYTES,
                "封面图", "coverPath");
    }

    /** 上传游戏宣传视频：落盘到视频目录，返回 videoPath（纯文件名） */
    public Result<Map<String, Object>> uploadVideo(MultipartFile file) {
        return saveToDir(file, mediaDir, "gvideo_", VIDEO_EXT, VIDEO_MAX_BYTES,
                "宣传视频", "videoPath");
    }

    /** 上传游戏包：落盘到游戏包目录，返回 gameFilePath（纯文件名）与 fileSize */
    public Result<Map<String, Object>> uploadPackage(MultipartFile file) {
        Result<Map<String, Object>> r = saveToDir(file, gameDir, "gpackage_", PACKAGE_EXT,
                PACKAGE_MAX_BYTES, "游戏包", "gameFilePath");
        if (!r.isSuccess()) return r;
        Map<String, Object> data = new LinkedHashMap<>(r.getData());
        data.remove("url");   // 游戏包不做静态映射，避免前端误用 /videos/ 地址直接访问
        data.put("fileSize", file.getSize());
        data.put("originalName", safeOriginalName(file.getOriginalFilename()));
        return Result.success("游戏包上传成功", data);
    }

    // ---------- 文件名校验（入库前用） ----------

    public boolean isValidCoverName(String name) {
        return matchesStoredName(name, "gcover_");
    }

    public boolean isValidVideoName(String name) {
        return matchesStoredName(name, "gvideo_");
    }

    public boolean isValidPackageName(String name) {
        return matchesStoredName(name, "gpackage_");
    }

    /** 媒体文件（封面/视频）是否真实存在 */
    public boolean mediaExists(String storedName) {
        if (!matchesStoredName(storedName, "gcover_") && !matchesStoredName(storedName, "gvideo_")) return false;
        Path dir = Paths.get(mediaDir).toAbsolutePath().normalize();
        Path p = dir.resolve(storedName).normalize();
        return p.startsWith(dir) && Files.isRegularFile(p);
    }

    /** 游戏包解析成磁盘路径；文件名非法或文件不存在返回 null */
    public Path packagePath(String storedName) {
        if (!isValidPackageName(storedName)) return null;
        Path dir = Paths.get(gameDir).toAbsolutePath().normalize();
        Path p = dir.resolve(storedName).normalize();
        return p.startsWith(dir) && Files.isRegularFile(p) ? p : null;
    }

    /** 取游戏包扩展名（下载时拼「游戏名.ext」用） */
    public String extensionOfStored(String storedName) {
        return extensionOf(storedName);
    }

    /**
     * 替换文件后清理旧文件。只删前端上传生成的受控文件名，
     * 老数据里如果存的是任意字符串不会被误删。
     */
    public void deleteStored(String storedName) {
        if (storedName == null || storedName.isBlank()) return;
        Path target = null;
        if (matchesStoredName(storedName, "gcover_") || matchesStoredName(storedName, "gvideo_")) {
            Path dir = Paths.get(mediaDir).toAbsolutePath().normalize();
            target = dir.resolve(storedName).normalize();
            if (!target.startsWith(dir)) return;
        } else if (matchesStoredName(storedName, "gpackage_")) {
            Path dir = Paths.get(gameDir).toAbsolutePath().normalize();
            target = dir.resolve(storedName).normalize();
            if (!target.startsWith(dir)) return;
        } else {
            return;
        }
        try {
            if (Files.deleteIfExists(target)) log.info("已清理旧游戏文件：{}", target);
        } catch (IOException e) {
            log.warn("清理旧游戏文件失败（不影响业务）：{}", target, e);
        }
    }

    // ---------- 内部实现 ----------

    private Result<Map<String, Object>> saveToDir(MultipartFile file, String dirPath, String prefix,
                                                  String[] allowedExt, long maxBytes,
                                                  String label, String resultKey) {
        if (file == null || file.isEmpty()) return Result.fail("没有收到" + label);
        if (file.getSize() > maxBytes) {
            return Result.fail(label + "不能超过 " + humanSize(maxBytes));
        }
        String ext = extensionOf(file.getOriginalFilename());
        if (!inArray(ext, allowedExt)) {
            return Result.fail(label + "只支持 " + String.join("/", allowedExt) + " 格式");
        }

        String storedName = prefix + idGen.createId().toLowerCase(Locale.ROOT) + "." + ext;
        Path dir = Paths.get(dirPath).toAbsolutePath().normalize();
        Path target = dir.resolve(storedName).normalize();
        if (!target.startsWith(dir)) return Result.fail("文件名不合法");

        try {
            Files.createDirectories(dir);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            log.error("{}保存失败: {}", label, target, e);
            return Result.fail(label + "保存失败：" + e.getMessage());
        }

        log.info("{}上传成功：{}（{} 字节）", label, target, file.getSize());
        Map<String, Object> data = new LinkedHashMap<>();
        data.put(resultKey, storedName);
        data.put("url", "/videos/" + storedName);
        data.put("size", file.getSize());
        return Result.success(label + "上传成功", data);
    }

    /** 只接受后端生成的文件名：前缀 + 13 位随机小写字母/数字 + .扩展名 */
    private boolean matchesStoredName(String name, String prefix) {
        if (name == null) return false;
        return name.matches("^" + java.util.regex.Pattern.quote(prefix) + "[a-z0-9]{13}\\.[a-z0-9]{1,10}$");
    }

    private boolean inArray(String v, String[] arr) {
        for (String a : arr) if (a.equals(v)) return true;
        return false;
    }

    private String extensionOf(String name) {
        if (name == null) return "";
        String base = name.replace('\\', '/');
        int slash = base.lastIndexOf('/');
        if (slash >= 0) base = base.substring(slash + 1);
        int dot = base.lastIndexOf('.');
        if (dot < 0 || dot == base.length() - 1) return "";
        return base.substring(dot + 1).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    private String safeOriginalName(String name) {
        if (name == null) return "";
        String base = name.replace('\\', '/');
        int slash = base.lastIndexOf('/');
        if (slash >= 0) base = base.substring(slash + 1);
        base = base.replaceAll("[\\r\\n\\t\"]", "").trim();
        if (base.length() > 120) base = base.substring(0, 120);
        return base;
    }

    private String humanSize(long bytes) {
        if (bytes >= 1024L * 1024 * 1024) return (bytes / (1024L * 1024 * 1024)) + "GB";
        if (bytes >= 1024L * 1024) return (bytes / (1024L * 1024)) + "MB";
        return (bytes / 1024) + "KB";
    }
}
