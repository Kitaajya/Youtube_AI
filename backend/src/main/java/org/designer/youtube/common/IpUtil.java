package org.designer.youtube.common;

import jakarta.servlet.http.HttpServletRequest;

/**
 * 获取真实客户端 IP。
 *
 * <p>反向代理（Nginx / cpolar / 负载均衡）场景下 request.getRemoteAddr() 通常是代理本机地址，
 * 因此优先读取代理写入的请求头，最后才兜底远端地址。
 * 注意：X-Forwarded-For 首段可被客户端伪造，生产环境应只信任自己代理层写入的值
 * （例如 Nginx 用 proxy_set_header X-Real-IP $remote_addr 覆盖时优先取 X-Real-IP）。
 */
public final class IpUtil {

    private static final String UNKNOWN = "unknown";

    private IpUtil() {}

    public static String getClientIp(HttpServletRequest request) {
        if (request == null) return "";
        String ip = validHeader(request.getHeader("X-Forwarded-For"));
        if (ip == null) ip = validHeader(request.getHeader("X-Real-IP"));
        if (ip == null) ip = validHeader(request.getHeader("X-Client-IP"));
        if (ip == null) ip = request.getRemoteAddr();
        return normalize(ip);
    }

    /** XFF 可能是 "真实IP, 代理1, 代理2"，取第一个非空项 */
    private static String validHeader(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String first = raw.contains(",") ? raw.substring(0, raw.indexOf(',')) : raw;
        first = first.trim();
        return first.isEmpty() || UNKNOWN.equalsIgnoreCase(first) ? null : first;
    }

    private static String normalize(String ip) {
        if (ip == null) return "";
        String s = ip.trim();
        // IPv4-mapped IPv6：::ffff:113.92.157.29 -> 113.92.157.29
        if (s.regionMatches(true, 0, "::ffff:", 0, 7)) {
            s = s.substring(7);
        }
        // [::1]:8080 或 [2001:db8::1]
        if (s.startsWith("[")) {
            int end = s.indexOf(']');
            if (end > 0) s = s.substring(1, end);
        }
        return s.trim();
    }

    /** 内网 / 回环 / 链路本地 IP 不应查询归属，直接按“未知”处理 */
    public static boolean isPrivateOrLoopback(String ip) {
        if (ip == null || ip.isBlank()) return true;
        String s = ip.trim();
        if (s.equals("0:0:0:0:0:0:0:1") || s.equalsIgnoreCase("::1")) return true;
        if (s.startsWith("fc") || s.startsWith("fd") || s.startsWith("fe80:")
                || s.equalsIgnoreCase("::") || s.startsWith("::ffff:127.")
                || s.startsWith("::ffff:10.") || s.startsWith("::ffff:192.168.")
                || s.startsWith("::ffff:169.254.")) return true;
        String[] p = s.split("\\.");
        if (p.length != 4) return false;
        try {
            int a = Integer.parseInt(p[0]);
            int b = Integer.parseInt(p[1]);
            if (a == 10 || a == 127 || a == 0 || (a == 169 && b == 254)) return true;
            if (a == 172 && b >= 16 && b <= 31) return true;
            if (a == 192 && b == 168) return true;
            if (a == 100 && b >= 64 && b <= 127) return true; // CGNAT
        } catch (NumberFormatException ignored) {
            return true;
        }
        return false;
    }
}
