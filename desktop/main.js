/**
 * Youtube_AI 桌面客户端 —— Electron 主进程
 *
 * 职责：
 *   1. 单实例运行，创建启动页 + 主窗口
 *   2. 检测本机后端（默认 127.0.0.1:8080），未启动则自动拉起 backend jar
 *   3. 打包后把内的前端 dist 通过命令行参数覆盖给 Spring Boot，
 *      这样安装到任意目录都能正确加载页面
 *   4. 退出时清理后端子进程（含它派生的 ffmpeg 等）
 *   5. 外部链接交给系统浏览器，站内链接在窗口内跳转
 */
const { app, BrowserWindow, ipcMain, shell, dialog, Menu } = require('electron');
const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const CONFIG = require('./config.json');
const IS_DEV = !app.isPackaged;

// 诊断日志：无论窗口能否启动，都把关键步骤写到用户目录的日志文件，便于排查"双击没反应"
// 日志写到项目目录（E盘），不写C盘临时目录
const LOG_FILE = path.join(__dirname, 'debug.log');
function writeLog(line) {
  try {
    fs.appendFileSync(LOG_FILE, `[${new Date().toISOString()}] ${line}\n`, 'utf8');
  } catch (_) {}
}
writeLog('========== 进程启动 ==========');
writeLog(`electron=${process.versions.electron} node=${process.versions.node} packaged=${app.isPackaged}`);
writeLog(`resourcesPath=${process.resourcesPath}`);
process.on('uncaughtException', (err) => {
  writeLog('UNCAUGHT: ' + (err && err.stack ? err.stack : String(err)));
});
process.on('unhandledRejection', (err) => {
  writeLog('UNHANDLED REJECTION: ' + String(err));
});

let mainWindow = null;
let splashWindow = null;
let backendProcess = null;
let backendLog = [];
let shuttingDown = false;

const BASE_URL = `http://${CONFIG.backendHost}:${CONFIG.backendPort}`;

/* ---------- 工具函数 ---------- */

function log(...args) {
  const line = args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
  console.log('[Youtube_AI Desktop]', ...args);
  writeLog(line);
}

function resolveJarPath() {
  if (!IS_DEV) {
    const packaged = path.join(process.resourcesPath, 'backend', CONFIG.backendJar);
    if (fs.existsSync(packaged)) return packaged;
  }
  return path.resolve(__dirname, CONFIG.backendJarFallback);
}

function resolveFrontendDir() {
  if (!IS_DEV) {
    const packaged = path.join(process.resourcesPath, CONFIG.frontendDir);
    if (fs.existsSync(packaged)) return packaged;
  }
  return path.resolve(__dirname, '../frontend/dist');
}

/** 判断后端是否已经可访问 */
function probeBackend() {
  return new Promise((resolve) => {
    const req = http.get(`${BASE_URL}/index.html`, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.setTimeout(1500, () => { req.destroy(); resolve(false); });
    req.on('error', () => resolve(false));
  });
}

function waitForBackend(timeoutMs) {
  const start = Date.now();
  return new Promise((resolve) => {
    const tick = async () => {
      if (await probeBackend()) return resolve(true);
      if (Date.now() - start > timeoutMs) return resolve(false);
      setTimeout(tick, CONFIG.backendPollMs);
    };
    tick();
  });
}

/** 检测某个 Windows 进程是否存在 */
function isProcessRunning(procName) {
  try {
    const out = execSync(`tasklist /FI "IMAGENAME eq ${procName}.exe" /NH`, {
      encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out.toLowerCase().includes(procName.toLowerCase());
  } catch (_) {
    return false;
  }
}

function sendStatus(text, detail) {
  log(text, detail || '');
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.webContents.send('status', { text, detail: detail || '' });
  }
}

/* ---------- 启动页 ---------- */

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 420,
    height: 520,
    frame: false,
    resizable: false,
    transparent: false,
    backgroundColor: '#0f0f13',
    center: true,
    show: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true, preload: path.join(__dirname, 'preload.js') },
  });
  splashWindow.loadFile(path.join(__dirname, 'splash.html'));
}

