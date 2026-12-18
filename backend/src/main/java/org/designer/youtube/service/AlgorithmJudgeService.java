package org.designer.youtube.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

/**
 * 算法刷题判题执行器：
 *  - 用题目自带的随机用例生成器（Python，调用 random）+ 参考解，现场生成 N 组「输入 / 标准输出」；
 *  - 支持 C / C++ / Java / C# / Python 五种语言的编译与运行；
 *  - 每次运行在独立临时目录里，带超时强杀、输出限长与编译错误回传。
 *
 * 注意：这是本机直接执行用户代码的简化判题机（适合课程设计 / 内网环境），
 * 不等同于生产环境的容器级沙箱；如要对外开放，建议把 execute 放到独立低权限容器里。
 */
@Slf4j
@Service
public class AlgorithmJudgeService {

    @Value("${algorithm.judge.gpp:g++}")
    private String gpp;

    @Value("${algorithm.judge.gcc:gcc}")
    private String gcc;

    @Value("${algorithm.judge.javac:javac}")
    private String javac;

    @Value("${algorithm.judge.java:java}")
    private String java;

    @Value("${algorithm.judge.python:python}")
    private String python;

    @Value("${algorithm.judge.dotnet:dotnet}")
    private String dotnet;

    @Value("${algorithm.judge.dotnet.tfm:net10.0}")
    private String dotnetTfm;

    @Value("${algorithm.judge.dir:}")
    private String judgeDir;

    private static final int OUTPUT_LIMIT = 128 * 1024;
    private static final int COMPILE_TIMEOUT_MS = 30_000;

    // ===================== 数据结构 =====================

    public record TestCase(String input, String expected) {
    }

    public static class JudgeResult {
        public String verdict = "RE";   // AC / WA / TLE / RE / CE
        public int passed;
        public int total;
        public long timeMs;
        public String compileMessage;
        public int failIndex;           // 第几组用例失败（从 1 开始；CE 时为 0）
        public String failInput;
        public String failExpected;
        public String failActual;
        public String failStderr;
    }

    public static class RunOnceResult {
        public String status = "RE";    // OK / CE / TLE / RE
        public String stdout = "";
        public String stderr = "";
        public String compileMessage;
        public long timeMs;
    }

    private static class CompileInfo {
        boolean ok;
        String message;
    }

    private static class ExecResult {
        boolean timedOut;
        int exitCode = -1;
        String stdout = "";
        String stderr = "";
        String merged = "";
        long timeMs;
    }

    // ===================== 对外方法 =====================

    /** 用题目参考答案现场生成 count 组随机测试用例 */
    public List<TestCase> prepareCases(String answerJson, int count) {
        String gen = jsonString(answerJson, "gen");
        String sol = jsonString(answerJson, "sol");
        if (gen == null || sol == null) throw new IllegalStateException("题库参考答案格式错误");
        Path dir = null;
        try {
            Path base = ensureJudgeBase();
            dir = Files.createTempDirectory(base, "cases-");
            Path genFile = dir.resolve("gen.py");
            Path solFile = dir.resolve("sol.py");
            Path outFile = dir.resolve("out.txt");
            Files.writeString(genFile, gen, StandardCharsets.UTF_8);
            Files.writeString(solFile, sol, StandardCharsets.UTF_8);
            List<String> cmd = List.of(python, "-X", "utf8", "-I",
                    base.resolve("harness.py").toString(),
                    genFile.toString(), solFile.toString(), String.valueOf(count), outFile.toString());
            ExecResult er = execCmd(cmd, dir, 30_000);
            if (er.timedOut) throw new IllegalStateException("生成随机测试用例超时");
            if (!Files.exists(outFile)) {
                throw new IllegalStateException("生成随机测试用例失败：" + abbreviate(er.merged, 160));
            }
            List<String> lines = Files.readAllLines(outFile, StandardCharsets.UTF_8);
            if (!lines.isEmpty() && lines.get(0).startsWith("ERR\t")) {
                throw new IllegalStateException(decodeB64(lines.get(0).substring(4)));
            }
            List<TestCase> list = new ArrayList<>();
            for (String line : lines) {
                if (line.isEmpty()) continue;
                int tab = line.indexOf('\t');
                if (tab < 0) continue;
                list.add(new TestCase(decodeB64(line.substring(0, tab)), decodeB64(line.substring(tab + 1))));
            }
            if (list.isEmpty()) throw new IllegalStateException("没有生成出有效的测试用例");
            return list;
        } catch (IOException e) {
            throw new IllegalStateException("判题准备失败：" + e.getMessage(), e);
        } finally {
            deleteDir(dir);
        }
    }

