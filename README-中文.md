
***

# YouTube AI

[![CI](https://github.com/Kitaajya/Youtube_AI/actions/workflows/ci.yml/badge.svg)](https://github.com/Kitaajya/Youtube_AI/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

一个从零搭建的视频社区网站，采用前后端分离架构，深度集成 AI 与高并发设计。在群聊和私信中都可以删除/撤回发错的消息！

*这是一个个人学习练习项目，与 YouTube 官方没有任何关系。*

项目涵盖了完整的功能模块：AI 问答、视频上传/播放/点赞/评论、短视频流、动态社交、私信（含群聊）、关注/粉丝、收藏夹、通知、观看历史等；此外还有 **游戏创作者生态**（浏览器游戏工坊、功能空间游戏包上传、游戏中心下载/评论与沙箱在线试玩）和 **在线算法刷题平台**（100 题题库、五种语言、随机生成测试用例、模拟考试通过后授予游戏创作者身份）。前端是原生 HTML/CSS/JS 多页面应用，后端基于 Spring Boot + Spring AI + MyBatis + MySQL + Redis。已内置 DeepSeek 配置！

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

### 🪙 油币投币模块
- **投币（boost）**：像 B 站一样给视频投「油币」，每人默认 100 枚；`user_information.boost` 是个人钱包，`video.boost` 是该视频收到的油币数。
- **原子性**：投币者的扣币与视频的收币在一条 `UPDATE ... JOIN` 中完成，余额不足时整条语句不生效，避免并发超扣。
- **规则**：单次 1~3 枚，同一个视频每人最多累计投 3 枚，不能给自己投；投币记录写入 `boost_record`，并给 UP 主发送通知。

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

### 🎮 游戏工坊、功能空间与游戏中心
- **创作者发布门槛**：只有 `user_information.is_game_creator = 1` 的用户（通过算法考试获得，见下文）才能调用 `/api/function/*` 的游戏发布接口；其他用户可浏览、下载、试玩、评论。
- **游戏工坊（`studio.html`）**：浏览器内编辑单文件 HTML5 游戏，使用本地内置的 CodeMirror 5（离线可用）。内置多套模板，沙箱 iframe 实时预览，草稿自动保存，可导出 `.html`，并支持**一键发布**：可选上传封面，不上传则用 canvas 自动生成 640×360 渐变封面，把作品打包成 `作品名.html` 上传游戏包、调用 `/add/game` 登记并自动上架。
- **功能空间（`function.html`）**：创作者的创作与管理页面，提供封面、宣传视频、游戏包上传（`multipart`）、版本号维护、改名/改简介、上架/下架，以及替换文件时旧文件的自动清理。
- **游戏包存储与下载**：游戏包保存在 `game.storage.dir` 目录，不做静态资源暴露。`/select/game` 返回下载地址、文件大小并累加下载计数；`/download/game` 以流式附件下载（UTF-8 文件名 `游戏名.ext`）。
- **沙箱在线试玩**：游戏包为 `.html` / `.htm`（如游戏工坊导出的作品）时，详情页出现「▶ 在线试玩」按钮。`/play/game` 内联输出文件并附带 `Content-Security-Policy: sandbox allow-scripts allow-pointer-lock allow-modals allow-popups`——脚本与画布在不透明源中运行，读不到本站 Cookie/存储，也调不动本站接口，且不增加下载计数。
- **游戏评论**：每个游戏支持楼中楼评论（`parent_id` 自关联）、编辑、删除与评论计数，`comment_id` 为 13 位随机串；游戏或用户删除时级联删除。

### 🧮 在线算法刷题平台
- **题库**：100 题（55 简单 / 30 中等 / 15 困难），由 `sql/14_algorithm_bank.sql` 导入；每道题的 `question_answer` 存 JSON：`gen`（Python 随机测试数据生成器）+ `sol`（Python 参考解法）。支持按难度（简单/中等/困难）筛选、按标题或题号搜索。
- **五种语言**：C、C++、Java、C#、Python，带初始代码模板；草稿按「题目 × 语言」自动存 `localStorage`；Ctrl+Enter 提交、Ctrl+' 运行。
- **每次运行随机生成测试用例**：按题目的 `testcase_count`（题库中为 10~20 组）实时生成。`AlgorithmJudgeService` 启动独立 Python 进程运行 `harness.py`：把 `gen` 与隔离的 `random` 模块 `exec` 后捕获标准输入，再用这组输入 `exec` 参考解 `sol` 得到期望输出；用例以 base64 的 `输入\t输出` 形式回传，避免测试数据中的任意字符与分隔符冲突。
- **独立编译运行**：每次提交使用独立临时目录；C/C++ 用 `gcc/g++ -O2`，Java 用 `javac -encoding UTF-8` + `java -Xmx… -cp . Main`（类名必须为 `Main`），C# 动态生成 `app.csproj`（`net10.0`）+ `dotnet build -c Release` + `dotnet out/app.dll`，Python 用 `python -X utf8 -I main.py`。超时 = 题目时限 + 语言启动宽限（C/C++ 300ms、Python 700ms、Java/C# 1100ms），超时后强杀进程树（`taskkill /F /T`）；输出上限 128KB；结果为 `AC / WA / TLE / RE / CE` 并清理编译信息中的绝对路径。答案比较会统一换行符、去掉行尾空白和首尾空行。
- **快速自测与提交**：`/run` 带 `customInput` 时只运行一次并回显 stdout/stderr（不比对）；不带时随机抽 `min(3, testcase_count)` 组快速判题，只返回第一个失败用例的输入/期望/实际输出。`/submit` 跑全部用例，不泄露隐藏测试数据。
- **模拟考试**：`/exam/start` 随机抽 2 道简单 + 1 道中等 + 1 道困难（分值 2/2/3/4，共 11 分），限时 60 分钟；若已有进行中且未超时的考试则直接复用。每题仅**首次 AC** 计分（重复提交不重复加分）。考试页显示倒计时、总分、每题得分状态与历史记录，倒计时归零自动交卷；`overview`/`current`/`history` 访问时会惰性结算已超时考试（`status = 2`），部分得分照常计入。
- **游戏创作者身份**：考试总分 ≥ 4 时判定通过，并把 `user_information.is_game_creator` 置 1（幂等，超时结算时也会补发），解锁游戏工坊/功能空间的发布能力。

## 🛠 技术栈

| 层次 | 技术 |
|---|---|
| **AI 引擎** | Spring AI · Ollama / DeepSeek API（SSE 流式响应） |
| 后端 | Java 21 · Spring Boot 4.x · Spring MVC |
| **缓存层** | Redis（StringRedisTemplate 用于点赞拦截与计数） |
| 持久层 | MyBatis（注解式 SQL）· MySQL 8（InnoDB / utf8mb4） |
| 前端 | 原生 HTML / CSS / JavaScript（多页面），Vite 用于开发代理与构建 |
| 编辑器 | CodeMirror 5（离线内置于 `frontend/public/vendor/codemirror`） |
| 判题引擎 | Python 3 `harness.py` + 本机工具链：MinGW `gcc/g++`、JDK `javac/java`、`dotnet`（C#）、`python` |
| 其它 | Lombok · Multipart 文件存储 · Caffeine（本地缓存） |

## 🚀 快速开始

### 环境要求
- JDK 21+
- Node.js 18+（前端 Vite 开发服务器与构建）
- MySQL 8.0+
- Redis（点赞模块需要）
- Spring AI 支持的模型环境（例如本地 Ollama 运行 deepseek-r1:8b / qwen2.5-coder，或配置好的 API Key）
- Python 3.8+（算法判题 harness 运行环境，同时作为 Python 提交的解释器）
- 判题工具链（仅使用算法平台时需要）：C/C++ 的 `gcc` / `g++`、Java 的 JDK、C# 的 .NET SDK（`dotnet`，目标框架由 `algorithm.judge.dotnet.tfm` 配置，默认 `net10.0`）

### 1. 初始化数据库
按文件名顺序执行 `sql/` 目录下的脚本，创建 `youtube` 数据库及所有表：

```bash
mysql -u root -p < sql/01_schema.sql                # 基础表
mysql -u root -p < sql/02_fix_collation.sql         # 修复排序规则
# 03 ... 13 同样按文件名顺序执行，其中新增模块对应：
mysql -u root -p < sql/11_game_center.sql           # 游戏中心表
mysql -u root -p < sql/12_game_comment.sql          # 游戏评论表
mysql -u root -p < sql/13_game_upload.sql           # game_center 的游戏包/版本字段
mysql -u root -p < sql/13b_algorithm_platform.sql   # algorithm / exam_record / exam_question / submission + is_game_creator
mysql -u root -p < sql/14_algorithm_bank.sql        # 100 道算法题库（必须在 13b 之后执行）
mysql -u root -p < sql/15_boost.sql                 # 油币钱包字段、视频获币字段与投币流水表（可重复执行）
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

# 视频与游戏包存储目录（需提前创建；游戏包不做静态资源暴露）
video.storage.dir=D:/videos/Video_Bilibili_Practice/videos
game.storage.dir=D:/videos/Video_Bilibili_Practice/games

# Spring AI 配置（本地 Ollama 示例）
spring.ai.ollama.base-url=http://localhost:11434
spring.ai.ollama.chat.model=deepseek-r1:8b

# 算法判题工具链（Windows 示例指向 Dev-Cpp 自带 MinGW64；其余命令从 PATH 查找）
algorithm.judge.gcc=E:/DevCpp/Dev-Cpp 5.11/Dev-Cpp/MinGW64/bin/gcc.exe
algorithm.judge.gpp=E:/DevCpp/Dev-Cpp 5.11/Dev-Cpp/MinGW64/bin/g++.exe
algorithm.judge.javac=javac
algorithm.judge.java=java
algorithm.judge.python=python
algorithm.judge.dotnet=dotnet
algorithm.judge.dotnet.tfm=net10.0
```

### 3. 启动（前后端分离）

项目已拆分为 `backend/`（Spring Boot API）和 `frontend/`（Vite 多页面前端），需要**分别启动**。

### 🖥️ 桌面客户端

项目提供两种独立窗口的桌面方案，**推荐方案 A**。

#### 方案 A：Edge 应用模式（推荐，无需 exe）

用系统自带的 Microsoft Edge 以 `--app` 模式打开应用，得到**无地址栏、无标签栏的独立窗口**，体验接近原生客户端。因为它不使用未签名的 exe，所以不会被 Windows SmartScreen / 360 / EDR 拦截——适合安全软件管控严格、不允许运行未知 exe 的机器。

**使用步骤**：

1. **直接双击桌面上的 `Youtube_AI` 图标**即可启动（无黑框、无窗口闪现、不依赖脚本宿主）。
2. 快捷方式直接指向 `msedge.exe`：以 `--app` 模式打开 `desktop/edge-app/splash.html` 启动画面（独立的 `_browserdata` 用户数据目录）；页面探测到本地 8080 就绪后自动跳转到应用首页。
3. 后端由 Windows 计划任务 **`YoutubeAI-Backend`** 在用户登录 15 秒后以 `javaw.exe` 静默拉起（GUI 进程，无任何控制台窗口），崩溃自动重试 3 次。手动启动/重启：`schtasks /run /tn YoutubeAI-Backend`。
4. 诊断用（会显示控制台输出）：项目内 `desktop/edge-app/Youtube_AI.bat`、`run-backend.bat`；重装/迁移后可在项目根执行 `desktop/edge-app/注册开机自启.ps1` 重建计划任务（见该目录说明）。

说明：
- 使用独立的用户数据目录 `desktop/edge-app/_browserdata`（项目目录内，不写 C 盘），与日常浏览隔离。
- 后端日志在 `desktop/edge-app/backend.log`；`launch.log` 为旧脚本启动器的日志。
- 前置条件同下（JDK 21 + MySQL + Redis + Ollama，后端 jar 已打包）；当前任务使用本机 `C:\Program Files\Java\jdk-24\bin\javaw.exe`，换 JDK 路径后需重建计划任务。
- 关闭窗口后后端进程继续运行（下次秒开）；如需彻底关闭，在任务管理器结束 `javaw.exe` 即可。为什么不用 VBS 启动器：本机安全软件会静默拦截资源管理器双击触发的脚本宿主进程，导致"点了没反应"。

#### 方案 B：Electron 独立 exe（备选）

项目也提供基于 Electron 的独立 Windows 桌面客户端，双击即用、有独立窗口和任务栏图标，体验类似 B 站客户端。客户端会自动拉起本机 Spring Boot 后端，无需手动开两个终端。

> 注意：exe 未做代码签名，在开启 SmartScreen / 360 主防的机器上可能被拦截。若遇到"双击没反应 / 闪退"，请改用上面的方案 A，或将 exe 加入 360 白名单并允许 SmartScreen 运行。

**前置条件**：JDK 21、MySQL、Redis、Ollama 已安装并可正常启动（AI 功能依赖 Ollama），且后端 jar 已打包：

```bash
cd backend && ./mvnw clean package -DskipTests    # Windows 用 mvnw.cmd
# 产物：backend/target/Youtube-0.0.1-SNAPSHOT.jar
```

**开发模式运行**（改代码后即时生效）：

```bash
cd desktop
npm install
npm start
```

**打包成独立 exe**（输出 `desktop/dist-portable/`，单文件绿色版）：

```bash
cd desktop
npm run dist
# 产出：dist-portable/Youtube_AI 1.0.0.exe —— 约 168MB 单文件，内含全部依赖
# 已复制到 desktop/release/Youtube_AI_桌面版.exe，双击即用
```

> 交付形态说明：采用 **portable 单文件** 而非 NSIS 安装包。原因是本环境无法执行打包过程中生成的临时 exe（NSIS 需要执行它来提取卸载程序），导致 NSIS 安装包只有 259KB 的空壳，运行时报 "Error writing temporary file"。portable 方案不依赖该步骤，产出的单文件已验证内嵌完整数据（约 168MB），双击即可运行，无需安装。

> 打包产物（exe / win-unpacked 等）未纳入 Git，克隆后需按上面的命令自行生成。日常使用推荐方案 A，无需打包。

双击 `Youtube_AI_桌面版.exe` 即可启动，无需安装、无需解压到固定目录。启动流程：显示启动页 → 检测 MySQL/Redis/Ollama 并提示 → 检测 8080 端口，未启动则自动拉起后端 jar → 后端就绪后打开主窗口。退出客户端时会同时关闭它拉起的后端进程。

**配置**：`desktop/config.json` 可调整后端端口、jar 路径、启动超时、依赖进程名等。客户端会把打包内的 `frontend-dist` 覆盖给 Spring 的静态资源目录，因此安装后无需依赖开发目录。

**常见问题**：若提示"后端启动超时"，多半是 MySQL/Redis 未启动或 8080 被占用，启动页/弹窗会显示后端日志末尾帮助定位。需要保持 AI 功能时，请确认 Ollama 已加载 `deepseek-r1:8b` 模型。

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
├── sql/                            # 数据库脚本（01..14；13b = 算法平台建表，14 = 题库）
│   └── algorithm_seed.py           # 100 道题库的生成/校验脚本（产出 14_algorithm_bank.sql）
├── LICENSE                         # 开源许可证
├── README.md                       # 项目文档（英文版）
├── README-中文.md                   # 项目文档（中文版）
├── cs-avatar.png                   # 智能客服图标（文档预览用）
├── startYoutubeAI-分离版.bat        # 一键启动（分离版，推荐）
│
├── desktop/                        # 桌面客户端
│   ├── edge-app/                   # 方案A：Edge 应用模式（推荐，无需 exe）
│   │   ├── splash.html              # 启动画面页（后端就绪后自动跳转首页）
│   │   ├── 注册开机自启.ps1          # 注册计划任务：登录后 javaw 静默拉起后端
│   │   ├── 创建桌面快捷方式.vbs      # 在桌面生成指向 Edge 的静默快捷方式
│   │   ├── Youtube_AI.vbs           # 备用隐藏启动器（安全软件拦脚本宿主的机器不可用）
│   │   ├── Youtube_AI.bat           # 诊断用：带控制台输出的启动器
│   │   ├── run-backend.bat         # 后台拉起 Spring Boot 后端
│   │   ├── launch.vbs              # 备用启动器（可能被安全策略拦截）
│   │   ├── 创建桌面快捷方式.vbs     # 备用：生成桌面图标
│   │   └── app.ico                 # 快捷方式图标
│   ├── package.json                # 方案B：Electron + electron-builder 配置
│   ├── config.json                 # 后端端口/jar 路径/依赖检测等配置
│   ├── main.js                     # 主进程：窗口管理 + 自动拉起后端
│   ├── preload.js                  # 预加载桥接
│   ├── splash.html                 # 启动页
│   └── icons/                      # 应用图标（PNG/ICO）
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
│       │   │   │   ├── RedisController.java            # Redis 连通性测试
│       │   │   │   ├── FunctionSpaceController.java    # 游戏中心/功能空间：上传、发布、试玩、下载
│       │   │   │   ├── GameController.java             # 已上架游戏列表与详情
│       │   │   │   ├── GameCommentController.java      # 游戏评论与楼中楼回复
│       │   │   │   └── AlgorithmExamController.java    # 算法刷题与模拟考试接口
│       │   │   ├── entity/                   # 数据库实体（User、Video、PrivateMessage…）
│       │   │   ├── mapper/                   # MyBatis 注解 SQL 接口（无 XML）
│       │   │   │   ├── UserInformationMapper.java      # 用户、关注、违禁词、is_game_creator
│       │   │   │   ├── VideoMapper.java                # 视频、评论、点赞、收藏夹、通知、历史
│       │   │   │   ├── DynamicMapper.java              # 动态与评论
│       │   │   │   ├── PrivateMessageMapper.java       # 私信、群聊、表情
│       │   │   │   ├── DeepSeekCustomerServiceMapper.java # 客服聊天历史（写入/查询）
│       │   │   │   ├── FunctionSpaceMapper.java        # game_center 及游戏包/版本/封面字段
│       │   │   │   ├── GameMapper.java                 # 已上架游戏的公开查询
│       │   │   │   ├── GameCommentMapper.java          # 游戏评论
│       │   │   │   └── AlgorithmExam.java              # 题库、模拟考试、提交记录、创作者身份
│       │   │   ├── AmiliCustomerService/        # 客服图标资源（医狗客服.png）
│       │   │   └── service/                  # 业务逻辑层
│       │   │       ├── VideoService.java               # 视频、高并发点赞、AI 审核逻辑
│       │   │       ├── VideoFileService.java           # 文件存储、ffprobe 检测、封面/私信媒体
│       │   │       ├── UserInformationService.java     # 注册登录、违禁词净化
│       │   │       ├── DynamicService.java             # 动态业务
│       │   │       ├── PrivateMessageService.java      # 私信/群聊流程、群主转让与解散
│       │   │       ├── DeepSeekCustomerServiceService.java # 客服系统提示词与流式回答
│       │   │       ├── DeepSeekTest.java               # Spring AI 底层调用封装
│       │   │       ├── FunctionSpaceService.java       # 游戏登记、上架/下架、下载与试玩准备
│       │   │       ├── GameFileService.java            # 游戏封面/宣传视频/游戏包上传与旧文件清理
│       │   │       ├── GameService.java                # 公开游戏查询
│       │   │       ├── GameCommentService.java         # 游戏评论业务
│       │   │       ├── AlgorithmExamService.java       # 练习/考试规则、计分、创作者授予、超时结算
│       │   │       └── AlgorithmJudgeService.java      # 编译运行用户代码、随机用例 harness、AC/WA/TLE/RE/CE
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
    │   │   ├── customer-service.css # 悬浮客服气泡与聊天面板样式
    │   │   ├── game.css            # 游戏中心详情页与沙箱试玩播放器
    │   │   ├── studio.css          # 游戏工坊编辑器、预览与发布弹窗
    │   │   ├── function.css        # 功能空间（创作者游戏/游戏包管理上传）
    │   │   └── algorithm.css       # 算法平台：总览、题库列表、做题页、考试、提交记录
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
    │   │   ├── game.js             # 游戏中心详情：在线试玩（沙箱 iframe）、下载、评论
    │   │   ├── studio.js           # 游戏工坊：CodeMirror 编辑、模板、预览、导出、发布
    │   │   ├── studio-templates.js # 游戏工坊内置 HTML5 游戏模板
    │   │   ├── function.js         # 功能空间：游戏包/封面上传与上架管理
    │   │   ├── algorithm.js        # 算法刷题/考试页：题库、做题视图、倒计时、提交记录
    │   │   └── comment.js          # 评论组件（历史遗留）
    │   ├── emoji/                  # 私信表情图片
    │   ├── vendor/
    │   │   └── codemirror/         # 本地内置的 CodeMirror 5（lib、模式、插件），供工坊与算法页离线使用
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
        ├── register.html           # 注册
        ├── game.html               # 游戏中心（详情、下载、沙箱试玩、评论）
        ├── studio.html             # 游戏工坊（创作/发布单文件 HTML5 游戏）
        ├── function.html           # 功能空间（创作者游戏/游戏包管理）
        └── algorithm.html          # 在线算法刷题与模拟考试平台
```

## 🗄 数据表总览

| 表名 | 用途 | 关键设计 |
|---|---|---|
| `user_information` | 用户 | user_id 为 13 位随机主键，username 唯一；`is_game_creator`（1=可发布游戏的创作者，算法考试 ≥4 分自动授予） |
| `prohibit_words` | 违禁词 | 存放色情、暴力等词汇，用于昵称/私信拦截 |
| `video` | 视频 | 自增主键，含 `is_short`、`duration_sec`、`cover_path` |
| `video_like` | 视频点赞 | 联合主键（video_id, user_id） |
| `boost_record` | 油币投币流水 | 记录 user_id/video_id/quantity，限制每视频每人累计最多 3 枚 |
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
| `game_center` | 游戏中心 | 自增 `game_id`、`is_public` 上架标记、简介、封面/宣传视频路径、`game_file_path` 游戏包、`file_size`、`version`、`score`（0~5）、`upload_count` |
| `game_comment` | 游戏评论 | `comment_id` 13 位主键，`parent_id` 自关联楼中楼，随游戏/用户级联删除 |
| `algorithm` | 算法题库 | `question_no` 唯一，`question_answer` 存 JSON `{gen, sol}`（Python 随机生成器 + 参考解），难度 1/2/3，`testcase_count`（10~1000）、`time_limit`、`memory_limit` |
| `exam_record` | 模拟考试场次 | `status` 0进行中 / 1已提交 / 2超时，`score` 0~11，`is_passed`（≥4 分），限时 60 分钟 |
| `exam_question` | 考试题目 | 每场 4 题（简单×2 + 中等×1 + 困难×1，分值 2/2/3/4）；`user_score` 仅首次 AC 写入 |
| `submission` | 判题提交记录 | `mode` 1练习 / 2考试，`language`、`code`、`status`（AC/WA/TLE/CE/RE）、`exam_id` 可空 |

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
>
> **算法平台与游戏表初始化**：`sql/11_game_center.sql`、`sql/12_game_comment.sql`、`sql/13_game_upload.sql` 负责游戏中心的表与字段；`sql/13b_algorithm_platform.sql` 创建 `algorithm`、`exam_record`、`exam_question`、`submission` 并补充 `user_information.is_game_creator`（可重复执行）。之后用 `sql/14_algorithm_bank.sql` 导入 100 道题（按 `question_no` 覆盖更新，可再次执行）；修改 `sql/algorithm_seed.py` 后重新生成 SQL 再导入即可更新题库。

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
| POST | `/boost` | `videoId`, `userId`, `quantity` | 投油币（1~3 枚，同一视频每人最多累计 3 枚，不能投自己） |
| GET | `/boost/info` | `videoId`, `userId`(可选) | 查询我的余额、视频获币数、我已投数量 |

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

### 🧮 在线算法刷题平台 `/api/algorithm`

*随机生成测试用例判题 + 60 分钟模拟考试。考试总分 ≥ 4（满分 11）即通过并授予 `is_game_creator = 1`。*

| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| GET | `/list` | `difficulty`(可选 1/2/3), `keyword`(可选), `userId`(可选) | 题库列表（带已通过状态，需传 `userId`）；关键词匹配标题或题号 |
| GET | `/detail` | `id`, `userId`(可选) | 题目详情（题面、难度、时限、支持语言等），**不返回** `question_answer` |
| GET | `/overview` | `userId` | 我的总览：题库总数、已解数、提交数、考试次数、最佳成绩、创作者身份、进行中考试 |
| POST | `/run` | `userId`, `questionId`, `language`, `code`, `customInput`(可选) | 临时测试：带 `customInput` 只运行一次回显输出；不带则随机抽 `min(3, testcase_count)` 组快速判题，返回首个失败详情 |
| POST | `/submit` | `userId`, `questionId`, `language`, `code`, `examId`(可选) | 提交代码跑全部 `testcase_count` 组随机用例；带 `examId` 为考试模式（首次 AC 计分） |
| GET | `/submissions` | `userId`, `questionId`(可选), `examId`(可选), `limit`(可选，默认 30) | 提交记录 |
| GET | `/exam/current` | `userId` | 当前进行中的考试（含剩余秒数与 4 道题；没有则 `data = null`） |
| POST | `/exam/start` | `userId` | 开始模拟考试（已有进行中且未超时的直接复用）；抽 简单×2 + 中等×1 + 困难×1，分值 2/2/3/4 |
| POST | `/exam/finish` | `examId`, `userId` | 交卷：结算总分，≥4 分记通过并授予游戏创作者身份 |
| GET | `/exam/history` | `userId` | 考试记录（按时间倒序） |

> `language` 取值为 `C`、`C++`、`Java`、`C#`、`Python`。Java 提交的类名必须为 `Main`；C# 使用 `class Program` 入口。

---

### 🎮 游戏中心 `/api/game`

*面向上架游戏（`is_public = 1`）的公开只读接口。*

| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| GET | `/select` | 无 | 已上架游戏列表（名称、简介、封面、评分、下载量等） |
| GET | `/info` | `gameId` | 单个游戏详情 |

---

### 💬 游戏评论 `/api/game/comment`

| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| GET | `/select` | `gameId` | 查询某游戏的全部评论（按 `parentId` 组织楼中楼） |
| GET | `/count` | `gameId` | 某游戏评论数 |
| POST | `/insert` | `commentId`, `gameId`, `userId`, `contents`, `parentId`(可选) | 发表评论（`commentId` 由前端生成 13 位随机串） |
| POST | `/update` | `commentId`, `userId`, `contents` | 编辑自己的评论 |
| POST | `/delete` | `commentId`, `userId` | 删除自己的评论 |

---

### 🧩 功能空间（创作者游戏发布）`/api/function`

*写操作仅面向游戏创作者（`is_game_creator = 1`），身份通过算法考试获得。*

| 方法 | 路径 | 参数 | 说明 |
| :--- | :--- | :--- | :--- |
| POST | `/upload/cover` | `file`(multipart) | 上传游戏封面，返回存储路径 |
| POST | `/upload/video` | `file`(multipart) | 上传宣传视频，返回存储路径 |
| POST | `/upload/package` | `file`(multipart) | 上传游戏包（如 `.zip` / 单文件 `.html`）；存放在 `game.storage.dir`，不静态暴露 |
| POST | `/add/game` | `gameName`, `gameIntroduction`, `coverPath`(可选), `videoPath`(可选), `gameFilePath`(可选), `version`(可选) | 登记新游戏（初始为未上架） |
| POST | `/edit/game/files` | `gameId`, `coverPath`(可选), `videoPath`(可选), `gameFilePath`(可选), `version`(可选) | 更新封面/视频/游戏包/版本，被替换的旧文件自动清理 |
| POST | `/success/is_public` | `gameId` | 上架游戏 |
| POST | `/fail/is_public` | `gameId` | 下架游戏 |
| POST | `/edit/game/name` | `gameId`, `newGameName` | 修改游戏名 |
| POST | `/edit/game/introduction` | `gameId`, `gameIntroduction` | 修改游戏简介 |
| GET | `/select/games` | 无 | 所有公开游戏（所有人可看） |
| GET | `/select/all/games` | 无 | 全部游戏（含未上架，功能空间管理用） |
| GET | `/select/game` | `gameId` | 游戏详情 + 下载计数 +1，返回 `downloadUrl` |
| GET | `/download/game` | `gameId` | 以流式附件真实下载游戏包（UTF-8 文件名，不计数） |
| GET | `/play/game` | `gameId` | 在线试玩 `.html` / `.htm` 游戏包，内联输出并附带 `CSP: sandbox` 响应头 |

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

## ⚠️ 已知限制

- **判题在本机直接执行用户代码**：`AlgorithmJudgeService` 用本机工具链在临时目录里编译、运行提交的代码，**不是**容器/虚拟机沙箱。请只在个人或可信环境使用，公网部署前需自行加固隔离。
- **判题工具链假设**：C/C++ 需要 `gcc`/`g++`（示例配置指向 Dev-Cpp 的 MinGW64）；Java 需要 `javac`/`java` 且类名为 `Main`；C# 需要 .NET SDK（`dotnet build` 冷启动约 1~3 秒）；Python 需要 PATH 中的 `python`。答案比对忽略换行符风格、行尾空白和首尾空行。
- **测试用例每次随机生成**：每道题的 `gen` 使用 Python `random`，两次运行的数据不同，解法必须在题目给定的整个输入范围内正确。
- **游戏在线试玩仅支持单文件 `.html` / `.htm` 游戏包**（如游戏工坊导出作品）；其他格式只支持下载。试玩通过 `CSP: sandbox` 隔离，且不计入下载次数。
- **本机绝对路径**：`application.properties` 中的存储目录（`video.storage.dir`、`game.storage.dir`、`algorithm.judge.*`）与 `file:` 静态资源目录都与机器相关，部署时需自行调整。
- **`sql/` 脚本是增量式的**：全新数据库请按文件名顺序执行（`01`、`02`、`03`…`13`、`13b`、`14`）；部分 `ALTER` 脚本（尤其是 `13_game_upload.sql`）在列已存在时不能重复执行。

## 📄 许可证

本项目以 [MIT License](LICENSE) 开源，你可以自由使用、修改和分发，但需保留版权声明。
