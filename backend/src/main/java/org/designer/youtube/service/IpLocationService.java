package org.designer.youtube.service;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.designer.youtube.common.IpUtil;
import org.lionsoul.ip2region.service.Config;
import org.lionsoul.ip2region.service.ConfigBuilder;
import org.lionsoul.ip2region.service.Ip2Region;
import org.lionsoul.ip2region.xdb.Searcher;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;

/**
 *
 * @since 2026/12/26/20:56
 * @author Conan Doyle
 * @说明: IP 属地查询服务（全局单例，ip2region v3.x 并发安全查询）。
 *
 * <p>查询流程：request->真实客户端IP->ip2region.search(ip)->解析：国家|省份|城市|运营商|国家代码
 * ->境内展示省份（去「省/市/自治区」后缀，B站风格），境外展示国家，内网或异常返回「未知」。
 */
@Slf4j
@Service
public class IpLocationService {

    public static final String UNKNOWN = "未知";

    @Value("${ip2region.v4-path:}")
    private String v4Path;

    @Value("${ip2region.v6-path:}")
    private String v6Path;

    @Value("${ip2region.v4-searchers:15}")
    private int v4Searchers;

    @Value("${ip2region.v6-searchers:10}")
    private int v6Searchers;

    private Ip2Region ip2Region;

    @PostConstruct
    public void init() {
        Config v4Config = buildConfig(v4Path, v4Searchers, true);
        Config v6Config = buildConfig(v6Path, v6Searchers, false);
        if (v4Config == null && v6Config == null) {
            log.warn("ip2region 未找到可用的 xdb 文件，IP 属地功能将统一返回「{}」", UNKNOWN);
            return;
        }
        try {
            this.ip2Region = Ip2Region.create(v4Config, v6Config);
            log.info("ip2region 初始化成功：v4={}, v6={}", v4Config != null, v6Config != null);
        } catch (Exception e) {
            log.error("ip2region 初始化失败，IP 属地功能将统一返回「{}」", UNKNOWN, e);
        }
    }

    private Config buildConfig(String path, int searchers, boolean v4) {
        if (path == null || path.isBlank() || !new File(path).isFile()) {
            log.warn("ip2region {} xdb 文件不存在：{}", v4 ? "v4" : "v6", path);
            return null;
        }
        try {
            Searcher.verifyFromFile(path);
            ConfigBuilder builder = Config.custom()
                    .setCachePolicy(Config.VIndexCache)
                    .setSearchers(Math.max(1, searchers))
                    .setXdbPath(path);
            return v4 ? builder.asV4() : builder.asV6();
        } catch (Exception e) {
            log.error("ip2region {} 配置失败：{}", v4 ? "v4" : "v6", path, e);
            return null;
        }
    }

    /** 直接从请求解析属地，供 Controller 使用 */
    public String resolveFromRequest(HttpServletRequest request) {
        return resolveIpLocation(IpUtil.getClientIp(request));
    }

    /** 解析 IP 属地：境内省份 / 境外国家 / 未知 */
    public String resolveIpLocation(String ip) {
        if (ip == null || ip.isBlank() || ip2Region == null || IpUtil.isPrivateOrLoopback(ip)) {
            return UNKNOWN;
        }
        try {
            String region = ip2Region.search(ip.trim());
            if (region == null || region.isBlank()) return UNKNOWN;
            String[] parts = region.split("\\|", -1);
            String country = parts.length > 0 ? parts[0].trim() : "";
            String province = parts.length > 1 ? parts[1].trim() : "";
            if ("中国".equals(country) || "CN".equalsIgnoreCase(country)) {
                String clean = cleanProvince(province);
                return clean.isEmpty() ? "中国" : clean;
            }
            if (country.isEmpty() || "0".equals(country)) return UNKNOWN;
            return country;
        } catch (Exception e) {
            log.warn("ip2region 查询失败 ip={}", ip, e);
            return UNKNOWN;
        }
    }

    /** B 站风格：广东、北京、内蒙古、中国香港 */
    private static String cleanProvince(String province) {
        String s = province == null ? "" : province.trim();
        if (s.isEmpty() || "0".equals(s)) return "";
        if (s.startsWith("香港")) return "中国香港";
        if (s.startsWith("澳门")) return "中国澳门";
        if (s.startsWith("台湾")) return "中国台湾";
        return s.replaceAll("(特别行政区|壮族自治区|回族自治区|维吾尔自治区|自治区|省|市)$", "").trim();
    }

    @PreDestroy
    public void destroy() {
        if (ip2Region != null) {
            try {
                ip2Region.close();
            } catch (Exception ignored) {
            }
        }
    }
}