    /** 提交 / 临时测试：编译一次，对每组用例运行并比对输出，遇到第一组失败即停止 */
    public JudgeResult judge(String language, String code, List<TestCase> cases, int timeLimitMs, int memoryLimitMb) {
        JudgeResult jr = new JudgeResult();
        jr.total = cases.size();
        Path dir = null;
        try {
            dir = Files.createTempDirectory(ensureJudgeBase(), "judge-");
            CompileInfo ci = compile(language, code, dir);
            if (!ci.ok) {
                jr.verdict = "CE";
                jr.compileMessage = ci.message;
                jr.failIndex = 0;
                return jr;
            }
            int limit = Math.max(300, timeLimitMs) + grace(language);
            long maxTime = 0;
            for (int i = 0; i < cases.size(); i++) {
                TestCase tc = cases.get(i);
                ExecResult er = execCmdWithInput(runCommand(language, dir, memoryLimitMb), dir, tc.input, limit);
                maxTime = Math.max(maxTime, er.timeMs);
                if (er.timedOut) {
                    jr.verdict = "TLE";
                    jr.failIndex = i + 1;
                    jr.failInput = tc.input;
                    jr.failExpected = tc.expected;
                    jr.failActual = er.stdout;
                    jr.timeMs = maxTime;
                    return jr;
                }
                if (er.exitCode != 0) {
                    jr.verdict = "RE";
                    jr.failIndex = i + 1;
                    jr.failInput = tc.input;
                    jr.failExpected = tc.expected;
                    jr.failActual = er.stdout;
                    jr.failStderr = er.stderr;
                    jr.timeMs = maxTime;
                    return jr;
                }
                if (!normalize(er.stdout).equals(normalize(tc.expected))) {
                    jr.verdict = "WA";
                    jr.failIndex = i + 1;
                    jr.failInput = tc.input;
                    jr.failExpected = tc.expected;
                    jr.failActual = er.stdout;
                    jr.failStderr = er.stderr;
                    jr.timeMs = maxTime;
                    return jr;
                }
                jr.passed++;
            }
            jr.verdict = "AC";
            jr.timeMs = maxTime;
            return jr;
        } catch (Exception e) {
            log.warn("判题异常: {}", e.getMessage());
            jr.verdict = "RE";
            jr.failStderr = "判题服务异常：" + e.getMessage();
            return jr;
        } finally {
            deleteDir(dir);
        }
    }

    /** 自定义输入运行一次（临时测试里的「用我的输入跑一下」），不做答案比对 */
    public RunOnceResult runOnce(String language, String code, String input, int timeLimitMs, int memoryLimitMb) {
        RunOnceResult res = new RunOnceResult();
        Path dir = null;
        try {
            dir = Files.createTempDirectory(ensureJudgeBase(), "run-");
            CompileInfo ci = compile(language, code, dir);
            res.compileMessage = ci.message;
            if (!ci.ok) {
                res.status = "CE";
                return res;
            }
            int limit = Math.max(300, timeLimitMs) + grace(language);
            ExecResult er = execCmdWithInput(runCommand(language, dir, memoryLimitMb), dir,
                    input == null ? "" : input, limit);
            res.timeMs = er.timeMs;
            res.stdout = er.stdout;
            res.stderr = er.stderr;
            if (er.timedOut) res.status = "TLE";
            else if (er.exitCode != 0) res.status = "RE";
            else res.status = "OK";
            return res;
        } catch (Exception e) {
            res.status = "RE";
            res.stderr = "运行异常：" + e.getMessage();
            return res;
        } finally {
            deleteDir(dir);
        }
    }

    // ===================== 编译与运行 =====================