/* ---------- 主窗口 ---------- */

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    show: false,
    backgroundColor: '#ffffff',
    title: 'Youtube_AI',
    icon: path.join(__dirname, 'icons', 'icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: true,
    },
  });

  Menu.setApplicationMenu(null);
  mainWindow.loadURL(`${BASE_URL}/index.html`);

  mainWindow.once('ready-to-show', () => {
    writeLog('主窗口 ready-to-show，显示窗口');
    mainWindow.show();
    if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
    splashWindow = null;
  });
  mainWindow.webContents.on('did-fail-load', (_e, code, desc, url) => {
    writeLog(`页面加载失败 code=${code} desc=${desc} url=${url}`);
  });

  // 外部链接用系统浏览器打开，站内链接保持在窗口内
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(BASE_URL) || url.startsWith('http://localhost:' + CONFIG.backendPort)) {
      return { action: 'allow' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

/* ---------- 后端生命周期 ---------- */

function startBackend() {
  const jarPath = resolveJarPath();
  if (!fs.existsSync(jarPath)) {
    throw new Error(`后端 jar 不存在：${jarPath}\n请先在 backend/ 目录执行 mvnw clean package -DskipTests 生成 jar，或修改 config.json 中的 backendJarFallback。`);
  }

  const args = ['-jar', jarPath];

  // 用打包内的前端目录覆盖 Spring 的静态资源根路径，保证安装后页面可用
  const frontendDir = resolveFrontendDir();
  if (frontendDir && fs.existsSync(frontendDir)) {
    const springPath = frontendDir.replace(/\\/g, '/');
    args.push(`--spring.web.resources.static-locations=file:${springPath}/,classpath:/static/`);
    log('覆盖静态资源目录：', springPath);
  }

  log('启动后端：', CONFIG.javaCmd, args.join(' '));
  backendProcess = spawn(CONFIG.javaCmd, args, {
    cwd: path.dirname(jarPath),
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const collect = (buf) => {
    const text = buf.toString('utf8');
    backendLog.push(text);
    if (backendLog.length > 200) backendLog.shift();
    if (/Started Youtube|Tomcat started|APPLICATION FAILED TO START|Error starting ApplicationContext/.test(text)) {
      sendStatus('后端已启动，正在连接…');
    }
  };
  backendProcess.stdout.on('data', collect);
  backendProcess.stderr.on('data', collect);

  backendProcess.on('exit', (code) => {
    if (shuttingDown) return;
    log('后端进程意外退出，code=', code);
    backendLog.push(`\n[进程退出 code=${code}]`);
    if (!mainWindow) {
      const detail = backendLog.slice(-25).join('').slice(-1500);
      dialog.showErrorBox('后端启动失败',
        `后端进程已退出（code=${code}）。\n\n可能原因：Java 未安装、端口 8080 被占用、或数据库/Redis 未就绪。\n\n后端日志末尾：\n${detail}`);
      app.quit();
    }
  });
}

function stopBackend() {
  if (!backendProcess || backendProcess.exitCode !== null) return;
  log('正在停止后端进程…');
  try {
    // 用 taskkill 杀整棵进程树（后端可能派生 ffmpeg 等子进程）
    execSync(`taskkill /PID ${backendProcess.pid} /T /F`, { windowsHide: true, stdio: 'ignore' });
  } catch (_) {
    try { backendProcess.kill('SIGTERM'); } catch (__) {}
  }
}

/* ---------- 应用主流程 ---------- */

async function bootstrap() {
  writeLog('bootstrap 开始，即将创建启动页');
  createSplashWindow();
  writeLog('启动页已创建');

  sendStatus('正在检查运行环境…');
  const missing = [];
  for (const dep of CONFIG.dependencies) {
    if (!isProcessRunning(dep.process)) missing.push(dep);
  }
  if (missing.length) {
    sendStatus('部分依赖服务未检测到',
      missing.map((d) => d.name + '：' + d.hint).join('\n'));
  } else {
    sendStatus('运行环境检查通过');
  }

  await new Promise((r) => setTimeout(r, missing.length ? 2200 : 600));

  sendStatus('正在检测后端服务…');
  if (await probeBackend()) {
    sendStatus('后端已在运行，正在连接…');
  } else {
    sendStatus('正在启动本地后端（首次可能需要 20~60 秒）…');
    try {
      startBackend();
    } catch (err) {
      dialog.showErrorBox('无法启动后端', err.message);
      app.quit();
      return;
    }
    const ok = await waitForBackend(CONFIG.backendStartTimeoutMs);
    if (!ok) {
      const detail = backendLog.slice(-30).join('').slice(-1800);
      const res = dialog.showMessageBoxSync({
        type: 'error',
        title: '后端启动超时',
        message: `等待后端（${BASE_URL}）超时。`,
        detail: (missing.length ? '未检测到这些服务：\n' + missing.map((d) => d.name).join('、') + '\n\n' : '') + '后端日志末尾：\n' + detail,
        buttons: ['重试', '退出'],
        defaultId: 0,
      });
      if (res === 0) { bootstrap(); return; }
      app.quit();
      return;
    }
  }

  sendStatus('启动完成，正在打开主界面…');
  await new Promise((r) => setTimeout(r, 500));
  writeLog('即将创建主窗口，目标=' + `${BASE_URL}/index.html`);
  createMainWindow();
  writeLog('主窗口创建完成');
}

/* ---------- 事件绑定 ---------- */

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    writeLog('app.whenReady 已触发');
    bootstrap();
  }).catch((err) => {
    writeLog('whenReady bootstrap 异常: ' + String(err));
  });

  app.on('before-quit', () => { shuttingDown = true; stopBackend(); });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

  ipcMain.on('open-external', (_e, url) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
  });
}
