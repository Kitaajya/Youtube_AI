package org.designer.youtube;

import org.designer.youtube.config.RedisBootstrap;
import org.designer.youtube.service.VideoService;
import org.mybatis.spring.annotation.MapperScan;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 *
 * @author Kitaajya/Conan Doyle
 *
 * <a href="github.com/Kitaajya">附带|我的网站</a>
 *
 *
 * @since 2026/11/02/10:20,前后端分离
 *
 *
 *
 *
 *
 *
 *
 *
 * **/

//@MapperScan 扫描 mapper 包下的 MyBatis 接口
@MapperScan("org.designer.youtube.mapper")
@SpringBootApplication
@EnableAsync
public class YoutubeApplication {
    private static Logger log = LoggerFactory.getLogger(YoutubeApplication.class);
    public static void main(String[] args) {
        log.info("调试代码");
        // 打开网站/启动后端时自动确保 E 盘本地 Redis 已运行（幂等、无黑框）
        RedisBootstrap.ensureRunning();
        SpringApplication.run(YoutubeApplication.class, args);
    }
}

/**
 * 我的一点小巧思：
 * from selenium import webdriver
 * from selenium.webdriver.common.by import By
 *
 * driver = webdriver.Chrome()
 * driver.get("你的网页地址")
 *
 * # 通过链接文字或 XPath 查找包含“点我”的元素
 * element = driver.find_element(By.XPATH, "//*[contains(text(), '点我')]")
 * element.click()
 *
 * **/