    private CompileInfo compile(String language, String code, Path dir) throws IOException {
        CompileInfo info = new CompileInfo();
        String srcFile;
        List<String> cmd;
        switch (language) {
            case "C" -> {
                srcFile = "main.c";
                cmd = List.of(gcc, "-O2", "-std=c11", "-o", "main.exe", "main.c");
            }
            case "C++" -> {
                srcFile = "main.cpp";
                cmd = List.of(gpp, "-O2", "-std=c++14", "-o", "main.exe", "main.cpp");
            }
            case "Java" -> {
                srcFile = "Main.java";
                cmd = List.of(javac, "-encoding", "UTF-8", "-d", ".", "Main.java");
            }
            case "C#" -> {
                Files.writeString(dir.resolve("Program.cs"), code, StandardCharsets.UTF_8);
                Files.writeString(dir.resolve("app.csproj"), csproj(), StandardCharsets.UTF_8);
                ExecResult er = execCmd(List.of(dotnet, "build", "app.csproj", "-c", "Release", "--nologo", "-v", "q", "-o", "out"), dir, COMPILE_TIMEOUT_MS);
                info.ok = !er.timedOut && er.exitCode == 0;
                if (!info.ok) {
                    info.message = er.timedOut ? "C# 编译超时" : abbreviate(cleanCompileMessage(er.merged), 1600);
                }
                return info;
            }
            case "Python" -> {
                Files.writeString(dir.resolve("main.py"), code, StandardCharsets.UTF_8);
                info.ok = true;
                return info;
            }
            default -> {
                info.ok = false;
                info.message = "暂不支持的语言：" + language;
                return info;
            }
        }
        Files.writeString(dir.resolve(srcFile), code, StandardCharsets.UTF_8);
        ExecResult er = execCmd(cmd, dir, COMPILE_TIMEOUT_MS);
        info.ok = !er.timedOut && er.exitCode == 0;
        if (!info.ok) {
            info.message = er.timedOut ? "编译超时" : abbreviate(cleanCompileMessage(er.merged), 1600);
        }
        return info;
    }

    private String csproj() {
        return """
                <Project Sdk="Microsoft.NET.Sdk">
                  <PropertyGroup>
                    <OutputType>Exe</OutputType>
                    <TargetFramework>%s</TargetFramework>
                    <ImplicitUsings>enable</ImplicitUsings>
                    <Nullable>disable</Nullable>
                    <AssemblyName>app</AssemblyName>
                  </PropertyGroup>
                </Project>
                """.formatted(dotnetTfm);
    }

    private List<String> runCommand(String language, Path dir, int memoryLimitMb) {
        return switch (language) {
            case "C", "C++" -> List.of(dir.resolve("main.exe").toString());
            case "Java" -> List.of(java, "-Xmx" + Math.max(64, memoryLimitMb) + "m", "-Dfile.encoding=UTF-8", "-cp", dir.toString(), "Main");
            case "C#" -> List.of(dotnet, dir.resolve("out").resolve("app.dll").toString());
            case "Python" -> List.of(python, "-X", "utf8", "-I", dir.resolve("main.py").toString());
            default -> throw new IllegalArgumentException("暂不支持的语言：" + language);
        };
    }

    /** JVM / CLR / Python 启动比原生程序慢，超时判定给一点启动宽限 */
    private int grace(String language) {
        return switch (language) {
            case "C", "C++" -> 300;
            case "Python" -> 700;
            case "Java", "C#" -> 1100;
            default -> 500;
        };
    }

    // ===================== 进程执行 =====================

    /** 启动外部命令并等待结束（用于编译、生成用例等无交互场景） */
    private ExecResult execCmd(List<String> cmd, Path dir, long timeoutMs) {
        return execCmdWithInput(cmd, dir, null, timeoutMs, true);
    }

    private ExecResult execCmdWithInput(List<String> cmd, Path dir, String input, long timeoutMs) {
        return execCmdWithInput(cmd, dir, input, timeoutMs, false);
    }

