
***

# YouTube AI

[![CI](https://github.com/Kitaajya/Youtube_AI/actions/workflows/ci.yml/badge.svg)](https://github.com/Kitaajya/Youtube_AI/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

一个从零搭建的视频社区网站，采用前后端分离架构，深度集成 AI 与高并发设计。在群聊和私信中都可以删除/撤回发错的消息！

*这是一个个人学习练习项目，与 YouTube 官方没有任何关系。*

项目涵盖了完整的功能模块：AI 问答、视频上传/播放/点赞/评论、短视频流、动态社交、私信（含群聊）、关注/粉丝、收藏夹、通知、观看历史等。前端是原生 HTML/CSS/JS 多页面应用，后端基于 Spring Boot + Spring AI + MyBatis + MySQL + Redis。已内置 DeepSeek 配置！

## 🖼️ 界面预览

<h1>🐳 DeepSeek AI 助手</h1>
<img width="636" height="996" alt="image" src="https://github.com/user-attachments/assets/8de99ffc-843f-4adb-8411-4489af95bdbc" />

<h1>💬 DeepSeek 智能客服（全站悬浮气泡）</h1>
问一句"在哪里搜索视频？"，客服会告诉你位置，并给出一个可一键跳转的入口链接。游客（未登录）也能使用。
<img width="655" height="1020" alt="306fc2f0-cf01-4c94-bea6-5b9e9dbfa4db" src="https://github.com/user-attachments/assets/20b1611d-6690-4f93-92b2-821c90a1a7e8" />


<h1>🐳 DeepSeek 网络评论警察：自动筛查并删除违规评论</h1>
<h1>违规评论展示</h1>
<img width="1295" height="522" alt="image" src="https://github.com/user-attachments/assets/8a6fccfd-bdc5-4af5-b488-131c839e80f1" />
<h1>DeepSeek 审核评论</h1>
<img width="2349" height="727" alt="image" src="https://github.com/user-attachments/assets/97f4f932-6717-4b46-90b9-b5eff7dd58be" />
<h1>DeepSeek 删除评论</h1>
<img width="1302" height="389" alt="image" src="https://github.com/user-attachments/assets/72a73766-f3f3-451e-8f82-0f94708fa70f" />

<h1>🗄️ 数据库智能问答（NL2SQL 逻辑）</h1>
<img width="100%" src="https://github.com/user-attachments/assets/42e08553-da93-4c71-aa2b-9bc41ab56d11" alt="DeepSeek 入库后" />

<h1>📝 视频评论区 AI 总结</h1>
<img width="100%" src="https://github.com/user-attachments/assets/f141190c-842a-4c0c-b3e9-ff1931f84b14" alt="视频评论总结" />

<h1>🎬 视频流与短视频</h1>
<img width="100%" src="https://github.com/user-attachments/assets/afd8fc23-8f47-48fa-a5f5-ec7005e85e6c" alt="普通示例" />
<img width="100%" src="https://github.com/user-attachments/assets/a5bdeeed-8111-4477-adf8-ba6c3b3c8b3e" alt="短视频区" />

<h1>👤 个人频道与观看历史</h1>
<img width="100%" src="https://github.com/user-attachments/assets/279127f0-8e3e-4bf3-9637-c5d4a206cae6" alt="个人频道" />
<img width="100%" src="https://github.com/user-attachments/assets/523e6da2-513f-49fa-9899-a869aa71bb1c" alt="观看历史" />

## 📖 目录

- [✨ 功能特性](#-功能特性)
- [💬 DeepSeek 智能客服](#-deepseek-智能客服)
- [🛠 技术栈](#-技术栈)
- [🚀 快速开始](#-快速开始)
- [📁 项目结构](#-项目结构)
- [🗄 数据表总览](#-数据表总览)
- [📡 接口总览](#-接口总览)
- [🧠 排错与踩坑指南](#-排错与踩坑指南)
- [⚠️ 已知限制](#️-已知限制)

## ✨ 功能特性

### 🤖 AI 智能交互模块（核心亮点）
- **全流式 AI 问答**：前端用 `fetch` + `ReadableStream`，后端用 `Flux`，实现打字机效果的流式对话，并处理中断与重试逻辑。
- **智能意图路由**：根据用户问题中的关键词（如"表情""动态""用户""点赞"），前端 AI 助手自动把请求路由到不同的数据分析接口或普通聊天接口。
- **自然语言查库（NL2SQL 逻辑）**：把用户信息、点赞记录、动态评论、表情数据转成自然语言上下文，插入 Prompt 喂给大模型。
- **AI 群聊总结与问答**：群聊里用户发送特定指令（如包含"DeepSeek"）时，AI 自动读取聊天记录、总结上下文，并以群成员身份作答（前端用 `aiLock` 状态锁 + 临时"思考中"气泡，彻底解决流式输出引起的死循环）。
- **一键视频评论总结**：播放页提供 AI 总结按钮，分析某视频下的全部评论并提炼核心观点。

### 💬 DeepSeek 智能客服
一个在**每个页面**都可用的悬浮助手，未登录的游客也能使用。用自然语言问"这个网站怎么用"（例如"在哪里搜索视频"），它会回答具体位置，并给出一个**可点击的入口链接**直接跳转过去。
- **全站悬浮组件**：由 `common.js` 注入，任何页面都无需单独声明。渲染为左下角的圆形头像气泡，点开后是带快捷提问按钮的聊天面板。
- **流式回答**：后端返回 `Flux<String>`，前端通过 `ReadableStream` 逐字渲染，呈打字机效果。
- **真实跳转入口**：系统提示词里内置固定的 `SITE_MAP`（真实路径清单）。回答中包含 `[去搜索](/index.html#search)` 这样的标记，前端将其转成可点击链接，并用白名单拦截伪造/外部路径（防 XSS）。
- **聊天历史**：存入 MySQL（`customer_service_history`），按 `user_id` + `session_id` 归类；游客使用临时 `guestId`，后端不可用时用 `localStorage`/`sessionStorage` 本地兜底。
- **敏感词拦截**：问题在发给模型前先做违禁词筛查。

### 🛡️ 昵称内容审核与自动净化（安全模块）
- **准入拦截**：采用异步"先放行、后净化"机制。新用户注册时，后台定时任务（`ScheduledExecutorService`）检查昵称是否命中 `prohibit_words` 表的违禁词；命中则从源头把原昵称重置为 13 位随机字符串（类似礼品卡兑换码），防止违规昵称污染线上环境。
- **一键全量净化**：后端提供 `/api/user/clean/all/prohibited` 接口，支持一键全库扫描注册用户，精确定位违规昵称并强制重置为随机 ID。
- **黑名单模式匹配**：底层用 MySQL 的 `LIKE CONCAT('%', message, '%')` 做多模式匹配，安全隔离含色情、暴力等敏感字段的违规内容。

### 🎬 视频与短视频模块
- **真实文件上传**：Multipart 分片接收，最大支持 2GB。后端自动用 `ffprobe` 检测时长与分辨率，判断是否为竖屏短视频（浏览器端做了时长兜底检测，解决无 ffprobe 服务器上的问题）。
- **站内播放**：服务端用 `WebMvcConfigurer` 把本地目录映射为 `/videos/**` 静态资源。
- **短视频流（Shorts）**：竖向滑动流，自动计算热度（Views×0.3 + Likes×0.7），用 `IntersectionObserver` 在进入视口时自动播放、滑出时暂停。
- **观看历史**：自动记录用户看过的视频，按时间倒序分页查询（单次最多 200 条）。

### 🚀 高并发点赞模块
- **MySQL 为主、Redis 为辅（Cache-Aside 模式）**：数据库记录是唯一数据源，Redis Set 用于拦截重复点赞请求，避免高并发下形成数据库写热点。
- **缓存一致性保证**：取消点赞时，直接把 Redis 计数重置为数据库最新值，彻底解决缓存与库不一致（刷新后数据归零）的 Bug。

### 💬 私信与群聊模块（新升级）
- **一对一私信**：完整加载双向会话，支持文字、图片、视频、表情发送。
- **服务端收件箱**：用 MySQL 8 窗口函数聚合每个会话的最后一条消息 + 未读数，换设备也不丢记录。
- **群聊与成员管理**：支持创建群、邀请成员、退群、查看群成员列表。
- **智能群主转让与解散群**：群主退群时，系统自动随机转让给在线成员（排除 AI_BOT）；若已无在线成员，触发级联删除（`ON DELETE CASCADE`），自动解散群并清空所有群消息与成员记录。
- **消息撤回与软删除**：支持 120 秒内撤回消息，以及单方面软删除（对方仍能看到）。

### 👥 动态与社交
- 发布 / 编辑 / 删除动态，动态评论支持嵌套回复。
- 关注 / 取关创作者，查看关注列表与粉丝列表。
- YouTube 风格频道页：横幅封面、居中头像、订阅式按钮，包含"首页 / 视频 / 收藏夹 / 关注与粉丝"四个标签页。

### 🔔 通知模块
- 视频点赞、视频评论、评论回复、评论点赞、关注等操作都会写入 `notification` 表。
- 顶栏铃铛按钮 + 未读红点。前端采用 5 秒长轮询，下拉面板展示通知列表，打开面板即标记为已读。

## 🛠 技术栈

| 层次 | 技术 |
|---|---|
| **AI 引擎** | Spring AI · Ollama / DeepSeek API（SSE 流式响应） |
| 后端 | Java 17 · Spring Boot 3.x · Spring MVC |
| **缓存层** | Redis（StringRedisTemplate 用于点赞拦截与计数） |
| 持久层 | MyBatis（注解式 SQL）· MySQL 8（InnoDB / utf8mb4） |
| 前端 | 原生 HTML / CSS / JavaScript（多页面），Vite 用于开发代理与构建 |
| 其它 | Lombok · Multipart 文件存储 · Caffeine（本地缓存） |

## 🚀 快速开始

### 环境要求
- JDK 17+
- Node.js 18+（前端 Vite 开发服务器与构建）
- MySQL 8.0+
- Redis（点赞模块需要）
- Spring AI 支持的模型环境（例如本地 Ollama 运行 deepseek-r1:8b / qwen2.5-coder，或配置好的 API Key）

### 1. 初始化数据库
按文件名顺序执行 `sql/` 目录下的脚本，创建 `youtube` 数据库及所有表：

```bash
mysql -u root -p < sql/01_schema.sql        # 建表
mysql -u root -p < sql/02_fix_collation.sql # 修复排序规则
```

### 2. 修改配置
编辑 `backend/src/main/resources/application.properties`：

```properties
# 数据库配置
spring.datasource.url=jdbc:mysql://localhost:3306/youtube?useSSL=false&serverTimezone=Asia/Shanghai&characterEncoding=utf8
spring.datasource.username=YOUR_DB_USERNAME
spring.datasource.password=YOUR_DB_PASSWORD

# Redis 配置
spring.data.redis.host=localhost
spring.data.redis.port=6379

# 视频文件存储目录（需提前创建）
video.storage.dir=D:/videos/Video_Bilibili_Practice/videos

# Spring AI 配置（本地 Ollama 示例）
spring.ai.ollama.base-url=http://localhost:11434
spring.ai.ollama.chat.model=deepseek-r1:8b
```

### 3. 启动（前后端分离）

项目已拆分为 `backend/`（Spring Boot API）和 `frontend/`（Vite 多页面前端），需要**分别启动**。

**方式一：一键脚本（推荐）**

双击 `startYoutubeAI-分离版.bat`（分离版）。脚本会自动检查环境、打包后端、启动前端，并打开两个服务窗口。

> 旧的 `startYoutubeAI.bat` 因项目拆分导致内部路径失效，仅作保留参考，请使用分离版脚本。

**方式二：手动启动**

```bash
# 终端 1 —— 启动后端 API（:8080）
cd backend
./mvnw spring-boot:run        # Windows 下用 mvnw.cmd

# 终端 2 —— 启动前端（:5173）
cd frontend
npm install                   # 仅首次需要
npm run dev
```

启动后，浏览器访问 **http://localhost:5173**（前端页面），注册账号即可体验全部功能。
后端 API 单独运行在 http://localhost:8080。前端通过 Vite 代理把 `/api`、`/captcha`、`/checkCaptcha`、`/videos` 转发到后端，从浏览器视角是同源的，无需配置 CORS。

**生产构建**

```bash
cd frontend
npm run build                 # 输出到 frontend/dist
```

`dist/` 是纯静态目录，交给 Nginx 托管，并把上面四个路径反向代理到 8080 端口的后端即可（同源部署，无需 CORS）。Nginx 参考配置见 `frontend/nginx.conf.example`。

## 📁 项目结构

```text
├── sql/                            # 数据库建表与修复脚本
├── LICENSE                         # 开源许可证
├── README.md                       # 项目文档（英文版）
├── README-中文.md                   # 项目文档（中文版）
├── cs-avatar.png                   # 智能客服图标（文档预览用）
├── startYoutubeAI-分离版.bat        # 一键启动（分离版，推荐）
│
├── backend/                        # Spring Boot 后端（仅 API，不内置页面）
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd / .mvn/     # Maven Wrapper
│   └── src/
│       ├── main/
│       │   ├── java/org/designer/youtube/
│       │   │   ├── YoutubeApplication.java   # 应用入口
│       │   │   ├── RandomlyCreateID.java     # 13 位随机业务 ID 生成器
│       │   │   ├── common/                   # 统一响应 Result
│       │   │   ├── config/                   # 视频目录映射(WebMvc)、Caffeine 缓存、异步线程池
│       │   │   ├── controller/               # Web 控制层（按业务拆分）
│       │   │   │   ├── UserInformationController.java  # 用户与关注关系
│       │   │   │   ├── VideoController.java            # 视频、点赞、评论、收藏夹、通知
│       │   │   │   ├── DynamicController.java          # 动态增删改查
│       │   │   │   ├── PrivateMessageController.java   # 私信、群聊、表情
│       │   │   │   ├── DeepSeekController.java         # AI 对话与数据分析路由
│       │   │   │   ├── DeepSeekCustomerServiceController.java # 智能客服（流式问答 + 历史）
│       │   │   │   ├── CaptchaController.java          # 图形验证码生成与校验
│       │   │   │   └── RedisController.java            # Redis 连通性测试
│       │   │   ├── entity/                   # 数据库实体（User、Video、PrivateMessage…）
│       │   │   ├── mapper/                   # MyBatis 注解 SQL 接口（无 XML）
│       │   │   │   ├── UserInformationMapper.java      # 用户、关注、违禁词
│       │   │   │   ├── VideoMapper.java                # 视频、评论、点赞、收藏夹、通知、历史
│       │   │   │   ├── DynamicMapper.java              # 动态与评论
│       │   │   │   ├── PrivateMessageMapper.java       # 私信、群聊、表情
│       │   │   │   └── DeepSeekCustomerServiceMapper.java # 客服聊天历史（写入/查询）
│       │   │   ├── AmiliCustomerService/        # 客服图标资源（医狗客服.png）
│       │   │   └── service/                  # 业务逻辑层
│       │   │       ├── VideoService.java               # 视频、高并发点赞、AI 审核逻辑
│       │   │       ├── VideoFileService.java           # 文件存储、ffprobe 检测、封面/私信媒体
│       │   │       ├── UserInformationService.java     # 注册登录、违禁词净化
│       │   │       ├── DynamicService.java             # 动态业务
│       │   │       ├── PrivateMessageService.java      # 私信/群聊流程、群主转让与解散
│       │   │       ├── DeepSeekCustomerServiceService.java # 客服系统提示词与流式回答
│       │   │       └── DeepSeekTest.java               # Spring AI 底层调用封装
│       │   └── resources/
│       │       └── application.properties              # 全局配置（数据库/Redis/AI/视频路径）
│       └── test/                                         # 测试代码
│
└── frontend/                       # Vite 前端（原生 HTML/CSS/JS 多页面）
    ├── package.json                # 前端依赖与 dev/build/preview 脚本
    ├── vite.config.js              # 多页面入口 + 开发代理（/api、/captcha、/checkCaptcha、/videos）
    ├── .env.development            # 后端地址 VITE_BACKEND（代理目标）
    ├── nginx.conf.example          # 生产部署参考（静态托管 + 反向代理，同源）
    ├── src/
    │   └── vite-plugin-absolute-assets.js  # 构建期插件：把相对资源引用改写为绝对路径
    ├── public/                     # 静态资源，原样托管在站点根目录
    │   ├── css/                    # 样式表
    │   │   ├── vars.css            # 浅色主题变量
    │   │   ├── dark.css            # 深色模式覆盖
    │   │   ├── style.css           # 全局通用样式（顶栏、播放器、评论）
    │   │   ├── channel.css         # 频道页样式
    │   │   ├── pm.css              # 私信/群聊样式
    │   │   ├── register.css        # 登录/注册页样式
    │   │   ├── shorts.css          # 短视频滑动流样式
    │   │   └── customer-service.css # 悬浮客服气泡与聊天面板样式
    │   ├── js/                     # 逻辑脚本（全局 IIFE，加载顺序：theme.js → common.js → 页面脚本）
    │   │   ├── common.js           # 全局请求封装、导航/侧栏渲染、通知轮询、加载客服组件
    │   │   ├── theme.js            # 深色/浅色主题切换记忆
    │   │   ├── customer-service.js # 悬浮智能客服：流式聊天、历史、入口链接（游客可用）
    │   │   ├── home.js             # 首页视频流渲染 + 悬浮 AI 助手
    │   │   ├── watch.js            # 播放页、嵌套评论、点赞、AI 总结
    │   │   ├── shorts.js           # 短视频滑动、IntersectionObserver 预加载
    │   │   ├── message.js          # 私信/群聊、轮询、AI 思考气泡
    │   │   ├── profile.js          # 频道页、收藏夹、关注与粉丝
    │   │   ├── upload.js           # 分片上传、浏览器端时长兜底检测
    │   │   ├── dynamic.js          # 动态发布与本地镜像
    │   │   ├── history.js          # 观看历史列表
    │   │   ├── login.js            # 登录与验证码
    │   │   ├── register.js         # 注册
    │   │   └── comment.js          # 评论组件（历史遗留）
    │   ├── emoji/                  # 私信表情图片
    │   ├── images/                 # 页面插图（含客服气泡用的 cs-avatar.png）
    │   └── *.png                   # logo 等图片资源
    └── *.html                      # 多页面入口（Vite 逐个注册为构建入口）
        ├── index.html              # 首页（视频流）
        ├── watch.html              # 播放页
        ├── shorts.html             # 短视频流
        ├── message.html            # 私信与群聊
        ├── profile.html            # 个人/他人频道页
        ├── dynamic.html            # 动态广场
        ├── upload.html             # 视频上传
        ├── history.html            # 观看历史
        ├── login.html              # 登录
        └── register.html           # 注册
```

## 🗄 数据表总览

| 表名 | 用途 | 关键设计 |
|---|---|---|
| `user_information` | 用户 | user_id 为 13 位随机主键，username 唯一 |
| `prohibit_words` | 违禁词 | 存放色情、暴力等词汇，用于昵称/私信拦截 |
| `video` | 视频 | 自增主键，含 `is_short`、`duration_sec`、`cover_path` |
| `video_like` | 视频点赞 | 联合主键（video_id, user_id） |
| `video_comment` | 视频评论 | parent_id 自关联，支持嵌套回复 |
| `comment_like` | 评论点赞 | 联合主键（user_id, comment_id） |
| `dynamic` | 动态 | - |
| `content_comments` | 动态评论 | 与视频评论相互独立 |
| `private_message` | 私信 | is_read 标记 + 软删除/撤回标记 |
| `chat_group` | 群聊 | 记录群主、创建时间 |
| `group_member` | 群成员 | 关联群与用户 |
| `group_message` | 群消息 | 支持文字/图片/视频/表情 |
| `subscription` | 关注关系 | 联合主键（fan_id, up_id） |
| `playlist` | 收藏夹 | uk_playlist_name 防止同一用户重名 |
| `playlist_video` | 收藏夹内容 | 联合主键（playlist_id, video_id） |
| `notification` | 通知 | is_read 标记 + 索引优化 |
| `watch_history` | 观看历史 | 联合主键（user_id, video_id） |
| `emoji_item` | 表情 | 记录表情文件路径与名称 |
| `customer_service_history` | 客服聊天历史 | `msg_id` 13 位主键，按 `user_id` + `session_id` 归类，`role` 为 user/assistant |

> **客服表初始化**：这张聊天历史表没有放进 `sql/` 目录（它是在初始 schema 定稿后才加的）。使用智能客服前，先执行一次下面的建表语句：
>
> ```sql
> CREATE TABLE IF NOT EXISTS customer_service_history (
>     msg_id      VARCHAR(13)  NOT NULL COMMENT '13 位消息 ID（主键）',
>     user_id     VARCHAR(64)  NOT NULL COMMENT '真实 userId，或 guest_xxx 临时 ID',
>     session_id  VARCHAR(64)  NOT NULL COMMENT '同一轮对话共用的会话 ID',
>     role        VARCHAR(16)  NOT NULL COMMENT 'user=用户提问 / assistant=客服回答',
>     contents    TEXT         NOT NULL COMMENT '消息正文（入口标记原样保存）',
>     create_time DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
>     PRIMARY KEY (msg_id),
>     KEY idx_cs_user_session (user_id, session_id, create_time)
> ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
> ```

## 📡 接口总览

> **全局约定：**
> 1. 统一响应体为 `Result{code, success, message, data}`。
> 2. 除特别说明外，所有接口通过 `@RequestParam` 接收参数。前端直接用 **Query String**（GET/DELETE）或 **application/x-www-form-urlencoded**（POST）提交。
> 3. 文件上传接口使用 `multipart/form-data`。
> 4. 标注 **(Streaming)** 的接口返回 `Flux<String>`，前端必须用 `ReadableStream` 处理流式输出。

---

### 🤖 AI 对话与智能分析 `/api/deepseek`
*深度集成 Spring AI，把数据库内容转成上下文喂给大模型（NL2SQL 逻辑）。*

| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| GET | `/stream` | `question` | 标准 AI 流式问答（打字机效果）**(Streaming)** |
| GET | `/ask/deepseek` | `question` | 标准 AI 阻塞式问答 |
| GET | `/analyze/likes` | `question` | 把全站点赞记录喂给 AI 做总结或查询 **(Streaming)** |
| GET | `/analyze/user` | `question` | 把全站用户信息喂给 AI，支持条件检索 **(Streaming)** |
| GET | `/analyze/dynamic/comments` | `question` | 把动态评论喂给 AI 做分析 **(Streaming)** |
| GET | `/analyze/private/message/emoji` | `question` | 把表情库喂给 AI 做查询 **(Streaming)** |
| GET | `/analyze/video/comments` | `vid`, `question` | 提取某视频下全部评论交给 AI 总结 **(Streaming)** |
| GET | `/analyze/private/message/member` | `groupId`, `question` | 把群成员信息喂给 AI 做查询 **(Streaming)** |

---

### 💬 DeepSeek 智能客服 `/api/deepseek/customer/service`
*全站悬浮客服助手，支持游客（前端把临时 `guestId` 当作 `userId` 发送）。*

| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| POST | `/response/question` | `question` | 向客服提问，返回 `Flux<String>`，含 `[去搜索](/index.html#search)` 这样的入口标记 **(Streaming)** |
| POST | `/history/write` | `msgId`, `userId`, `sessionId`, `role`, `contents` | 把一条聊天消息写入 `customer_service_history` |
| GET | `/history/select` | `userId`, `sessionId` | 按时间正序加载某一轮对话的历史 |

---

### 👤 用户模块 `/api/user`

| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| POST | `/create/user/account` | `username`, `password`, `nickname`, `email`, `phone` | 注册账号（自动生成 13 位 userId） |
| POST | `/login` | `username`, `password`, `captcha` | 登录（强制校验 Session 中的验证码） |
| GET | `/select/me/follow` | `me` | 查询我关注的人（返回列表） |
| GET | `/select/me/fans` | `me` | 查询关注我的人（返回列表） |
| POST | `/follow` | `me`, `upId` | 关注某人（自动拦截重复关注） |
| POST | `/unfollow` | `me`, `upId` | 取关某人（未关注时返回 0 行，不算错误） |
| GET | `/check/nickname` | `nickname`, `userId` | 注册/改名前预检昵称是否含违禁词 |
| POST | `/edit/nickname` | `newNickname`, `userId` | 用户主动修改昵称 |
| POST | `/edit/prohibited/nickname`| `userId` | 强制净化违规昵称（重置为随机 ID） |
| GET | `/clean/all/prohibited` | 无 | **【管理员】** 全库扫描并重置违规昵称 |

---

### 🎬 视频与点赞模块 `/api/video`

#### 视频上传与查询
| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| POST | `/upload/file` | `userId`, `title`, `file`(Multipart), `clientDurationSec`, `clientVertical` | **推荐**：真实文件上传到磁盘（支持前端时长兜底） |
| POST | `/upload` | `userId`, `title`, `videoPath` | 兜底方案：仅在服务端登记一个视频路径字符串 |
| GET | `/select/videos/upinfor` | 无 | 查询全站视频（关联 UP 昵称、头像、点赞数） |
| GET | `/select/video/single/infor`| `id` | 按 ID 查询单个视频详情 |
| GET | `/select/like` | `keyword` | 按标题模糊搜索视频（内置 Sleep 防刷机制） |
| POST | `/edit/title` | `newTitle`, `id`, `userId` | 修改自己的视频标题 |
| DELETE | `/delete/videos` | `id`, `userId` | 删除自己的视频 |
| POST | `/upload/cover` | `videoId`, `userId`, `file`(Multipart) | 上传/更换视频封面 |
| POST | `/check/video/title` | `videoId` | 单独触发视频标题违禁词检测 |

#### 播放与点赞
| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| POST | `/add/view` | `id` | 视频观看数 +1（返回增加后的真实观看数） |
| GET | `/select/like/count` | `id`, `userId` | 查询点赞数及当前用户是否已点赞 |
| POST | `/add/like` | `id`, `userId` | 点赞（MySQL 为主，Redis 拦截高并发重复点击） |
| POST | `/cancel/like` | `id`, `userId` | 取消点赞（直接把 Redis 计数重置为 MySQL 最新值） |

#### 评论与嵌套回复
| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| GET | `/get/all/comments` | `videoId`, `userId`(可选) | 查询全部视频评论（含点赞数与当前用户是否点赞） |
| POST | `/add/my/comments` | `commentId`, `videoId`, `userId`, `content`, `parentId`(可选) | 发表评论（`parentId` 有值表示嵌套回复） |
| POST | `/add/comment/like` | `me`, `commentId` | 评论点赞/取消（开关逻辑） |
| DELETE | `/delete/my/comments` | `myUserId`, `videoId`, `commentId` | 删除自己的评论 |
| POST | `/edit/my/comments` | `newContent`, `commentId`, `myUserId` | 编辑自己的评论 |

#### 其它（观看历史、短视频、AI 审核）
| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| GET | `/select/short` | `size`, `offset` | 获取短视频流（按热度 `views*0.3+likes*0.7` 排序） |
| GET | `/select/history` | `userId` | 查询观看历史（最多 200 条） |
| POST | `/insert/history` | `userId`, `videoId` | 写入观看历史（`ON DUPLICATE KEY UPDATE` 刷新时间） |
| POST | `/delete/auto/prohibited/comment` | `videoId` | 触发 DeepSeek 静默审核并自动删除违规评论 |

---

### 📁 收藏夹与通知 `/api/video`

| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| POST | `/create/like/format` | `pList`, `userId`, `name`, `description`, `isPublic` | 新建收藏夹 |
| POST | `/add/to/like` | `pList`, `videoId` | 把视频加入收藏夹 |
| GET | `/select/like/format` | `owner`, `viewer`, `videoId` | 查询某人的收藏夹（含视频数及该视频是否已收藏） |
| GET | `/select/like/format/videos`| `pList` | 查询某收藏夹内的全部视频 |
| POST | `/edit/like/format/public` | `pList`, `userId`, `isPublic` | 修改收藏夹公开/私有状态 |
| DELETE | `/remove/from/like` | `pList`, `videoId` | 从收藏夹移除单个视频 |
| DELETE | `/delete/like` | `pList`, `userId` | 删除整个收藏夹 |
| GET | `/notify` | `me`, `size`, `offset` | 获取通知列表（点赞、评论、关注等） |
| POST | `/notify/read/all` | `me` | 把所有发给我的未读通知标为已读 |

---

### 💬 私信与群聊 `/api/private_message`

#### 私信基础
| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| GET | `/select/message` | `a`, `b` | 加载两人之间的完整双向聊天记录 |
| GET | `/select/inbox` | `me` | 加载收件箱（每个会话的最后一条消息 + 未读数，窗口函数） |
| GET | `/count/unread` | `me` | 查询别人发给我未读消息总数 |
| POST | `/send` | `PrivateMessage` 实体 | 发送文字私信（`fromUser`, `toUser`, `contents`） |
| POST | `/upload/media` | `file`(Multipart) | 上传私信图片/视频到磁盘，返回 `mediaPath` |
| POST | `/send/picture/video` | `PrivateMessage` 实体 | 发送图片/视频私信（携带上一步的 `mediaPath`） |
| POST | `/send/emoji` | `PrivateMessage` 实体 | 发送表情私信（携带 `mediaPath`） |
| GET | `/emoji/list` | 无 | 获取可用表情列表 |
| POST | `/withdraw/private/message` | `msgId`, `userId`, `timeWithdraw` | 撤回私信（前端一般传 120 秒内的消息） |
| POST | `/delete/private/message` | `msgId`, `userId` | 单方面软删除私信（不影响对方） |

#### 群聊与 AI 助手
| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| POST | `/establish/group` | `groupName`, `ownerId` | 创建群（后端自动生成 `groupId`） |
| POST | `/add/member` | `groupId`, `userId`, `fromUser` | 邀请成员（自动给被邀请人发通知） |
| POST | `/remove/member` | `groupId`, `userId`, `groupOwner` | 群主踢人 |
| GET | `/select/my/groups` | `me` | 查询我加入的群 |
| GET | `/select/group/message` | `groupId` | 查询群聊记录 |
| POST | `/add/group/message` | `msgId`(可选), `groupId`, `fromUser`, `contents`, `msgType`, `mediaPath` | 发送群消息（文字/图片/表情） |
| POST | `/exit/group` | `groupId`, `userId` | 退群（群主退出触发随机转让或自动解散） |
| GET | `/select/group/member` | `groupId` | 查询群成员列表 |
| GET | `/select/group/message/deepseek` | `question`, `groupId` | **核心 AI**：DeepSeek 读取群聊上下文并流式作答 **(Streaming)** |

---

### 🧩 其它辅助接口

| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| GET | `/api/dynamic/dynamic/select/all` | `id`, `content`, `createTime` | 精确匹配查询动态 |
| POST | `/api/dynamic/dynamic/write` | `content`, `id`, `userId` | 发布动态 |
| DELETE | `/api/dynamic/dynamic/delete` | `id`, `createTime` | 删除动态 |
| GET | `/captcha` | 无 | 生成 4 位图形验证码（存入 Session） |
| GET | `/checkCaptcha` | `inputCode` | 校验验证码是否正确 |
| GET | `/api/redis/get` | 无 | Redis 连通性测试 |

---

### 💡 核心响应示例

**1. 视频点赞成功（POST `/api/video/add/like`）**
```json
{
  "code": 200,
  "success": true,
  "message": "Liked successfully",
  "data": {
    "like_count": 128,
    "liked": true
  }
}
```

## 🧠 排错与踩坑指南

在开发过程中，我们总结了大量复杂全栈场景下的排错经验（详见 `Skill.txt`）：
1. **AI 流式输出防抖**：不要用特征文字（如"思考中…"）作为状态载体。应使用 `msgType='ai_thinking'` 标记并在渲染时过滤。前端必须加 `aiLock` 状态锁，防止轮询与流式请求冲垮主线程。
2. **异常兜底**：点击没反应时，按 `F12` 看 Network 是不是一片红色 500。Spring AI 的 `.stream()` 调用必须捕获异常，防止底层 500 堆栈直接抛给前端。
3. **外键与脏数据**：建群邀请成员时，如果前端把后端 `message` 静默吞掉，会造成"假成功"。错误应通过 `alert` 明确暴露，后端要用 `@Transactional` 保证一致性。
4. **SSE 接口 400 排查**：遇到 `WebClientResponseException: 400 Bad Request`，极可能是喂给 AI 的上下文过长（`num_ctx` 溢出），或模型不支持 Tool Calling。
5. **字符串匹配与空值陷阱**：编写违禁词全库净化逻辑时，要防止空 `nickname` 导致 `Map.of()` 抛 NullPointerException。另外净化接口的 `Controller` 必须对 `Service` 返回的 `message` 字符串做精确匹配（例如包含"已重置"），否则会出现"数据库已改、页面统计仍是 0"的假象。
6. **客服提示词与入口链接**：网站地图必须通过 `client.prompt().system(systemPrompt).user(question)` 传入——写成 `.prompt(systemPrompt)` 会把整段提示词当作用户输入，路由规则被忽略。前端只有当一个 `path` 命中站点 `.html` 路径白名单时，才把 `[label](path)` 转成真正的 `<a>`；绝不能把模型返回的原始路径直接塞进 `href`（外链 / XSS 风险）。

## 📄 许可证

本项目以 [MIT License](LICENSE) 开源，你可以自由使用、修改和分发，但需保留版权声明。
