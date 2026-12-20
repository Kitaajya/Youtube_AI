
# YouTube AI

![CI](https://github.com/Kitaajya/Youtube_AI/actions/workflows/ci.yml/badge.svg)

![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

A video community website built from scratch, featuring a separated frontend and backend architecture, deeply integrated with AI and high-concurrency design.You can delete and withdraw the wrong messages in group and private messages！

*This is a personal learning and practice project and is not affiliated with YouTube in any way.*

The project covers a complete set of modules including AI Q\&A, video upload/playback/likes/comments, short video streams, dynamic social feeds, private messaging (including group chats), followers/following, playlists, notifications, and watch history — plus a **game creator ecosystem** (browser game studio, function-space package uploads, game center with downloads/comments and sandboxed in-browser play) and an **online algorithm practice & exam platform** (100-problem bank, five languages, randomized test generation, mock exams that grant the game-creator status). The frontend is a multi-page application using native HTML/CSS/JS, while the backend is built with Spring Boot + Spring AI + MyBatis + MySQL + Redis. DeepSeek configuration is included!

## 🖼️ Interface Preview

<h1>🐳 DeepSeek AI Assistant</h1>  
<img width="636" height="996" alt="image" src="https://github.com/user-attachments/assets/8de99ffc-843f-4adb-8411-4489af95bdbc" />

<h1>💬 DeepSeek Smart Customer Service (floating bubble, site-wide)</h1>  
Ask "where do I search for videos?" and the assistant answers with the location plus a one-click entry link. Works for guests too.  
<img width="655" height="1020" alt="Customer Service Assistant" src="https://github.com/user-attachments/assets/b94fba75-4bd4-4685-860f-62ca35e2735f" />

<h1>🐳 DeepSeek Network Comment Police: Automatically screening and deleting violating comments</h1>  
<h1>Showcasing Violating Comments</h1>  
<img width="1295" height="522" alt="image" src="https://github.com/user-attachments/assets/8a6fccfd-bdc5-4af5-b488-131c839e80f1" />  
<h1>DeepSeek Reviewing Comments</h1>  
<img width="2349" height="727" alt="image" src="https://github.com/user-attachments/assets/97f4f932-6717-4b46-90b9-b5eff7dd58be" />  
<h1>DeepSeek Deleting Comments</h1>  
<img width="1302" height="389" alt="image" src="https://github.com/user-attachments/assets/72a73766-f3f3-451e-8f82-0f94708fa70f" />

<h1>🗄️ Database Intelligent Q\&A (NL2SQL Logic)</h1>  
<img width="100%" src="https://github.com/user-attachments/assets/42e08553-da93-4c71-aa2b-9bc41ab56d11" alt="DeepSeek after inserting into database" />

<h1>📝 Video Comment Section AI Summary</h1>  
<img width="100%" src="https://github.com/user-attachments/assets/f141190c-842a-4c0c-b3e9-ff1931f84b14" alt="Video Comment Summary" />

<h1>🎬 Video Stream and Short Videos</h1>  
<img width="100%" src="https://github.com/user-attachments/assets/afd8fc23-8f47-48fa-a5f5-ec7005e85e6c" alt="Normal Sample" />  
<img width="100%" src="https://github.com/user-attachments/assets/a5bdeeed-8111-4477-adf8-ba6c3b3c8b3e" alt="Short Video Section" />

<h1>👤 Profile Page and Watch History</h1>  
<img width="100%" src="https://github.com/user-attachments/assets/279127f0-8e3e-4bf3-9637-c5d4a206cae6" alt="Profile Page" />  
<img width="100%" src="https://github.com/user-attachments/assets/523e6da2-513f-49fa-9899-a869aa71bb1c" alt="Watch History" />

## 📖 Table of Contents

- [✨ Features](#-features)
- [💬 DeepSeek Smart Customer Service](#-deepseek-smart-customer-service)
- [🛠 Tech Stack](#-tech-stack)
- [🚀 Quick Start](#-quick-start)
- [📁 Project Structure](#-project-structure)
- [🗄 Database Tables Overview](#-database-tables-overview)
- [📡 API Overview](#-api-overview)
- [🧠 Troubleshooting & Pitfalls Guide](#-troubleshooting--pitfalls-guide)
- [⚠️ Known Limitations](#️-known-limitations)

## ✨ Features

### 🤖 AI Intelligent Interaction Module (Core Highlight)

- **Fully Streaming AI Q\&A**: The frontend uses `fetch` with `ReadableStream` and the backend uses `Flux` to achieve a typewriter-effect streaming dialogue, with handling for interruption and retry logic.
- **Intelligent Intent Routing**: Based on keywords in user queries (e.g., "emoji", "feed", "user", "like"), the frontend AI assistant automatically routes requests to different data analysis endpoints or standard chat endpoints.
- **Natural Language Database Querying (NL2SQL Logic)**: Converts user info, like records, feed comments, and emoji data into natural language context and inserts it into the Prompt.
- **AI Group Chat Summary & Q\&A**: In group chats, if a user sends a specific command (e.g., containing "DeepSeek"), the AI automatically reads the chat history, summarizes the context, and answers as a group member (the frontend uses an `aiLock` state lock + temporary thinking bubbles to completely resolve infinite loops caused by streaming output).
- **One-Click Video Comment Summary**: The playback page provides an AI summary button to analyze all comments under a video and extract core viewpoints.

### 💬 DeepSeek Smart Customer Service

![image](https://github.com/user-attachments/assets/cdace2c0-4be9-4c43-8a04-5e054b22a813)

A floating assistant available on **every page**, including for guests who are not logged in. Ask in natural language how to use the site (e.g. "where do I search for videos?") and it replies with the exact location plus a **clickable entry link** that jumps straight there.

- **Site-Wide Floating Widget**: Injected by `common.js`, so no page needs to declare it. Rendered as a round avatar bubble (bottom-left) that expands into a chat panel with quick-prompt chips.
- **Streaming Answers**: Backend returns `Flux<String>`; the frontend renders it token-by-token with a typewriter effect via `ReadableStream`.
- **Real Navigation Entries**: The system prompt carries a fixed `SITE_MAP` of real paths. Answers include markers like `[去搜索](/index.html#search)`; the frontend turns them into clickable links, with a whitelist that blocks fake/external paths (XSS-safe).
- **Chat History**: Stored in MySQL (`customer_service_history`) with `user_id` + `session_id`; guests get a temporary `guestId`, and `localStorage`/`sessionStorage` provide a local fallback when the backend is unavailable.
- **Sensitive-Word Guard**: Questions are screened before being sent to the model.

### 🛡️ Nickname Content Moderation & Auto-Cleansing (Security Module)

- **Admission Interception**: Uses an asynchronous "allow first, cleanse later" mechanism. When a new user registers, a background scheduled task (`ScheduledExecutorService`) checks if the nickname contains prohibited words from the `prohibit_words` table. If found, the original nickname is automatically reset to a 13-character random string (like a gift card code) from the source to prevent violating nicknames from polluting the live environment.
- **One-Click Full Cleansing**: The backend provides a `/api/user/clean/all/prohibited` endpoint, supporting a one-click full database scan of registered users to precisely locate violating nicknames and force reset them to random IDs.
- **Blacklist Pattern Matching**: The underlying system uses MySQL's `LIKE CONCAT('%', message, '%')` for multi-pattern matching, safely isolating violating content containing pornographic, violent, or other sensitive fields.

### 🎬 Video and Short Video Module

- **Real File Upload**: Multipart chunked receiving, supporting up to 1GB. The backend automatically uses `ffprobe` to detect duration and resolution, determining if it is a vertical short video (browser-side fallback duration detection resolves issues on servers without ffprobe).
- **In-Site Playback**: The server uses `WebMvcConfigurer` to map local directories as `/videos/**` static resources.
- **Short Video Stream (Shorts)**: Vertical sliding stream, automatically calculating heat (Views*0.3 + Likes*0.7), using `IntersectionObserver` for auto-play when entering the viewport and pause when sliding out.
- **Watch History**: Automatically records videos watched by the user, queried by time descending with pagination (max 200 records at a time).

### 🚀 High-Concurrency Like Module

- **MySQL as Primary, Redis as Secondary (Cache-Aside Pattern)**: Database records are the single source of truth. Redis Sets are used to intercept duplicate like requests, avoiding database write hot spots under high concurrency.
- **Cache Consistency Guarantee**: When unliking, the Redis count is directly reset to the latest database value, completely resolving cache and database inconsistency bugs (data resetting to zero after refresh).

### 🪙 Boost (Coin) Module

- **Boosting**: Like Bilibili's coins, users can spend "boost" coins on videos. Every user starts with 100; `user_information.boost` is the personal wallet and `video.boost` is the number of coins a video has received.
- **Atomicity**: The sender's deduction and the video's credit happen in one `UPDATE ... JOIN`, so an insufficient balance makes the whole statement a no-op (no concurrent overspending).
- **Rules**: 1-3 coins per action, at most 3 coins per video per user, no self-boosting. Each action is recorded in `boost_record` and notifies the uploader.

### 💬 Private Messaging and Group Chat Module (Newly Upgraded)

- **One-on-One Private Messaging**: Complete loading of bidirectional conversations, supporting text, images, videos, and emoji sending.
- **Server-Side Inbox**: Uses MySQL 8 window functions to aggregate the last message + unread count for each conversation, so records aren't lost when switching devices.
- **Group Chat & Member Management**: Supports creating groups, inviting members, leaving groups, and viewing group member lists.
- **Smart Group Owner Transfer & Group Dissolution**: When the group owner leaves, the system automatically randomly transfers ownership (excluding AI_BOT) to an active member. If there are no active members left, it triggers a cascade delete (`ON DELETE CASCADE`), automatically dissolving the group and clearing all group messages and member records.
- **Message Recall & Soft Delete**: Supports recalling messages within 120 seconds and unilateral soft delete (the other party can still see it).

### 👥 Feed and Social

- Publish / Edit / Delete feeds. Feed comments support nested replies.
- Follow / Unfollow creators, view following lists and follower lists.
- YouTube-style channel page: Banner cover, centered avatar, Subscribe-style button, including four tabs: "Home / Videos / Playlists / Following & Followers".

### 🔔 Notification Module

- Actions like video likes, video comments, replies, comment likes, and follows will write to the `notification` table.
- Top bar bell button + unread red dot. Frontend uses 5-second long polling. The dropdown panel displays the notification list, and opening the panel marks them as read.

### 🎮 Game Studio, Function Space & Game Center

- **Creator-Gated Publishing**: only users with `user_information.is_game_creator = 1` (granted by passing the algorithm exam, see below) can publish games through `/api/function/*`; everyone else can browse, download, play and comment.
- **Game Studio (`studio.html`)**: browser-based editor for single-file HTML5 games, powered by locally vendored CodeMirror 5 (works offline). Built-in templates, live preview in a sandboxed iframe, auto-saved drafts, export to `.html`, and one-click **Publish**: optionally upload a cover, otherwise a 640×360 gradient cover is generated on canvas, the game is bundled into `GameName.html`, uploaded as a package, registered via `/add/game`, and put on shelf.
- **Function Space (`function.html`)**: management view for creators and the upload/registration endpoints: cover, promo video and game package uploads (`multipart`), version tracking, rename/edit intro, publish / unpublish, and cleanup of replaced files.
- **Package Storage & Download**: packages are stored under `game.storage.dir`, never statically exposed. `/select/game` returns a download URL, file size and increments the download counter; `/download/game` streams the package as an attachment with a UTF-8 filename (`游戏名.ext`).
- **Sandboxed In-Browser Play**: `.html` / `.htm` packages (e.g. studio exports) get a "Play online" button on the game detail page. `/play/game` inlines the file with `Content-Security-Policy: sandbox allow-scripts allow-pointer-lock allow-modals allow-popups` — scripts and canvas run in an opaque origin that cannot read site cookies/storage or call site APIs.
- **Game Comments**: nested comments (`parent_id` self-reference) per game with edit/delete, comment counts, 13-char random `comment_id`, and cascade deletion when the game or user is removed.

### 🧮 Online Algorithm Practice & Exam Platform

- **Problem Bank**: 100 problems (55 easy / 30 medium / 15 hard) seeded by `sql/14_algorithm_bank.sql`; each row stores a Python random-test generator (`gen`) and a Python reference solution (`sol`) as JSON in `question_answer`. Filter by difficulty (easy/medium/hard) or search by title / problem number.
- **Five Languages**: C, C++, Java, C#, Python with starter templates; drafts are auto-saved per problem × language in `localStorage`; Ctrl+Enter submits, Ctrl+' runs.
- **Random Test Cases on Every Run**: the per-problem `testcase_count` (10–20 in the seeded bank) is generated fresh for every judge run. `AlgorithmJudgeService` spawns a Python harness that `exec`s `gen` with Python's `random` and captures stdin, then `exec`s `sol` with that input to get the expected output; cases are base64-encoded as `input\toutput` so any characters in test data are safe.
- **Isolated Compile & Run**: each submission gets its own temp directory; C/C++ use `gcc/g++ -O2`, Java uses `javac -encoding UTF-8` + `java -Xmx… -cp . Main` (class name must be `Main`), C# uses a generated `app.csproj` (`net10.0`) + `dotnet build -c Release` + `dotnet out/app.dll`, Python runs `python -X utf8 -I main.py`. Timeouts add a small per-language startup allowance (C/C++ 300 ms, Python 700 ms, Java/C# 1100 ms), kill the process tree (`taskkill /F /T`), cap output at 128 KB, and return `AC / WA / TLE / RE / CE` with cleaned compile messages. Output comparison normalizes line endings, trailing whitespace and surrounding blank lines.
- **Quick Self-Test vs Full Submit**: `/run` with `customInput` just executes once and echoes stdout/stderr (no comparison); without it, runs `min(3, testcase_count)` random cases and reports the first failure with input/expected/actual. `/submit` runs all cases and never exposes hidden test data.
- **Mock Exam**: `/exam/start` draws 2 easy + 1 medium + 1 hard questions (scores 2, 2, 3, 4 → 11 total) with a 60-minute countdown; an unfinished, non-expired exam is reused instead of creating a new one. Only the **first AC** per question awards its score (re-submitting does not double-score). The exam tab shows countdown, total score, per-question state and history; the page auto-submits at 0. Expired exams are lazily settled (`status = 2`) on the next overview/current/history call, and the partial score still counts.
- **Game Creator Gate**: exam total ≥ 4 points marks the exam passed and sets `user_information.is_game_creator = 1` (idempotent; timeout settlement backfills it too), unlocking game publishing in the studio/function space.

## 🛠 Tech Stack

| Layer           | Technology                                                                |
| --------------- | ------------------------------------------------------------------------- |
| **AI Engine**   | Spring AI · Ollama / DeepSeek API (SSE Streaming Response)                |
| Backend         | Java 21 · Spring Boot 4.x · Spring MVC                                    |
| **Cache Layer** | Redis (StringRedisTemplate for like interception and counting)            |
| Persistence     | MyBatis (Annotation SQL) · MySQL 8 (InnoDB / utf8mb4)                     |
| Frontend        | Native HTML / CSS / JavaScript (Multi-page), Vite for dev proxy and build |
| Editor          | CodeMirror 5 (vendored offline under `frontend/public/vendor/codemirror`) |
| Judge Engine    | Python 3 harness + local toolchains: MinGW `gcc/g++`, JDK `javac/java`, `dotnet` (C#), `python` |
| Others          | Lombok · Multipart File Storage · Caffeine (Local Cache)                  |

## 🚀 Quick Start

### Requirements

- JDK 21+
- Node.js 18+ (Frontend Vite dev server and build)
- MySQL 8.0+
- Redis (for the Like module)
- Spring AI supported model environment (e.g., local Ollama running deepseek-r1:8b / qwen2.5-coder, or configured API Key)
- Python 3.8+ (the algorithm judge harness; also the Python submission interpreter)
- Judge toolchains (only needed for the algorithm platform): `gcc` / `g++` for C/C++, a JDK for Java, and the .NET SDK (`dotnet`, target framework configured by `algorithm.judge.dotnet.tfm`, default `net10.0`) for C#

### 1. Initialize Database

Execute the scripts in the `sql/` directory in filename order to create the `youtube` database and all tables:

```bash
mysql -u root -p < sql/01_schema.sql                # Base tables
mysql -u root -p < sql/02_fix_collation.sql         # Fix collation
# Also run 03 ... 13, 13b, 14 in filename order, in particular:
mysql -u root -p < sql/11_game_center.sql           # Game center table
mysql -u root -p < sql/12_game_comment.sql          # Game comments table
mysql -u root -p < sql/13_game_upload.sql           # Package/version columns on game_center
mysql -u root -p < sql/13b_algorithm_platform.sql   # algorithm / exam_record / exam_question / submission + is_game_creator
mysql -u root -p < sql/14_algorithm_bank.sql        # 100 seeded algorithm problems (after 13b)
mysql -u root -p < sql/15_boost.sql                 # Boost wallet / received count / record table (idempotent)
```

### 2. Modify Configuration

Edit `backend/src/main/resources/application.properties`:

```properties
# Database Configuration
spring.datasource.url=jdbc:mysql://localhost:3306/youtube?useSSL=false&serverTimezone=Asia/Shanghai&characterEncoding=utf8
spring.datasource.username=YOUR_DB_USERNAME
spring.datasource.password=YOUR_DB_PASSWORD

# Redis Configuration
spring.data.redis.host=localhost
spring.data.redis.port=6379

# Video & game package storage directories (created in advance; packages are not statically exposed)
video.storage.dir=D:/videos/Video_Bilibili_Practice/videos
game.storage.dir=D:/videos/Video_Bilibili_Practice/games

# Spring AI Configuration (Example for local Ollama)
spring.ai.ollama.base-url=http://localhost:11434
spring.ai.ollama.chat.model=deepseek-r1:8b

# Online Judge toolchain (Windows example uses Dev-Cpp MinGW64; others resolve from PATH)
algorithm.judge.gcc=E:/DevCpp/Dev-Cpp 5.11/Dev-Cpp/MinGW64/bin/gcc.exe
algorithm.judge.gpp=E:/DevCpp/Dev-Cpp 5.11/Dev-Cpp/MinGW64/bin/g++.exe
algorithm.judge.javac=javac
algorithm.judge.java=java
algorithm.judge.python=python
algorithm.judge.dotnet=dotnet
algorithm.judge.dotnet.tfm=net10.0
```

### 3. Launch (Separated Frontend & Backend)

The project has been split into `backend/` (Spring Boot API) and `frontend/` (Vite multi-page frontend), which need to be **started separately**.

### 🖥️ Desktop App

Two desktop-window options are provided — **Option A is recommended**.

#### Option A: Edge App Mode (recommended, no exe required)

Uses the built-in Microsoft Edge in `--app` mode to open the site as a **chromeless standalone window** (no address bar, no tabs), close to a native client. Since it never runs an unsigned exe, it is not blocked by Windows SmartScreen, 360, or EDR — ideal for machines with strict security software.

**Usage**:

1. **Double-click the `Youtube_AI` icon on the desktop** — no console flash, no script host involved.
2. The shortcut targets `msedge.exe` directly: it opens `desktop/edge-app/splash.html` in `--app` mode (with the isolated `_browserdata` profile); the splash page polls the local backend on 8080 and jumps to the app home as soon as it is ready.
3. The backend is started silently by the Windows scheduled task **`YoutubeAI-Backend`** 15s after user logon using `javaw.exe` (a GUI process – no console window at all), with up to 3 automatic restarts on failure. Manual start/restart: `schtasks /run /tn YoutubeAI-Backend`.
4. For diagnostics with visible console output use `desktop/edge-app/Youtube_AI.bat` / `run-backend.bat` inside the project. On a new machine, recreate the task with the helper in `desktop/edge-app/`.

Notes: uses an isolated user-data dir `desktop/edge-app/_browserdata` (inside the project dir, nothing written to C drive); backend logs go to `desktop/edge-app/backend.log` (`launch.log` belongs to the legacy script launchers). Prerequisites are the same as below (JDK 21 + MySQL + Redis + Ollama, backend jar packaged); the registered task uses `C:\Program Files\Java\jdk-24\bin\javaw.exe` – rebuild it if your JDK path differs. Closing the window leaves the backend running (instant reopen); end `javaw.exe` in Task Manager to stop it fully. Why not a script launcher: on this machine the security software silently blocks script-host processes launched by double-click in Explorer.

#### Option B: Electron standalone exe (alternative)

A standalone Windows client built with Electron is also available — double-click to launch, with its own window and taskbar icon. It automatically starts the local Spring Boot backend.

> Note: the exe is unsigned and may be blocked on machines with SmartScreen / 360 active. If it "does nothing / flashes and closes", use Option A instead, or add the exe to the 360 whitelist and allow it through SmartScreen.

**Prerequisites**: JDK 21, MySQL, Redis, and Ollama installed and runnable (Ollama is required for AI features), and the backend jar packaged:

```bash
cd backend && ./mvnw clean package -DskipTests    # use mvnw.cmd on Windows
# output: backend/target/Youtube-0.0.1-SNAPSHOT.jar
```

**Development mode** (reflects code changes immediately):

```bash
cd desktop
npm install
npm start
```

**Build the standalone exe** (output in `desktop/dist-portable/`, single-file portable build):

```bash
cd desktop
npm run dist
# Produces: dist-portable/Youtube_AI 1.0.0.exe — ~168MB single file with all dependencies embedded
# Already copied to desktop/release/Youtube_AI_桌面版.exe — double-click to run
```

> Delivery format: a **portable single-file exe** is used instead of an NSIS installer. Reason: this environment cannot execute the temporary exe generated during the build (NSIS must run it to extract the uninstaller), which left a 259KB empty installer that reports "Error writing temporary file" at runtime. The portable target avoids that step; the resulting single file was verified to embed the complete data (~168MB) and runs with a double click — no installation needed.

> Build artifacts (exe / win-unpacked, etc.) are not tracked in Git; generate them with the command above after cloning. Option A needs no build at all.

Double-click `Youtube_AI_桌面版.exe` to launch — no install and no fixed extraction directory required. Startup flow: splash screen → detect MySQL/Redis/Ollama with hints → check port 8080, auto-start the backend jar if down → open the main window once ready. Closing the client also stops the backend process it launched.

**Configuration**: `desktop/config.json` lets you change the backend port, jar path, startup timeout, and dependency process names. The client overrides Spring's static resource root with the packaged `frontend-dist`, so no development directory is needed after installation.

**Troubleshooting**: If "backend startup timeout" appears, it's usually because MySQL/Redis isn't running or port 8080 is occupied; the splash/error dialog prints the tail of the backend log to help diagnose. For AI features, make sure Ollama has the `deepseek-r1:8b` model loaded.

**Method 1: One-Click Script (Recommended)**

Double-click `startYoutubeAI-分离版.bat` (Separated Version). The script will automatically check the environment, package the backend, start the frontend, and open two service windows.

> The old `startYoutubeAI.bat` has invalid internal paths due to the project split and is kept for reference only. Please use the separated version script instead.

**Method 2: Manual Start**

```bash
# Terminal 1 — Start Backend API (:8080)
cd backend
./mvnw spring-boot:run        # Use mvnw.cmd on Windows

# Terminal 2 — Start Frontend (:5173)
cd frontend
npm install                   # Only required for the first time
npm run dev
```

After starting, visit **<http://localhost:5173>** in your browser (Frontend pages) and register an account to experience all features.  
The backend API runs separately on <http://localhost:8080>. The frontend uses a Vite proxy to forward `/api`, `/captcha`, `/checkCaptcha`, and `/videos` to the backend. From the browser's perspective, it's same-origin, requiring no CORS configuration.

**Production Build**

```bash
cd frontend
npm run build                 # Output goes to frontend/dist
```

`dist/` is a pure static directory. Hand it over to Nginx for hosting and reverse proxy the four paths mentioned above to the backend on port 8080 (same-origin deployment, no CORS needed). See `frontend/nginx.conf.example` for an Nginx reference configuration.


## 📁 Project Structure

```text
├── sql/                            # Database scripts (01..14; 13b = algorithm DDL, 14 = problem bank)
│   └── algorithm_seed.py           # Generator/validator for the 100-problem bank (emits 14_algorithm_bank.sql)
├── LICENSE                         # Open Source License
├── README.md                       # Project Documentation
├── startYoutubeAI-分离版.bat        # One-click startup (Separated Version, Recommended)
│
├── desktop/                        # Desktop clients
│   ├── edge-app/                   # Option A: Edge App Mode (recommended, no exe)
│   │   ├── splash.html              # Splash page (jumps to app once backend is ready)
│   │   ├── 注册开机自启.ps1          # Register the logon scheduled task (javaw, silent)
│   │   ├── 创建桌面快捷方式.vbs      # Create the Edge-targeted silent desktop shortcut
│   │   ├── Youtube_AI.vbs           # Fallback hidden launcher (blocked where script hosts are blocked)
│   │   ├── Youtube_AI.bat           # Diagnostic launcher (shows console output)
│   │   ├── run-backend.bat         # Start Spring Boot backend in background
│   │   ├── launch.vbs              # Fallback launcher (may be blocked)
│   │   ├── 创建桌面快捷方式.vbs     # Fallback: create desktop shortcut
│   │   └── app.ico                 # Shortcut icon
│   ├── package.json                # Option B: Electron + electron-builder config
│   ├── config.json                 # Backend port / jar path / dependency checks
│   ├── main.js                     # Main process: window management + backend autostart
│   ├── preload.js                  # Preload bridge
│   ├── splash.html                 # Startup splash screen
│   └── icons/                      # App icons (PNG/ICO)
│
├── backend/                        # Spring Boot Backend (API only, no built-in pages)
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd / .mvn/     # Maven Wrapper
│   └── src/
│       ├── main/
│       │   ├── java/org/designer/youtube/
│       │   │   ├── YoutubeApplication.java   # Application entry
│       │   │   ├── RandomlyCreateID.java     # 13-char random business ID generator
│       │   │   ├── common/                   # Unified response Result
│       │   │   ├── config/                   # Video dir mapping (WebMvc), Caffeine cache, Async thread pool
│       │   │   ├── controller/               # Web Controller layer (split by business)
│       │   │   │   ├── UserInformationController.java  # User and Follow relations
│       │   │   │   ├── VideoController.java            # Video, Likes, Comments, Playlists, Notifications
│       │   │   │   ├── DynamicController.java          # Feed CRUD
│       │   │   │   ├── PrivateMessageController.java   # Private Messages, Group Chat, Emoji
│       │   │   │   ├── DeepSeekController.java         # AI Chat and Data Analysis routing
│       │   │   │   ├── DeepSeekCustomerServiceController.java # Smart Customer Service (streaming + history)
│       │   │   │   ├── CaptchaController.java          # Image Captcha generation and validation
│       │   │   │   ├── RedisController.java            # Redis connectivity test
│       │   │   │   ├── FunctionSpaceController.java    # Game center: upload/publish/play/download (function space)
│       │   │   │   ├── GameController.java             # Public game list and details
│       │   │   │   ├── GameCommentController.java      # Game comments and nested replies
│       │   │   │   └── AlgorithmExamController.java    # Algorithm practice and mock exam API
│       │   │   ├── entity/                   # Database entities (User, Video, PrivateMessage...)
│       │   │   ├── mapper/                   # MyBatis annotation SQL interfaces (No XML)
│       │   │   │   ├── UserInformationMapper.java      # User, Follow, Prohibited words, is_game_creator
│       │   │   │   ├── VideoMapper.java                # Video, Comment, Like, Playlist, Notification, History
│       │   │   │   ├── DynamicMapper.java              # Feed and Comments
│       │   │   │   ├── PrivateMessageMapper.java       # Private Message, Group Chat, Emoji
│       │   │   │   ├── DeepSeekCustomerServiceMapper.java # Customer Service chat history (write/select)
│       │   │   │   ├── FunctionSpaceMapper.java        # game_center + package/version/cover fields
│       │   │   │   ├── GameMapper.java                 # Public game queries
│       │   │   │   ├── GameCommentMapper.java          # Game comments
│       │   │   │   └── AlgorithmExam.java              # Problem bank, mock exam, submissions, creator flag
│       │   │   ├── AmiliCustomerService/        # Customer Service avatar asset (医狗客服.png)
│       │   │   └── service/                  # Business Logic layer
│       │   │       ├── VideoService.java               # Video, High-concurrency Likes, AI moderation logic
│       │   │       ├── VideoFileService.java           # File storage, ffprobe detection, covers/PM media
│       │   │       ├── UserInformationService.java     # Register/Login, Prohibited word cleansing
│       │   │       ├── DynamicService.java             # Feed business
│       │   │       ├── PrivateMessageService.java      # PM/Group flow, Owner transfer/dissolution
│       │   │       ├── DeepSeekCustomerServiceService.java # Customer Service system prompt + streaming answer
│       │   │       ├── DeepSeekTest.java               # Spring AI low-level call encapsulation
│       │   │       ├── FunctionSpaceService.java       # Game registration, publish/unpublish, download/play preparation
│       │   │       ├── GameFileService.java            # Game cover/video/package upload & cleanup
│       │   │       ├── GameService.java                # Public game queries
│       │   │       ├── GameCommentService.java         # Game comments business
│       │   │       ├── AlgorithmExamService.java       # Practice/exam rules, scoring, creator grant, timeout settlement
│       │   │       └── AlgorithmJudgeService.java      # Compile/run user code, random test harness, AC/WA/TLE/RE/CE
│       │   └── resources/
│       │       └── application.properties              # Global config (Database/Redis/AI/Video Path)
│       └── test/                                         # Test code
│
└── frontend/                       # Vite Frontend (Native HTML/CSS/JS Multi-page)
    ├── package.json                # Frontend dependencies and dev/build/preview scripts
    ├── vite.config.js              # Multi-page entries + Dev proxy (/api, /captcha, /checkCaptcha, /videos)
    ├── .env.development            # Backend address VITE_BACKEND (Proxy target)
    ├── nginx.conf.example          # Production deployment reference (Static hosting + Reverse proxy, same-origin)
    ├── src/
    │   └── vite-plugin-absolute-assets.js  # Build-time plugin: Rewrite relative asset references to absolute paths
    ├── public/                     # Static resources, hosted as-is at site root
    │   ├── css/                    # Stylesheets
    │   │   ├── vars.css            # Light theme variables
    │   │   ├── dark.css            # Dark mode overrides
    │   │   ├── style.css           # Global common styles (Top nav, player, comments)
    │   │   ├── channel.css         # Channel page styles
    │   │   ├── pm.css              # Private message/Group chat styles
    │   │   ├── register.css        # Login/Register page styles
    │   │   ├── shorts.css          # Short video sliding stream styles
    │   │   ├── customer-service.css # Floating customer service bubble + chat panel styles
    │   │   ├── game.css            # Game center detail page, sandboxed player
    │   │   ├── studio.css          # Game studio editor, preview, publish modal
    │   │   ├── function.css        # Function space (creator game management/upload)
    │   │   └── algorithm.css       # Algorithm platform: overview, problem list, solve view, exam, submissions
    │   ├── js/                     # Logic scripts (Global IIFE, load order: theme.js → common.js → page scripts)
    │   │   ├── common.js           # Global request wrapper, Nav/Sidebar rendering, Notification polling, loads Customer Service widget
    │   │   ├── theme.js            # Dark/Light theme toggle memory
    │   │   ├── customer-service.js # Floating Customer Service: streaming chat, history, entry links (guest-friendly)
    │   │   ├── home.js             # Homepage video stream rendering + Floating AI Assistant
    │   │   ├── watch.js            # Playback page, Nested comments, Likes, AI Summary
    │   │   ├── shorts.js           # Short video sliding, IntersectionObserver preloading
    │   │   ├── message.js          # Private message/Group chat, Polling, AI thinking bubble
    │   │   ├── profile.js          # Channel page, Playlists, Following & Followers
    │   │   ├── upload.js           # Chunked upload, Browser-side fallback duration detection
    │   │   ├── dynamic.js          # Feed publishing and local mirroring
    │   │   ├── history.js          # Watch history list
    │   │   ├── login.js            # Login and Captcha
    │   │   ├── register.js         # Register
    │   │   ├── game.js             # Game center detail: play online (sandboxed iframe), download, comments
    │   │   ├── studio.js           # Game studio: CodeMirror editor, templates, preview, export, publish
    │   │   ├── studio-templates.js # Built-in HTML5 game templates for the studio
    │   │   ├── function.js         # Function space: game package/cover upload and publishing UI
    │   │   ├── algorithm.js        # Algorithm practice/exam UI: list, solve view, countdown, submissions
    │   │   └── comment.js          # Comment component (Legacy)
    │   ├── emoji/                  # PM emoji images
    │   ├── vendor/
    │   │   └── codemirror/         # Locally vendored CodeMirror 5 (lib, modes, addons) for studio & algorithm pages
    │   ├── images/                 # Page illustrations (includes cs-avatar.png for the support bubble)
    │   └── *.png                   # logo and other image assets
    └── *.html                      # Multi-page entries (Vite registers them as build entries one by one)
        ├── index.html              # Homepage (Video Stream)
        ├── watch.html              # Playback page
        ├── shorts.html             # Short video stream
        ├── message.html            # Private message & Group chat
        ├── profile.html            # Personal/Others' Channel page
        ├── dynamic.html            # Feed square
        ├── upload.html             # Video upload
        ├── history.html            # Watch history
        ├── login.html              # Login
        ├── register.html           # Register
        ├── game.html               # Game center (detail, download, sandboxed play, comments)
        ├── studio.html             # Game studio (create/publish single-file HTML5 games)
        ├── function.html           # Function space (creator game/package management)
        └── algorithm.html          # Online algorithm practice & mock exam platform
```

## 🗄 Database Tables Overview

| Table                      | Purpose                       | Key Design                                                                        |
| -------------------------- | ----------------------------- | --------------------------------------------------------------------------------- |
| `user_information`         | Users                         | user_id 13-char random PK, username unique; `is_game_creator` flag (1 = can publish games, granted by algorithm exam score ≥ 4) |
| `prohibit_words`           | Prohibited Words              | Stores pornographic, violent words for nickname/message interception              |
| `video`                    | Videos                        | Auto-increment PK, includes `is_short`, `duration_sec`, `cover_path`              |
| `video_like`               | Video Likes                   | Composite PK (video_id, user_id)                                                  |
| `boost_record`             | Boost Records                 | user_id / video_id / quantity; max 3 coins per video per user                      |
| `video_comment`            | Video Comments                | parent_id self-reference for nested replies                                       |
| `comment_like`             | Comment Likes                 | Composite PK (user_id, comment_id)                                                |
| `dynamic`                  | Feeds                         | -                                                                                 |
| `content_comments`         | Feed Comments                 | Independent from video comments                                                   |
| `private_message`          | Private Messages              | is_read flag + soft delete/recall flags                                           |
| `chat_group`               | Group Chats                   | Records group owner, creation time                                                |
| `group_member`             | Group Members                 | Links groups and users                                                            |
| `group_message`            | Group Messages                | Supports text/image/video/emoji                                                   |
| `subscription`             | Follow Relations              | Composite PK (fan_id, up_id)                                                      |
| `playlist`                 | Playlists                     | uk_playlist_name prevents duplicate names per user                                |
| `playlist_video`           | Playlist Contents             | Composite PK (playlist_id, video_id)                                              |
| `notification`             | Notifications                 | is_read flag + index optimization                                                 |
| `watch_history`            | Watch History                 | Composite PK (user_id, video_id)                                                  |
| `emoji_item`               | Emojis                        | Records emoji file paths and names                                                |
| `customer_service_history` | Customer Service Chat History | `msg_id` 13-char PK, grouped by `user_id` + `session_id`, `role` = user/assistant |
| `game_center`              | Games in the Game Center      | Auto-increment `game_id`, `is_public` flag, introduction, cover/video paths, `game_file_path`, `file_size`, `version`, `score` (0–5), `upload_count` |
| `game_comment`             | Game Comments                 | `comment_id` 13-char PK, `parent_id` self-reference for nested replies, cascade delete with game/user |
| `algorithm`                | Algorithm Problem Bank        | `question_no` unique, `question_answer` JSON `{gen, sol}` (Python random test generator + reference solution), difficulty 1/2/3, `testcase_count` (10–1000), `time_limit`, `memory_limit` |
| `exam_record`              | Mock Exam Sessions            | `status` 0=ongoing / 1=submitted / 2=expired, `score` 0–11, `is_passed` (score ≥ 4), 60-minute window |
| `exam_question`            | Exam Question Set             | 4 per exam: 2 easy + 1 medium + 1 hard with scores 2/2/3/4; `user_score` written only on first AC |
| `submission`               | Judge Submissions             | `mode` 1=practice / 2=exam, `language`, `code`, `status` AC/WA/TLE/CE/RE, nullable `exam_id` |

> **Customer Service table setup**: the chat-history table is defined here rather than in `sql/` (it was added after the initial schema was finalized). Run this once before using the customer service:
>
> ```sql
> CREATE TABLE IF NOT EXISTS customer_service_history (
>     msg_id      VARCHAR(13)  NOT NULL COMMENT '13-char message ID (PK)',
>     user_id     VARCHAR(64)  NOT NULL COMMENT 'Real userId, or a guest_xxx temporary ID',
>     session_id  VARCHAR(64)  NOT NULL COMMENT 'One ID shared by a whole conversation round',
>     role        VARCHAR(16)  NOT NULL COMMENT 'user = question / assistant = answer',
>     contents    TEXT         NOT NULL COMMENT 'Message body (entry markers kept verbatim)',
>     create_time DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
>     PRIMARY KEY (msg_id),
>     KEY idx_cs_user_session (user_id, session_id, create_time)
> ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
> ```
>
> **Algorithm platform & game tables setup**: `sql/11_game_center.sql`, `sql/12_game_comment.sql`, `sql/13_game_upload.sql` create/extend the game tables, and `sql/13b_algorithm_platform.sql` creates `algorithm`, `exam_record`, `exam_question`, `submission` and adds `user_information.is_game_creator` (idempotent). Import the 100 problems afterwards with `sql/14_algorithm_bank.sql` (it can be re-run to update problems: `ON DUPLICATE KEY UPDATE` by `question_no`). To regenerate the bank from `sql/algorithm_seed.py`, run the script and import its emitted SQL again.

## 📡 API Overview

> **Global Conventions:**
>
> 1. Unified response body is `Result{code, success, message, data}`.
> 2. Unless otherwise specified, all endpoints accept parameters via `@RequestParam`. The frontend submits directly using **Query String** (GET/DELETE) or **application/x-www-form-urlencoded** (POST).
> 3. File upload endpoints use `multipart/form-data`.
> 4. Endpoints marked as **(Streaming)** return `Flux<String>`. The frontend must use `ReadableStream` to handle the streaming output.

---

### 🤖 AI Chat & Intelligent Analysis `/api/deepseek`

*Deeply integrated with Spring AI, converting database content into context fed to the LLM (NL2SQL logic).*

| Method | Path                              | Params                | Description                                                                   |
| :----- | :-------------------------------- | :-------------------- | :---------------------------------------------------------------------------- |
| GET    | `/stream`                         | `question`            | Standard AI streaming Q\&A (Typewriter effect) **(Streaming)**                |
| GET    | `/ask/deepseek`                   | `question`            | Standard AI blocking Q\&A                                                     |
| GET    | `/analyze/likes`                  | `question`            | Feed all site like records to AI for summary or querying **(Streaming)**      |
| GET    | `/analyze/user`                   | `question`            | Feed all site user info to AI, supports conditional retrieval **(Streaming)** |
| GET    | `/analyze/dynamic/comments`       | `question`            | Feed feed comments to AI for analysis **(Streaming)**                         |
| GET    | `/analyze/private/message/emoji`  | `question`            | Feed emoji database to AI for querying **(Streaming)**                        |
| GET    | `/analyze/video/comments`         | `vid`, `question`     | Extract all comments under a video and let AI summarize them **(Streaming)**  |
| GET    | `/analyze/private/message/member` | `groupId`, `question` | Feed group member info to AI for querying **(Streaming)**                     |

---

### 💬 DeepSeek Smart Customer Service `/api/deepseek/customer/service`

*Site-wide floating support assistant. Guests are supported (frontend sends a temporary `guestId` as `userId`).*

| Method | Path                 | Params                                             | Description                                                                                                                      |
| :----- | :------------------- | :------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/response/question` | `question`                                         | Ask the support assistant; returns `Flux<String>` with navigation entry markers like `[去搜索](/index.html#search)` **(Streaming)** |
| POST   | `/history/write`     | `msgId`, `userId`, `sessionId`, `role`, `contents` | Persist one chat message to `customer_service_history`                                                                           |
| GET    | `/history/select`    | `userId`, `sessionId`                              | Load one conversation's history in chronological order                                                                           |

---

### 👤 User Module `/api/user`

| Method | Path                        | Params                                               | Description                                                     |
| :----- | :-------------------------- | :--------------------------------------------------- | :-------------------------------------------------------------- |
| POST   | `/create/user/account`      | `username`, `password`, `nickname`, `email`, `phone` | Register account (Auto-generates 13-char userId)                |
| POST   | `/login`                    | `username`, `password`, `captcha`                    | Login (Mandatorily checks Captcha in Session)                   |
| GET    | `/select/me/follow`         | `me`                                                 | Query who I follow (Returns list)                               |
| GET    | `/select/me/fans`           | `me`                                                 | Query who follows me (Returns list)                             |
| POST   | `/follow`                   | `me`, `upId`                                         | Follow someone (Automatically intercepts duplicate follows)     |
| POST   | `/unfollow`                 | `me`, `upId`                                         | Unfollow someone (Returns 0 rows if not followed, not an error) |
| GET    | `/check/nickname`           | `nickname`, `userId`                                 | Pre-check if nickname contains prohibited words before reg/edit |
| POST   | `/edit/nickname`            | `newNickname`, `userId`                              | User actively modifies nickname                                 |
| POST   | `/edit/prohibited/nickname` | `userId`                                             | Force cleanse a violating user's nickname (Reset to random ID)  |
| GET    | `/clean/all/prohibited`     | None                                                 | **[Admin]** Full database scan and reset violating nicknames    |

---

### 🎬 Video & Like Module `/api/video`

#### Video Upload & Query

| Method | Path                         | Params                                                                      | Description                                                                   |
| :----- | :--------------------------- | :-------------------------------------------------------------------------- | :---------------------------------------------------------------------------- |
| POST   | `/upload/file`               | `userId`, `title`, `file`(Multipart), `clientDurationSec`, `clientVertical` | **Preferred**: Real file upload to disk (Supports frontend duration fallback) |
| POST   | `/upload`                    | `userId`, `title`, `videoPath`                                              | Fallback: Just register a video path string on the server                     |
| GET    | `/select/videos/upinfor`     | None                                                                        | Query all site videos (Joins UP nickname, avatar, like count)                 |
| GET    | `/select/video/single/infor` | `id`                                                                        | Query single video details by ID                                              |
| GET    | `/select/like`               | `keyword`                                                                   | Fuzzy search video title (Built-in Sleep anti-spam mechanism)                 |
| POST   | `/edit/title`                | `newTitle`, `id`, `userId`                                                  | Modify own video title                                                        |
| DELETE | `/delete/videos`             | `id`, `userId`                                                              | Delete own video                                                              |
| POST   | `/upload/cover`              | `videoId`, `userId`, `file`(Multipart)                                      | Upload/Change video cover                                                     |
| POST   | `/check/video/title`         | `videoId`                                                                   | Independently trigger prohibited word check on video title                    |

#### Playback & Likes

| Method | Path                 | Params         | Description                                                                 |
| :----- | :------------------- | :------------- | :-------------------------------------------------------------------------- |
| POST   | `/add/view`          | `id`           | Video view count +1 (Returns the real view count after reading)             |
| GET    | `/select/like/count` | `id`, `userId` | Query video like count and whether current user liked it                    |
| POST   | `/add/like`          | `id`, `userId` | Like (MySQL as primary, Redis intercepts high-concurrency duplicate clicks) |
| POST   | `/cancel/like`       | `id`, `userId` | Unlike (Directly resets Redis count to latest MySQL value)                  |
| POST   | `/boost`             | `videoId`, `userId`, `quantity` | Spend boost coins (1-3, max 3 per video per user, no self-boosting) |
| GET    | `/boost/info`        | `videoId`, `userId`(opt) | Query wallet balance, video received coins, and my boosted amount   |

#### Comments & Nested Replies

| Method | Path                  | Params                                                       | Description                                                          |
| :----- | :-------------------- | :----------------------------------------------------------- | :------------------------------------------------------------------- |
| GET    | `/get/all/comments`   | `videoId`, `userId`(opt)                                     | Query all video comments (With like count and if current user liked) |
| POST   | `/add/my/comments`    | `commentId`, `videoId`, `userId`, `content`, `parentId`(opt) | Post comment (`parentId` value indicates nested reply)               |
| POST   | `/add/comment/like`   | `me`, `commentId`                                            | Like/Unlike a comment (Toggle logic)                                 |
| DELETE | `/delete/my/comments` | `myUserId`, `videoId`, `commentId`                           | Delete own comment                                                   |
| POST   | `/edit/my/comments`   | `newContent`, `commentId`, `myUserId`                        | Edit own comment                                                     |

#### Others (History, Shorts, AI Moderation)

| Method | Path                              | Params              | Description                                                       |
| :----- | :-------------------------------- | :------------------ | :---------------------------------------------------------------- |
| GET    | `/select/short`                   | `size`, `offset`    | Get short video stream (Sorted by heat `views*0.3+likes*0.7`)     |
| GET    | `/select/history`                 | `userId`            | Query watch history (Limit 200)                                   |
| POST   | `/insert/history`                 | `userId`, `videoId` | Insert watch history (`ON DUPLICATE KEY UPDATE` refreshes time)   |
| POST   | `/delete/auto/prohibited/comment` | `videoId`           | Trigger DeepSeek silent review and auto-delete violating comments |

---

### 📁 Playlists & Notifications `/api/video`

| Method | Path                         | Params                                               | Description                                                        |
| :----- | :--------------------------- | :--------------------------------------------------- | :----------------------------------------------------------------- |
| POST   | `/create/like/format`        | `pList`, `userId`, `name`, `description`, `isPublic` | Create new playlist                                                |
| POST   | `/add/to/like`               | `pList`, `videoId`                                   | Add video to playlist                                              |
| GET    | `/select/like/format`        | `owner`, `viewer`, `videoId`                         | Query someone's playlists (With video count and if video is in it) |
| GET    | `/select/like/format/videos` | `pList`                                              | Query all videos in a playlist                                     |
| POST   | `/edit/like/format/public`   | `pList`, `userId`, `isPublic`                        | Modify playlist public/private status                              |
| DELETE | `/remove/from/like`          | `pList`, `videoId`                                   | Remove a single video from playlist                                |
| DELETE | `/delete/like`               | `pList`, `userId`                                    | Delete entire playlist                                             |
| GET    | `/notify`                    | `me`, `size`, `offset`                               | Fetch notification list (likes, comments, follows, etc.)           |
| POST   | `/notify/read/all`           | `me`                                                 | Mark all unread notifications sent to me as read                   |

---

### 💬 Private Messaging & Group Chat `/api/private_message`

#### Private Messaging Basics

| Method | Path                        | Params                            | Description                                                                |
| :----- | :-------------------------- | :-------------------------------- | :------------------------------------------------------------------------- |
| GET    | `/select/message`           | `a`, `b`                          | Load full bidirectional chat history between two users                     |
| GET    | `/select/inbox`             | `me`                              | Load inbox (Last message + unread count per conversation, Window function) |
| GET    | `/count/unread`             | `me`                              | Query total unread messages sent to me by others                           |
| POST   | `/send`                     | `PrivateMessage` entity           | Send text PM (`fromUser`, `toUser`, `contents`)                            |
| POST   | `/upload/media`             | `file`(Multipart)                 | Upload PM image/video to disk, returns `mediaPath`                         |
| POST   | `/send/picture/video`       | `PrivateMessage` entity           | Send image/video PM (Carries `mediaPath` from previous step)               |
| POST   | `/send/emoji`               | `PrivateMessage` entity           | Send emoji PM (Carries `mediaPath`)                                        |
| GET    | `/emoji/list`               | None                              | Get available emoji list                                                   |
| POST   | `/withdraw/private/message` | `msgId`, `userId`, `timeWithdraw` | Recall PM (Frontend usually passes within 120s)                            |
| POST   | `/delete/private/message`   | `msgId`, `userId`                 | Unilateral soft delete PM (Does not affect the other party)                |

#### Group Chats & AI Assistant

| Method | Path                             | Params                                                                  | Description                                                                          |
| :----- | :------------------------------- | :---------------------------------------------------------------------- | :----------------------------------------------------------------------------------- |
| POST   | `/establish/group`               | `groupName`, `ownerId`                                                  | Create group (Backend auto-generates `groupId`)                                      |
| POST   | `/add/member`                    | `groupId`, `userId`, `fromUser`                                         | Invite member (Auto-sends notification to invitee)                                   |
| POST   | `/remove/member`                 | `groupId`, `userId`, `groupOwner`                                       | Group owner kicks member                                                             |
| GET    | `/select/my/groups`              | `me`                                                                    | Query groups I've joined                                                             |
| GET    | `/select/group/message`          | `groupId`                                                               | Query group chat history                                                             |
| POST   | `/add/group/message`             | `msgId`(opt), `groupId`, `fromUser`, `contents`, `msgType`, `mediaPath` | Send group message (Text/Image/Emoji)                                                |
| POST   | `/exit/group`                    | `groupId`, `userId`                                                     | Leave group (Owner leaving triggers random transfer or auto-dissolution)             |
| GET    | `/select/group/member`           | `groupId`                                                               | Query group member list                                                              |
| GET    | `/select/group/message/deepseek` | `question`, `groupId`                                                   | **Core AI**: DeepSeek reads group chat context and streams an answer **(Streaming)** |

---

### 🧮 Online Algorithm Practice & Exam Platform `/api/algorithm`

*Exercise problems with randomized judging and 60-minute mock exams. Passing an exam (≥ 4 / 11) grants `is_game_creator = 1`.*

| Method | Path              | Params                                                               | Description                                                                                     |
| :----- | :---------------- | :------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| GET    | `/list`           | `difficulty`(opt: 1/2/3), `keyword`(opt), `userId`(opt)              | Problem list with solved flag (`userId` needed for per-user status); keyword matches title or problem number |
| GET    | `/detail`         | `id`, `userId`(opt)                                                  | Problem statement, difficulty, limits, starter info; **never** returns `question_answer`        |
| GET    | `/overview`       | `userId`                                                             | User overview: total/solved problems, submissions, exam count, best score, creator flag, active exam |
| POST   | `/run`            | `userId`, `questionId`, `language`, `code`, `customInput`(opt)       | Temporary test: with `customInput` runs once and echoes output; without it runs `min(3, testcase_count)` random cases and returns the first failure |
| POST   | `/submit`         | `userId`, `questionId`, `language`, `code`, `examId`(opt)            | Judge all `testcase_count` random cases; with `examId` runs in exam mode (first AC awards the question's score) |
| GET    | `/submissions`    | `userId`, `questionId`(opt), `examId`(opt), `limit`(opt, default 30) | Submission history for the user                                                              |
| GET    | `/exam/current`   | `userId`                                                             | Active exam with remaining seconds and its 4 questions (`data = null` if none)                  |
| POST   | `/exam/start`     | `userId`                                                             | Start a mock exam (reuses an ongoing non-expired one); draws 2 easy + 1 medium + 1 hard, scores 2/2/3/4 |
| POST   | `/exam/finish`    | `examId`, `userId`                                                   | Submit the exam: totals scores, marks passed when ≥ 4 and grants game-creator status            |
| GET    | `/exam/history`   | `userId`                                                             | Past exam records, newest first                                                                 |

> `language` must be one of `C`, `C++`, `Java`, `C#`, `Python`. Java submissions must define `public class Main`; C# uses the top-level `class Program`.

---

### 🎮 Game Center `/api/game`

*Public read-only endpoints for published (`is_public = 1`) games.*

| Method | Path    | Params            | Description                                                     |
| :----- | :------ | :---------------- | :-------------------------------------------------------------- |
| GET    | `/select` | None            | List published games (name, intro, cover, score, download count…) |
| GET    | `/info`   | `gameId`        | Single game details                                             |

---

### 💬 Game Comments `/api/game/comment`

| Method | Path       | Params                                                        | Description                                                              |
| :----- | :--------- | :------------------------------------------------------------ | :----------------------------------------------------------------------- |
| GET    | `/select`  | `gameId`                                                      | Comments of a game (nested via `parentId`)                                |
| GET    | `/count`   | `gameId`                                                      | Comment count of a game                                                  |
| POST   | `/insert`  | `commentId`, `gameId`, `userId`, `contents`, `parentId`(opt)  | Post a comment (`commentId` is a 13-char ID generated by the frontend)   |
| POST   | `/update`  | `commentId`, `userId`, `contents`                             | Edit own comment                                                         |
| POST   | `/delete`  | `commentId`, `userId`                                         | Delete own comment                                                       |

---

### 🧩 Function Space (Creator Game Publishing) `/api/function`

*Only game creators (`is_game_creator = 1`) should call the write endpoints; publishing is gated by the algorithm exam.*

| Method | Path                    | Params                                                                                 | Description                                                                                          |
| :----- | :---------------------- | :------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------- |
| POST   | `/upload/cover`         | `file`(Multipart)                                                                      | Upload game cover, returns stored path                                                                |
| POST   | `/upload/video`         | `file`(Multipart)                                                                      | Upload promo video, returns stored path                                                               |
| POST   | `/upload/package`       | `file`(Multipart)                                                                      | Upload game package (e.g. `.zip` / single-file `.html`); stored under `game.storage.dir`, not statically served |
| POST   | `/add/game`             | `gameName`, `gameIntroduction`, `coverPath`(opt), `videoPath`(opt), `gameFilePath`(opt), `version`(opt) | Register a new game (starts unpublished) |
| POST   | `/edit/game/files`      | `gameId`, `coverPath`(opt), `videoPath`(opt), `gameFilePath`(opt), `version`(opt)        | Replace files / bump version; replaced old files are cleaned up                                       |
| POST   | `/success/is_public`    | `gameId`                                                                               | Publish the game                                                                                      |
| POST   | `/fail/is_public`       | `gameId`                                                                               | Unpublish the game                                                                                    |
| POST   | `/edit/game/name`       | `gameId`, `newGameName`                                                                | Rename the game                                                                                       |
| POST   | `/edit/game/introduction` | `gameId`, `gameIntroduction`                                                         | Edit the game introduction                                                                            |
| GET    | `/select/games`         | None                                                                                   | All public games (for everyone)                                                                       |
| GET    | `/select/all/games`     | None                                                                                   | All games including unpublished ones (function-space management)                                      |
| GET    | `/select/game`          | `gameId`                                                                               | Game detail + increments download counter, returns `downloadUrl`                                      |
| GET    | `/download/game`        | `gameId`                                                                               | Stream the package as an attachment (UTF-8 filename, no counter change)                               |
| GET    | `/play/game`            | `gameId`                                                                               | Serve a `.html` / `.htm` package inline for in-browser play with a `CSP: sandbox` response header    |

---

### 🧩 Other Auxiliary Endpoints

| Method | Path                              | Params                        | Description                                            |
| :----- | :-------------------------------- | :---------------------------- | :----------------------------------------------------- |
| GET    | `/api/dynamic/dynamic/select/all` | `id`, `content`, `createTime` | Exact match query for feeds                            |
| POST   | `/api/dynamic/dynamic/write`      | `content`, `id`, `userId`     | Publish feed                                           |
| DELETE | `/api/dynamic/dynamic/delete`     | `id`, `createTime`            | Delete feed                                            |
| GET    | `/captcha`                        | None                          | Generate 4-character image captcha (Stored in Session) |
| GET    | `/checkCaptcha`                   | `inputCode`                   | Validate if captcha is correct                         |
| GET    | `/api/redis/get`                  | None                          | Redis connectivity test                                |

---

### 💡 Core Response Example

**1. Video Like Successful (POST `/api/video/add/like`)**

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

## 🧠 Troubleshooting & Pitfalls Guide

During development, we summarized a wealth of troubleshooting experience for complex full-stack scenarios (details in `Skill.txt`):

1. **AI Streaming Output Debounce**: Do not use characteristic text (like "Thinking...") as a state carrier. Use a `msgType='ai_thinking'` flag and filter it during rendering. The frontend must add an `aiLock` state lock to prevent polling and streaming requests from flooding the main thread.
2. **Exception Fallback**: If a click has no response, press `F12` and check Network for a screen full of red 500 errors. Spring AI's `.stream()` call must catch exceptions to prevent underlying 500 stack traces from being thrown directly to the frontend.
3. **Foreign Keys & Dirty Data**: When creating a group and inviting members, if the frontend silently swallows the backend `message`, it leads to "fake success". Errors should be explicitly exposed via `alert`, and the backend should use `@Transactional` to ensure consistency.
4. **SSE Endpoint 400 Troubleshooting**: Encountering `WebClientResponseException: 400 Bad Request` is highly likely due to the context fed to the AI being too long (`num_ctx` overflow), or the model not supporting Tool Calling.
5. **String Matching & Null Traps**: When writing the full database cleansing logic for prohibited words, be sure to prevent NullPointerExceptions from `Map.of()` caused by empty `nickname`. Also, the cleansing endpoint's `Controller` must perform exact matching on the `message` string returned by the `Service` (e.g., containing "has been reset"), otherwise "database modified but page stats still 0" false impressions will occur.
6. **Customer Service Prompt & Entry Links**: The site map must be passed via `client.prompt().system(systemPrompt).user(question)` — writing `.prompt(systemPrompt)` treats the whole prompt as user input and the routing rules get ignored. On the frontend, only convert `[label](path)` into a real `<a>` when `path` matches a strict whitelist of site `.html` paths; never inject the model's raw path into `href` (external-link / XSS risk).

## ⚠️ Known Limitations

- **Judge runs code on the host**: `AlgorithmJudgeService` compiles and executes submitted code directly with local toolchains in a temp directory — it is **not** a container/VM sandbox. Use it only in a trusted/personal environment and harden it before exposing it publicly.
- **Judge toolchain assumptions**: C/C++ need `gcc`/`g++` (the sample config points to Dev-Cpp's MinGW64), Java needs `javac`/`java` and a `Main` class, C# needs the .NET SDK (`dotnet build` cold start costs roughly 1–3 s per submission), Python needs `python` on PATH. Output comparison ignores line-ending style, trailing spaces and leading/trailing blank lines.
- **Random tests are generated per run**: each problem's `gen` uses Python `random`, so test cases differ between runs; a solution must be correct for the whole input range stated in the problem.
- **Game online play is limited to single-file `.html`/`.htm` packages** (e.g. studio exports); other package formats are download-only. Online play is isolated with `CSP: sandbox` and does not count as a download.
- **Local absolute paths**: storage directories (`video.storage.dir`, `game.storage.dir`, `algorithm.judge.*`) and the static `file:` location in `application.properties` are machine-specific; adjust them on each deployment.
- **`sql/` scripts are incremental**: run them in filename order on a fresh database (`01`, `02`, `03`…`13`, `13b`, `14`); some `ALTER` scripts (`13_game_upload.sql` in particular) are not re-runnable once their columns exist.

## 📄 License

This project is open-sourced under the [MIT License](LICENSE). You are free to use, modify, and distribute it, provided the copyright notice is retained.