    private ExecResult execCmdWithInput(List<String> cmd, Path dir, String input, long timeoutMs, boolean stdinClosed) {
        ExecResult er = new ExecResult();
        Process proc = null;
        long start = System.currentTimeMillis();
        try {
            ProcessBuilder pb = new ProcessBuilder(cmd);
            if (dir != null) pb.directory(dir.toFile());
            pb.environment().put("PYTHONUTF8", "1");
            pb.environment().put("PYTHONIOENCODING", "utf-8");
            pb.environment().put("DOTNET_CLI_TELEMETRY_OPTOUT", "1");
            pb.environment().put("DOTNET_NOLOGO", "1");
            pb.environment().put("DOTNET_SKIP_FIRST_TIME_EXPERIENCE", "1");
            proc = pb.start();
            final Process p = proc;

            Thread outThread = new Thread(() -> er.stdout = readLimitedQuietly(p.getInputStream()));
            Thread errThread = new Thread(() -> er.stderr = readLimitedQuietly(p.getErrorStream()));
            outThread.start();
            errThread.start();

            Thread inThread = new Thread(() -> {
                try (OutputStream os = p.getOutputStream()) {
                    if (input != null && !input.isEmpty()) {
                        os.write(input.getBytes(StandardCharsets.UTF_8));
                        os.flush();
                    }
                } catch (IOException ignored) {
                    // 程序提前退出会导致管道关闭，忽略即可
                }
            });
            inThread.start();

            boolean finished = proc.waitFor(Math.max(100, timeoutMs), TimeUnit.MILLISECONDS);
            if (!finished) {
                er.timedOut = true;
                killTree(proc);
            }
            outThread.join(800);
            errThread.join(800);
            inThread.join(300);
            er.timeMs = System.currentTimeMillis() - start;
            er.exitCode = finished ? proc.exitValue() : -1;
            er.stdout = er.stdout == null ? "" : er.stdout;
            er.stderr = er.stderr == null ? "" : er.stderr;
            er.merged = er.stdout + er.stderr;
            if (!finished) {
                proc.waitFor(500, TimeUnit.MILLISECONDS);
            }
        } catch (Exception e) {
            er.stderr = "无法启动进程：" + e.getMessage();
            er.exitCode = -1;
            er.timeMs = System.currentTimeMillis() - start;
            er.merged = er.stderr;
            if (proc != null && proc.isAlive()) killTree(proc);
        }
        return er;
    }

    private String readLimitedQuietly(InputStream in) {
        try {
            return readLimited(in, OUTPUT_LIMIT);
        } catch (IOException e) {
            return "";
        }
    }

    private static String readLimited(InputStream in, int limit) throws IOException {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n;
        while ((n = in.read(buf)) != -1) {
            if (bos.size() < limit) bos.write(buf, 0, Math.min(n, limit - bos.size()));
        }
        return bos.toString(StandardCharsets.UTF_8);
    }

    private static void killTree(Process proc) {
        try {
            proc.descendants().forEach(ProcessHandle::destroyForcibly);
        } catch (Exception ignored) {
        }
        try {
            proc.destroyForcibly();
        } catch (Exception ignored) {
        }
        // Windows 下兜底：taskkill 杀整棵进程树（Java / dotnet 等可能还有子进程）
        try {
            Process k = new ProcessBuilder("taskkill", "/F", "/T", "/PID", String.valueOf(proc.pid()))
                    .redirectErrorStream(true).start();
            k.waitFor(2, TimeUnit.SECONDS);
        } catch (Exception ignored) {
        }
    }

    // ===================== 工具 =====================

    private Path ensureJudgeBase() throws IOException {
        String base = (judgeDir == null || judgeDir.isBlank())
                ? System.getProperty("java.io.tmpdir")
                : judgeDir;
        Path p = Paths.get(base, "yt-algo-judge");
        Files.createDirectories(p);
        Path harness = p.resolve("harness.py");
        Files.writeString(harness, HARNESS_PY, StandardCharsets.UTF_8);
        return p;
    }

    private void deleteDir(Path dir) {
        if (dir == null) return;
        try (Stream<Path> walk = Files.walk(dir)) {
            walk.sorted(Comparator.reverseOrder()).forEach(p -> {
                try {
                    Files.deleteIfExists(p);
                } catch (IOException ignored) {
                }
            });
        } catch (IOException ignored) {
        }
    }

    private static String decodeB64(String s) {
        return new String(Base64.getDecoder().decode(s.trim()), StandardCharsets.UTF_8);
    }

    private static String normalize(String s) {
        if (s == null) return "";
        String t = s.replace("\r\n", "\n").replace('\r', '\n');
        String[] lines = t.split("\n", -1);
        StringBuilder sb = new StringBuilder();
        for (String line : lines) {
            int end = line.length();
            while (end > 0 && (line.charAt(end - 1) == ' ' || line.charAt(end - 1) == '\t')) end--;
            sb.append(line, 0, end).append('\n');
        }
        return sb.toString().strip();
    }

    private static String abbreviate(String s, int max) {
        if (s == null) return "";
        s = s.strip();
        return s.length() <= max ? s : s.substring(0, max) + "…";
    }

