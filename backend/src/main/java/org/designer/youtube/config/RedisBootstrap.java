package org.designer.youtube.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.io.InputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;
import java.util.concurrent.TimeUnit;

/**
 * 启动后端（也就是打开网站）前，确保本机 Redis 已运行。
 *
 * <p>无需再手动双击 Redis 的 start.bat：只要 127.0.0.1:6379 不通，
 * 就静默拉起 E 盘上的 redis-server.exe（无黑框、日志与数据都在 E 盘）。
 * 已运行时不做任何操作，可重复调用。
 */
public final class RedisBootstrap {
    private static final Logger log = LoggerFactory.getLogger(RedisBootstrap.class);

    private static final String DEFAULT_SCRIPT =
            "E:/2026IDEAJava/Youtube/desktop/edge-app/start-redis.ps1";
    private static final String DEFAULT_EXE =
            "E:/Redis/Redis-8.10.2-Windows-x64-msys2/redis-server.exe";
    private static final String DEFAULT_CONF =
            "E:/Redis/Redis-8.10.2-Windows-x64-msys2/redis.conf";
    private static final String DEFAULT_LOG =
            "E:/2026IDEAJava/Youtube/desktop/edge-app/redis.log";

    private RedisBootstrap() {}

    public static void ensureRunning() {
        Properties props = loadProperties();
        if (!"true".equalsIgnoreCase(props.getProperty("app.redis.auto-start", "true").trim())) {
            return;
        }
        int port = parseInt(props.getProperty("spring.data.redis.port"), 6379);
        if (isPortOpen(port)) {
            log.info("[RedisBootstrap] Redis 已在 127.0.0.1:{} 运行，无需启动", port);
            return;
        }

        log.info("[RedisBootstrap] 未检测到 Redis，正在静默启动 E 盘本地 Redis (端口 {}) ...", port);
        boolean started = false;
        try {
            String script = props.getProperty("app.redis.start-script", DEFAULT_SCRIPT).trim();
            if (!script.isEmpty() && Files.isRegularFile(Path.of(script))) {
                started = startViaScript(script, port);
            }
            if (!started) {
                started = startDirect(props, port);
            }
        } catch (Exception e) {
            log.warn("[RedisBootstrap] 自动启动 Redis 时出错（不影响后端启动）: {}", e.toString());
        }
        if (started) {
            log.info("[RedisBootstrap] Redis 已就绪：127.0.0.1:{}", port);
        } else {
            log.warn("[RedisBootstrap] Redis 自动启动失败，请检查 E:/Redis 与 desktop/edge-app/redis.log");
        }
    }

    /** 通过无窗口 PowerShell 包装脚本启动，确保完全不弹控制台窗口。 */
    private static boolean startViaScript(String script, int port) throws IOException, InterruptedException {
        String winDir = System.getenv("SystemRoot");
        if (winDir == null) {
            winDir = "C:\\Windows";
        }
        String ps = winDir + "\\System32\\WindowsPowerShell\\v1.0\\powershell.exe";
        if (!Files.isRegularFile(Path.of(ps))) {
            return false;
        }
        Process p = new ProcessBuilder(ps,
                "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden",
                "-ExecutionPolicy", "Bypass", "-File", script)
                .directory(Path.of(script).getParent().toFile())
                .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                .redirectError(ProcessBuilder.Redirect.DISCARD)
                .start();
        return p.waitFor(20, TimeUnit.SECONDS) && p.exitValue() == 0 && isPortOpen(port);
    }

    /** 兜底：直接启动 redis-server.exe，输出重定向到 E 盘日志。 */
    private static boolean startDirect(Properties props, int port) throws IOException, InterruptedException {
        String exe = props.getProperty("app.redis.executable", DEFAULT_EXE).trim().replace('/', '\\');
        String conf = props.getProperty("app.redis.conf", DEFAULT_CONF).trim().replace('/', '\\');
        String logPath = props.getProperty("app.redis.log", DEFAULT_LOG).trim().replace('/', '\\');
        if (!Files.isRegularFile(Path.of(exe))) {
            return false;
        }
        String dir = Path.of(exe).getParent().toString();
        new ProcessBuilder(exe, conf, "--logfile", logPath, "--dir", dir)
                .directory(Path.of(dir).toFile())
                .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                .redirectError(ProcessBuilder.Redirect.DISCARD)
                .start();
        return waitForPort(port, 12000);
    }

    private static boolean waitForPort(int port, long timeoutMs) throws InterruptedException {
        long end = System.currentTimeMillis() + timeoutMs;
        while (System.currentTimeMillis() < end) {
            if (isPortOpen(port)) {
                return true;
            }
            Thread.sleep(300);
        }
        return isPortOpen(port);
    }

    private static boolean isPortOpen(int port) {
        try (Socket s = new Socket()) {
            s.connect(new InetSocketAddress("127.0.0.1", port), 400);
            return true;
        } catch (IOException e) {
            return false;
        }
    }

    private static int parseInt(String value, int fallback) {
        try {
            return value == null ? fallback : Integer.parseInt(value.trim());
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    private static Properties loadProperties() {
        Properties props = new Properties();
        try (InputStream in = RedisBootstrap.class.getClassLoader().getResourceAsStream("application.properties")) {
            if (in != null) {
                String text = new String(in.readAllBytes(), StandardCharsets.UTF_8);
                if (text.startsWith("\uFEFF")) {
                    text = text.substring(1);
                }
                props.load(new java.io.StringReader(text));
            }
        } catch (IOException e) {
            log.debug("[RedisBootstrap] 读取 application.properties 失败，使用默认配置: {}", e.toString());
        }
        return props;
    }
}