    /** 去掉 Windows 路径前缀，让编译报错信息更像在线判题网站的输出 */
    private static String cleanCompileMessage(String msg) {
        if (msg == null) return "";
        String[] lines = msg.replace("\r\n", "\n").split("\n");
        StringBuilder sb = new StringBuilder();
        int n = 0;
        for (String line : lines) {
            String t = line.replaceAll("(?i)[A-Za-z]:[\\\\/][^:]*[\\\\/]", "").replace("\\", "/");
            if (t.isBlank()) continue;
            sb.append(t.strip()).append('\n');
            if (++n >= 25) break;
        }
        return sb.toString().strip();
    }

    /** 从 JSON 字符串中读取顶层 key 对应的字符串值（只处理本题库固定格式） */
    private static String jsonString(String json, String key) {
        if (json == null) return null;
        String needle = "\"" + key + "\"";
        int k = json.indexOf(needle);
        if (k < 0) return null;
        int i = k + needle.length();
        while (i < json.length() && Character.isWhitespace(json.charAt(i))) i++;
        if (i >= json.length() || json.charAt(i) != ':') return null;
        i++;
        while (i < json.length() && Character.isWhitespace(json.charAt(i))) i++;
        if (i >= json.length() || json.charAt(i) != '"') return null;
        i++;
        StringBuilder sb = new StringBuilder();
        while (i < json.length()) {
            char c = json.charAt(i++);
            if (c == '"') return sb.toString();
            if (c != '\\') {
                sb.append(c);
                continue;
            }
            if (i >= json.length()) break;
            char e = json.charAt(i++);
            switch (e) {
                case 'n' -> sb.append('\n');
                case 't' -> sb.append('\t');
                case 'r' -> sb.append('\r');
                case 'b' -> sb.append('\b');
                case 'f' -> sb.append('\f');
                case '"' -> sb.append('"');
                case '\\' -> sb.append('\\');
                case '/' -> sb.append('/');
                case 'u' -> {
                    if (i + 4 <= json.length()) {
                        sb.append((char) Integer.parseInt(json.substring(i, i + 4), 16));
                        i += 4;
                    }
                }
                default -> sb.append(e);
            }
        }
        return null;
    }

    /** Python 端：批量执行题目生成器与参考解，把每组用例（base64 编码）写回文件 */
    private static final String HARNESS_PY = """
            import sys, io, math, random, base64
            gen_path, sol_path, count_arg, out_path = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
            count = int(count_arg)
            gen_src = open(gen_path, encoding='utf-8').read()
            sol_src = open(sol_path, encoding='utf-8').read()
            real_out, real_in = sys.stdout, sys.stdin
            def write_err(msg):
                with open(out_path, 'w', encoding='utf-8') as f:
                    f.write('ERR\\t' + base64.b64encode(msg.encode('utf-8')).decode('ascii') + chr(10))
            def b64(s):
                return base64.b64encode(s.encode('utf-8')).decode('ascii')
            lines = []
            for _ in range(count):
                buf = io.StringIO()
                sys.stdout = buf
                sys.stdin = io.StringIO('')
                try:
                    g = {'random': random, '__name__': '__gen__'}
                    exec(compile(gen_src, '<gen>', 'exec'), g)
                except Exception as e:
                    sys.stdout, sys.stdin = real_out, real_in
                    write_err('生成随机测试用例失败: ' + repr(e))
                    sys.exit(0)
                sys.stdout, sys.stdin = real_out, real_in
                inp = buf.getvalue()
                if inp and not inp.endswith(chr(10)):
                    inp = inp + chr(10)
                obuf = io.StringIO()
                sys.stdout = obuf
                sys.stdin = io.StringIO(inp)
                try:
                    s = {'sys': sys, 'math': math, '__name__': '__sol__'}
                    exec(compile(sol_src, '<sol>', 'exec'), s)
                except Exception as e:
                    sys.stdout, sys.stdin = real_out, real_in
                    write_err('参考解法运行失败: ' + repr(e))
                    sys.exit(0)
                sys.stdout, sys.stdin = real_out, real_in
                lines.append(b64(inp) + chr(9) + b64(obuf.getvalue()))
            with open(out_path, 'w', encoding='utf-8') as f:
                f.write(chr(10).join(lines))
            """;
}
