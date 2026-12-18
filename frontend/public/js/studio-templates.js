/* ===== 游戏工坊内置模板（纯前端，无外部依赖）=====
 * 每个模板：{ id, name, defaultName, html, css, js }
 * 模板代码里不使用反引号模板字符串，避免与外层模板字面量冲突。
 */
window.STUDIO_TEMPLATES = [
    /* ---------------- 1. 空白画布 ---------------- */
    {
        id: 'blank',
        name: '空白画布',
        defaultName: '我的小游戏',
        html: `<canvas id="game" width="640" height="420"></canvas>`,
        css: `* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: #101122; overflow: hidden; }
body { display: flex; align-items: center; justify-content: center; }
canvas { max-width: 100%; max-height: 100%; background: #191b36; border-radius: 14px; box-shadow: 0 16px 50px rgba(0,0,0,.5); }`,
        js: `// 空白模板：一个来回弹跳的小球，试着改改参数吧
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

const ball = { x: W / 2, y: H / 2, r: 22, vx: 260, vy: 190 };

let last = performance.now();
function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x < ball.r || ball.x > W - ball.r) ball.vx *= -1;
    if (ball.y < ball.r || ball.y > H - ball.r) ball.vy *= -1;

    ctx.clearRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#ff7ab8');
    g.addColorStop(1, '#7c5cff');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    requestAnimationFrame(loop);
}
requestAnimationFrame(loop);`
    },

    /* ---------------- 2. 贪吃蛇 ---------------- */
    {
        id: 'snake',
        name: '贪吃蛇',
        defaultName: '贪吃蛇',
        html: `<canvas id="game" width="480" height="480"></canvas>`,
        css: `* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: #0a0d1c; overflow: hidden; }
body { display: flex; align-items: center; justify-content: center; }
canvas { max-width: 100%; max-height: 100%; background: #14172b; border-radius: 14px; box-shadow: 0 16px 50px rgba(0,0,0,.55); }`,
        js: `// 贪吃蛇：方向键 / WASD 控制，吃到果实 +10 分，撞墙或撞到自己结束
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const CELL = 24;
const COLS = canvas.width / CELL;
const ROWS = canvas.height / CELL;
const SPEED = 110; // 每步毫秒数，越小越快

let snake, dir, nextDir, food, score, best = 0, dead, acc = 0, last = 0;

function reset() {
    snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    score = 0;
    dead = false;
    acc = 0;
    placeFood();
}
function placeFood() {
    do {
        food = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
    } while (snake.some(function (s) { return s.x === food.x && s.y === food.y; }));
}
function step() {
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS ||
        snake.some(function (s) { return s.x === head.x && s.y === head.y; })) {
        dead = true;
        best = Math.max(best, score);
        return;
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        placeFood();
    } else {
        snake.pop();
    }
}
function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}
function draw() {
    ctx.fillStyle = '#14172b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // 网格
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    for (let i = 1; i < COLS; i++) {
        ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, canvas.height); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(canvas.width, i * CELL); ctx.stroke();
    }
    // 果实
    const fx = food.x * CELL + CELL / 2, fy = food.y * CELL + CELL / 2;
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath(); ctx.arc(fx, fy, CELL * 0.32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(fx - 4, fy - 4, 3, 0, Math.PI * 2); ctx.fill();
    // 蛇身（从尾到头）
    for (let i = snake.length - 1; i >= 0; i--) {
        const s = snake[i];
        const t = i / Math.max(snake.length - 1, 1);
        ctx.fillStyle = i === 0
            ? '#8ff7b0'
            : 'rgb(' + Math.round(52 + t * 20) + ',' + Math.round(199 - t * 50) + ',' + Math.round(123 - t * 20) + ')';
        roundRect(s.x * CELL + 2, s.y * CELL + 2, CELL - 4, CELL - 4, 7);
        ctx.fill();
    }
    // 眼睛
    const h = snake[0];
    ctx.fillStyle = '#0b2b1a';
    const ex = h.x * CELL + CELL / 2 + dir.x * 3;
    const ey = h.y * CELL + CELL / 2 + dir.y * 3;
    ctx.beginPath(); ctx.arc(ex - 3 + dir.y * 3, ey - 3 + dir.x * 3, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ex + 3 - dir.y * 3, ey + 3 - dir.x * 3, 2.4, 0, Math.PI * 2); ctx.fill();
    // HUD
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('得分 ' + score, 14, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('最高 ' + best, canvas.width - 14, 27);
    // 结束遮罩
    if (dead) {
        ctx.fillStyle = 'rgba(8,10,24,0.72)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px system-ui, sans-serif';
        ctx.fillText('游戏结束', canvas.width / 2, canvas.height / 2 - 18);
        ctx.font = '15px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillText('本局得分 ' + score, canvas.width / 2, canvas.height / 2 + 16);
        ctx.fillStyle = '#8ff7b0';
        ctx.fillText('按 空格 / 回车 重新开始', canvas.width / 2, canvas.height / 2 + 50);
    }
}
function loop(now) {
    if (!last) last = now;
    const dt = now - last;
    last = now;
    if (!dead) {
        acc += dt;
        while (acc >= SPEED) {
            acc -= SPEED;
            step();
            if (dead) break;
        }
    }
    draw();
    requestAnimationFrame(loop);
}
document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    const map = {
        arrowup: [0, -1], w: [0, -1],
        arrowdown: [0, 1], s: [0, 1],
        arrowleft: [-1, 0], a: [-1, 0],
        arrowright: [1, 0], d: [1, 0]
    };
    if (map[k]) {
        e.preventDefault();
        const x = map[k][0], y = map[k][1];
        if (x === -dir.x && y === -dir.y) return; // 不能 180° 掉头
        nextDir = { x: x, y: y };
    } else if ((k === ' ' || k === 'enter') && dead) {
        e.preventDefault();
        reset();
    }
});
reset();
requestAnimationFrame(loop);`
    },

    /* ---------------- 3. 打砖块 ---------------- */
    {
        id: 'breakout',
        name: '打砖块',
        defaultName: '打砖块',
        html: `<canvas id="game" width="480" height="640"></canvas>`,
        css: `* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: #070919; overflow: hidden; }
body { display: flex; align-items: center; justify-content: center; }
canvas { max-width: 100%; max-height: 100%; border-radius: 14px; box-shadow: 0 16px 50px rgba(0,0,0,.6); touch-action: none; }`,
        js: `// 打砖块：鼠标 / 手指 / 左右方向键移动挡板，点击或空格发球
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

const paddle = { w: 96, h: 14, x: (W - 96) / 2, y: H - 44, speed: 560 };
const ball = { x: W / 2, y: H - 70, r: 8, vx: 0, vy: 0, speed: 380 };

const ROWS = 5, COLS = 8, BW = 48, BH = 20, GAP = 6, TOP = 74;
const LEFT = (W - (COLS * BW + (COLS - 1) * GAP)) / 2;
const COLORS = ['#ff5c7a', '#ff9f43', '#ffd93d', '#4ade80', '#4cc9f0'];

let bricks = [];
let score = 0, lives = 3, state = 'ready'; // ready | playing | win | over
const keys = {};
let pointerX = null;

function resetBricks() {
    bricks = [];
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            bricks.push({
                x: LEFT + c * (BW + GAP),
                y: TOP + r * (BH + GAP),
                w: BW, h: BH, color: COLORS[r], alive: true
            });
        }
    }
}
function resetBall() {
    ball.x = paddle.x + paddle.w / 2;
    ball.y = paddle.y - ball.r - 2;
    ball.vx = 0;
    ball.vy = 0;
    state = 'ready';
}
function launch() {
    if (state !== 'ready') return;
    state = 'playing';
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
    ball.vx = Math.cos(angle) * ball.speed;
    ball.vy = Math.sin(angle) * ball.speed;
}
function newGame() {
    score = 0;
    lives = 3;
    paddle.x = (W - paddle.w) / 2;
    ball.speed = 380;
    resetBricks();
    resetBall();
}
function update(dt) {
    // 挡板移动
    if (keys.left) paddle.x -= paddle.speed * dt;
    if (keys.right) paddle.x += paddle.speed * dt;
    if (pointerX !== null && !keys.left && !keys.right) {
        const target = pointerX - paddle.w / 2;
        paddle.x += (target - paddle.x) * Math.min(1, dt * 18);
    }
    paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));

    if (state === 'ready') {
        ball.x = paddle.x + paddle.w / 2;
        ball.y = paddle.y - ball.r - 2;
        return;
    }
    if (state !== 'playing') return;

    // 分步移动，避免高速穿透
    const steps = Math.max(1, Math.ceil(ball.speed * dt / 6));
    for (let i = 0; i < steps; i++) {
        ball.x += ball.vx * dt / steps;
        ball.y += ball.vy * dt / steps;

        // 墙壁
        if (ball.x - ball.r < 0) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); }
        if (ball.x + ball.r > W) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx); }
        if (ball.y - ball.r < 0) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); }

        // 挡板
        if (ball.vy > 0 &&
            ball.y + ball.r >= paddle.y && ball.y - ball.r <= paddle.y + paddle.h &&
            ball.x >= paddle.x - ball.r && ball.x <= paddle.x + paddle.w + ball.r) {
            const rel = Math.max(-1, Math.min(1, (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2)));
            const ang = rel * (Math.PI / 3); // 最多偏转 60°
            ball.speed = Math.min(560, ball.speed + 8);
            ball.vx = Math.sin(ang) * ball.speed;
            ball.vy = -Math.cos(ang) * ball.speed;
            ball.y = paddle.y - ball.r - 0.5;
        }

        // 砖块
        for (let k = 0; k < bricks.length; k++) {
            const b = bricks[k];
            if (!b.alive) continue;
            if (ball.x + ball.r < b.x || ball.x - ball.r > b.x + b.w ||
                ball.y + ball.r < b.y || ball.y - ball.r > b.y + b.h) continue;
            b.alive = false;
            score += 10;
            const dx = Math.abs(ball.x - (b.x + b.w / 2)) / (b.w / 2);
            const dy = Math.abs(ball.y - (b.y + b.h / 2)) / (b.h / 2);
            if (dx > dy) ball.vx *= -1; else ball.vy *= -1;
            break;
        }

        // 掉出底部
        if (ball.y - ball.r > H) {
            lives -= 1;
            if (lives <= 0) state = 'over';
            else resetBall();
            return;
        }
        // 全部清空
        if (bricks.every(function (b) { return !b.alive; })) {
            state = 'win';
            return;
        }
    }
}
function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
}
function draw() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#121433');
    g.addColorStop(1, '#0a0b1d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 砖块
    for (let k = 0; k < bricks.length; k++) {
        const b = bricks[k];
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        roundRect(b.x, b.y, b.w, b.h, 5);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(b.x + 4, b.y + 3, b.w - 8, 3);
    }
    // 挡板
    ctx.fillStyle = '#e9ecff';
    roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 7);
    ctx.fill();
    // 球
    ctx.fillStyle = '#ffd93d';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();

    // HUD
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('得分 ' + score, 16, 34);
    ctx.textAlign = 'right';
    ctx.fillText('生命 ' + '♥'.repeat(Math.max(0, lives)), W - 16, 34);

    // 提示 / 结算
    ctx.textAlign = 'center';
    if (state === 'ready') {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = '15px system-ui, sans-serif';
        ctx.fillText('点击画面或按空格发球', W / 2, H - 96);
    }
    if (state === 'win' || state === 'over') {
        ctx.fillStyle = 'rgba(6,8,22,0.72)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px system-ui, sans-serif';
        ctx.fillText(state === 'win' ? '通关啦！' : '游戏结束', W / 2, H / 2 - 14);
        ctx.font = '15px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillText('得分 ' + score, W / 2, H / 2 + 20);
        ctx.fillStyle = '#ffd93d';
        ctx.fillText('点击画面或按 R 重新开始', W / 2, H / 2 + 54);
    }
}
let last = 0;
function loop(now) {
    if (!last) last = now;
    const dt = Math.min((now - last) / 1000, 0.033);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
}
function pointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return (e.clientX - rect.left) * (W / rect.width);
}
canvas.addEventListener('pointermove', function (e) { pointerX = pointerPos(e); });
canvas.addEventListener('pointerleave', function () { pointerX = null; });
canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (state === 'win' || state === 'over') { newGame(); return; }
    pointerX = pointerPos(e);
    launch();
});
document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') { keys.left = true; pointerX = null; e.preventDefault(); }
    if (k === 'arrowright' || k === 'd') { keys.right = true; pointerX = null; e.preventDefault(); }
    if (k === ' ' || k === 'enter') {
        e.preventDefault();
        if (state === 'win' || state === 'over') newGame(); else launch();
    }
    if (k === 'r') newGame();
});
document.addEventListener('keyup', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') keys.left = false;
    if (k === 'arrowright' || k === 'd') keys.right = false;
});
newGame();
requestAnimationFrame(loop);`
    },

    /* ---------------- 4. 平台跳跃 ---------------- */
    {
        id: 'platformer',
        name: '平台跳跃',
        defaultName: '平台跳跃',
        html: `<canvas id="game" width="800" height="480"></canvas>`,
        css: `* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: #0d1424; overflow: hidden; }
body { display: flex; align-items: center; justify-content: center; }
canvas { max-width: 100%; max-height: 100%; border-radius: 14px; box-shadow: 0 16px 50px rgba(0,0,0,.55); }`,
        js: `// 平台跳跃：A/D 或 ←/→ 移动，空格 / W / ↑ 跳跃，收集金币并抵达终点旗帜
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

const GRAVITY = 1900;
const MOVE = 270;
const JUMP = -680;

const solids = [
    // 地面（中间留了两处缺口，掉下去会回到起点）
    { x: 0, y: 430, w: 200, h: 50 },
    { x: 260, y: 430, w: 180, h: 50 },
    { x: 500, y: 430, w: 300, h: 50 },
    // 空中平台
    { x: 150, y: 330, w: 120, h: 16 },
    { x: 330, y: 270, w: 120, h: 16 },
    { x: 520, y: 320, w: 110, h: 16 },
    { x: 640, y: 240, w: 110, h: 16 }
];
const player = { x: 40, y: 380, w: 30, h: 32, vx: 0, vy: 0, onGround: false, face: 1 };
const coinDefs = [
    { x: 210, y: 290 },
    { x: 390, y: 230 },
    { x: 575, y: 280 },
    { x: 695, y: 200 },
    { x: 610, y: 396 }
];
const goal = { x: 748, y: 350, w: 26, h: 80 };

let coins = [];
let got = 0, won = false, time = 0;
let jumpQueued = false;
const keys = {};

function reset() {
    player.x = 40; player.y = 380; player.vx = 0; player.vy = 0;
    player.onGround = false; player.face = 1;
    coins = coinDefs.map(function (c) { return { x: c.x, y: c.y, r: 10, got: false }; });
    got = 0; won = false; time = 0;
}
function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function update(dt) {
    if (won) { jumpQueued = false; return; }
    time += dt;

    // 水平输入
    let dir = 0;
    if (keys.left) dir -= 1;
    if (keys.right) dir += 1;
    player.vx = dir * MOVE;
    if (dir) player.face = dir;

    // 跳跃（只在落地时起跳）
    if (jumpQueued && player.onGround) {
        player.vy = JUMP;
        player.onGround = false;
    }
    jumpQueued = false;

    // 水平移动 + 碰撞
    player.x += player.vx * dt;
    for (let i = 0; i < solids.length; i++) {
        const s = solids[i];
        if (overlaps(player, s)) {
            if (player.vx > 0) player.x = s.x - player.w;
            else if (player.vx < 0) player.x = s.x + s.w;
        }
    }
    player.x = Math.max(0, Math.min(W - player.w, player.x));

    // 重力 + 垂直碰撞
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    player.onGround = false;
    for (let i = 0; i < solids.length; i++) {
        const s = solids[i];
        if (overlaps(player, s)) {
            if (player.vy > 0) {
                player.y = s.y - player.h;
                player.vy = 0;
                player.onGround = true;
            } else if (player.vy < 0) {
                player.y = s.y + s.h;
                player.vy = 0;
            }
        }
    }

    // 掉出屏幕底部：回到起点（已吃到的金币保留）
    if (player.y > H + 40) {
        player.x = 40; player.y = 380; player.vx = 0; player.vy = 0;
    }

    // 金币
    for (let i = 0; i < coins.length; i++) {
        const c = coins[i];
        if (c.got) continue;
        const dx = player.x + player.w / 2 - c.x;
        const dy = player.y + player.h / 2 - c.y;
        const reach = c.r + 20;
        if (dx * dx + dy * dy < reach * reach) { c.got = true; got += 1; }
    }

    // 终点旗帜
    if (overlaps(player, { x: goal.x - 12, y: goal.y, w: goal.w + 12, h: goal.h })) won = true;
}
function draw() {
    // 天空
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#3f8efc');
    sky.addColorStop(1, '#bfe4ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // 云
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const clouds = [[90, 80, 34], [130, 74, 26], [380, 120, 30], [420, 116, 24], [630, 70, 26], [668, 76, 20]];
    for (let i = 0; i < clouds.length; i++) {
        ctx.beginPath();
        ctx.arc(clouds[i][0], clouds[i][1], clouds[i][2], 0, Math.PI * 2);
        ctx.fill();
    }
    // 平台
    for (let i = 0; i < solids.length; i++) {
        const s = solids[i];
        ctx.fillStyle = '#2f6b46';
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.fillStyle = '#7ed957';
        ctx.fillRect(s.x, s.y, s.w, 6);
    }
    // 金币
    for (let i = 0; i < coins.length; i++) {
        const c = coins[i];
        if (c.got) continue;
        const yy = c.y + Math.sin(time * 4 + c.x) * 3;
        ctx.fillStyle = '#ffd23f';
        ctx.beginPath(); ctx.arc(c.x, yy, c.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#e0a400';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(c.x, yy, c.r - 3, 0, Math.PI * 2); ctx.stroke();
    }
    // 终点旗
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(goal.x, goal.y, 5, goal.h);
    const wave = Math.sin(time * 6) * 4;
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.moveTo(goal.x + 5, goal.y + 4);
    ctx.lineTo(goal.x + 44, goal.y + 16 + wave);
    ctx.lineTo(goal.x + 5, goal.y + 32);
    ctx.closePath();
    ctx.fill();
    // 玩家
    ctx.fillStyle = '#ff8a3d';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(player.x, player.y, player.w, player.h, 8);
    else ctx.rect(player.x, player.y, player.w, player.h);
    ctx.fill();
    ctx.fillStyle = '#1b1b2a';
    ctx.beginPath(); ctx.arc(player.x + 10 + player.face * 4, player.y + 11, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(player.x + 19 + player.face * 3, player.y + 11, 2.6, 0, Math.PI * 2); ctx.fill();
    // HUD
    ctx.fillStyle = 'rgba(10,20,40,0.55)';
    if (ctx.roundRect) {
        ctx.beginPath(); ctx.roundRect(14, 14, 156, 34, 10); ctx.fill();
    } else {
        ctx.fillRect(14, 14, 156, 34);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('金币 ' + got + ' / ' + coins.length, 28, 37);
    // 通关结算
    if (won) {
        ctx.fillStyle = 'rgba(8,14,30,0.62)';
        ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.fillText('通关！', W / 2, H / 2 - 14);
        ctx.font = '16px system-ui, sans-serif';
        ctx.fillText('金币 ' + got + ' / ' + coins.length + ' · 用时 ' + time.toFixed(1) + ' 秒', W / 2, H / 2 + 22);
        ctx.fillStyle = '#ffd23f';
        ctx.fillText('按 R 重新开始', W / 2, H / 2 + 56);
    }
}
let last = 0;
function loop(now) {
    if (!last) last = now;
    const dt = Math.min((now - last) / 1000, 0.033);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
}
document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') { keys.left = true; e.preventDefault(); }
    if (k === 'arrowright' || k === 'd') { keys.right = true; e.preventDefault(); }
    if (k === 'arrowup' || k === 'w' || k === ' ') {
        e.preventDefault();
        if (!e.repeat) jumpQueued = true;
    }
    if (k === 'r') reset();
});
document.addEventListener('keyup', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') keys.left = false;
    if (k === 'arrowright' || k === 'd') keys.right = false;
});
reset();
requestAnimationFrame(loop);`
    },

    /* ---------------- 5. 飞机大战 ---------------- */
    {
        id: 'shooter',
        name: '飞机大战',
        defaultName: '飞机大战',
        html: `<canvas id="game" width="480" height="640"></canvas>`,
        css: `* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: #05060f; overflow: hidden; }
body { display: flex; align-items: center; justify-content: center; }
canvas { max-width: 100%; max-height: 100%; border-radius: 14px; box-shadow: 0 16px 50px rgba(0,0,0,.65); touch-action: none; }`,
        js: `// 飞机大战：鼠标 / 手指拖动或方向键移动，自动开火，击落敌机得分
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

const player = { x: W / 2, y: H - 70, w: 30, h: 44, lives: 3, inv: 0 };
const bullets = [];
const enemies = [];
const particles = [];
const stars = [];
const keys = {};
let score = 0, best = 0, state = 'playing';
let fireTimer = 0, spawnTimer = 0, elapsed = 0;
let pointer = null;

for (let i = 0; i < 80; i++) {
    stars.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.6 + 0.4, v: 30 + Math.random() * 80 });
}
function boom(x, y, color, n, tiny) {
    for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (tiny ? 60 : 90) + Math.random() * 190;
        const life = 0.25 + Math.random() * 0.35;
        particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: life, max: life, color: color, size: tiny ? 2 : 2 + Math.random() * 3 });
    }
}
function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= (1 - dt * 2.5);
        p.vy *= (1 - dt * 2.5);
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
    }
}
function hurt() {
    if (player.inv > 0 || state !== 'playing') return;
    player.lives -= 1;
    player.inv = 1.5;
    boom(player.x, player.y, '#7fe3ff', 16);
    if (player.lives <= 0) {
        state = 'over';
        best = Math.max(best, score);
    }
}
function restart() {
    score = 0;
    elapsed = 0;
    player.x = W / 2;
    player.y = H - 70;
    player.lives = 3;
    player.inv = 1.2;
    bullets.length = 0;
    enemies.length = 0;
    particles.length = 0;
    fireTimer = 0;
    spawnTimer = 0.4;
    state = 'playing';
}
function update(dt) {
    elapsed += dt;
    for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.y += s.v * dt * (state === 'playing' ? 1 : 0.25);
        if (s.y > H) { s.y = -2; s.x = Math.random() * W; }
    }
    if (state !== 'playing') { updateParticles(dt); return; }

    // 玩家移动
    let dx = 0, dy = 0;
    if (keys.left) dx -= 1;
    if (keys.right) dx += 1;
    if (keys.up) dy -= 1;
    if (keys.down) dy += 1;
    if (dx || dy) {
        pointer = null;
        player.x += dx * 340 * dt;
        player.y += dy * 340 * dt;
    } else if (pointer) {
        player.x += (pointer.x - player.x) * Math.min(1, dt * 16);
        player.y += (pointer.y - 26 - player.y) * Math.min(1, dt * 16);
    }
    player.x = Math.max(16, Math.min(W - 16, player.x));
    player.y = Math.max(70, Math.min(H - 28, player.y));
    if (player.inv > 0) player.inv -= dt;

    // 自动开火
    fireTimer -= dt;
    if (fireTimer <= 0) {
        fireTimer = 0.15;
        bullets.push({ x: player.x - 7, y: player.y - 22, vy: -640 });
        bullets.push({ x: player.x + 7, y: player.y - 22, vy: -640 });
    }
    // 子弹
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.y += b.vy * dt;
        if (b.y < -14) bullets.splice(i, 1);
    }
    // 敌机生成（随时间变快）
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
        spawnTimer = Math.max(0.28, 0.78 - elapsed * 0.012);
        const r = Math.random();
        const type = r < 0.15 ? 2 : (r < 0.45 ? 1 : 0);
        const size = [26, 34, 46][type];
        const hp = [1, 2, 4][type];
        enemies.push({
            x: size / 2 + Math.random() * (W - size),
            y: -size,
            w: size, h: size,
            hp: hp, maxHp: hp,
            vy: 95 + Math.random() * 65 + elapsed * 3,
            sway: Math.random() * Math.PI * 2,
            score: [10, 20, 50][type],
            type: type,
            hit: 0
        });
    }
    // 敌机移动与碰撞
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.y += e.vy * dt;
        e.sway += dt * 2;
        e.x += Math.sin(e.sway) * 30 * dt;
        if (e.hit > 0) e.hit -= dt;
        e.x = Math.max(e.w / 2, Math.min(W - e.w / 2, e.x));

        // 撞到玩家
        if (Math.abs(e.x - player.x) < (e.w + player.w) / 2 * 0.7 &&
            Math.abs(e.y - player.y) < (e.h + player.h) / 2 * 0.7) {
            enemies.splice(i, 1);
            hurt();
            boom(e.x, e.y, '#ff6b6b', 12);
            continue;
        }
        if (e.y - e.h / 2 > H) { enemies.splice(i, 1); continue; }

        // 子弹命中
        let killed = false;
        for (let j = bullets.length - 1; j >= 0; j--) {
            const b = bullets[j];
            if (Math.abs(b.x - e.x) < e.w / 2 + 3 && Math.abs(b.y - e.y) < e.h / 2 + 5) {
                bullets.splice(j, 1);
                e.hp -= 1;
                e.hit = 0.08;
                boom(b.x, b.y, '#8fd3ff', 3, true);
                if (e.hp <= 0) {
                    killed = true;
                    score += e.score;
                    boom(e.x, e.y, e.type === 2 ? '#ffd93d' : '#ff9f43', 14);
                    break;
                }
            }
        }
        if (killed) enemies.splice(i, 1);
    }
    updateParticles(dt);
}
function drawShip() {
    ctx.save();
    ctx.translate(player.x, player.y);
    if (player.inv > 0 && Math.floor(player.inv * 14) % 2 === 0) ctx.globalAlpha = 0.35;
    // 尾焰
    const f = 10 + Math.random() * 8;
    ctx.fillStyle = 'rgba(110,220,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(-5, 20);
    ctx.lineTo(0, 20 + f);
    ctx.lineTo(5, 20);
    ctx.closePath();
    ctx.fill();
    // 机身
    ctx.fillStyle = '#7fe3ff';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(15, 10);
    ctx.lineTo(6, 16);
    ctx.lineTo(6, 20);
    ctx.lineTo(-6, 20);
    ctx.lineTo(-6, 16);
    ctx.lineTo(-15, 10);
    ctx.closePath();
    ctx.fill();
    // 驾驶舱
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -4, 4.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}
function drawEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const col = e.type === 2 ? '#ffd93d' : (e.type === 1 ? '#ff9f43' : '#ff5c7a');
    ctx.fillStyle = e.hit > 0 ? '#ffffff' : col;
    ctx.beginPath();
    ctx.moveTo(0, e.h / 2);
    ctx.lineTo(e.w / 2, -e.h / 2 + 6);
    ctx.lineTo(e.w / 5, -e.h / 2);
    ctx.lineTo(-e.w / 5, -e.h / 2);
    ctx.lineTo(-e.w / 2, -e.h / 2 + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(20,20,40,0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 0, e.w * 0.14, e.h * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    if (e.type > 0 && e.hp < e.maxHp) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(-e.w / 2, -e.h / 2 - 7, e.w * (e.hp / e.maxHp), 3);
    }
    ctx.restore();
}
function draw() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#050816');
    g.addColorStop(1, '#101a3a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 星空
    for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + s.r * 0.35) + ')';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
    }
    // 子弹
    for (let i = 0; i < bullets.length; i++) {
        const b = bullets[i];
        ctx.fillStyle = '#8fe8ff';
        ctx.fillRect(b.x - 2, b.y - 10, 4, 14);
        ctx.fillStyle = 'rgba(143,232,255,0.25)';
        ctx.fillRect(b.x - 4, b.y - 12, 8, 20);
    }
    // 敌机
    for (let i = 0; i < enemies.length; i++) drawEnemy(enemies[i]);
    // 粒子
    for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 玩家
    if (state === 'playing') drawShip();
    // HUD
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('得分 ' + score, 16, 32);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff7ab8';
    ctx.fillText('♥'.repeat(Math.max(0, player.lives)), W - 16, 32);
    // 结束
    if (state === 'over') {
        ctx.fillStyle = 'rgba(4,6,16,0.72)';
        ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 32px system-ui, sans-serif';
        ctx.fillText('游戏结束', W / 2, H / 2 - 18);
        ctx.font = '16px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.fillText('本局得分 ' + score + ' · 最高 ' + best, W / 2, H / 2 + 18);
        ctx.fillStyle = '#7fe3ff';
        ctx.fillText('点击画面或按空格重新开始', W / 2, H / 2 + 54);
    }
}
let last = 0;
function loop(now) {
    if (!last) last = now;
    const dt = Math.min((now - last) / 1000, 0.033);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
}
function pointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (e.clientX - rect.left) * (W / rect.width),
        y: (e.clientY - rect.top) * (H / rect.height)
    };
}
canvas.addEventListener('pointermove', function (e) {
    if (state !== 'playing') return;
    pointer = pointerPos(e);
});
canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (state === 'over') { restart(); return; }
    pointer = pointerPos(e);
});
document.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') { keys.left = true; e.preventDefault(); }
    if (k === 'arrowright' || k === 'd') { keys.right = true; e.preventDefault(); }
    if (k === 'arrowup' || k === 'w') { keys.up = true; e.preventDefault(); }
    if (k === 'arrowdown' || k === 's') { keys.down = true; e.preventDefault(); }
    if (k === ' ' || k === 'enter') {
        e.preventDefault();
        if (state === 'over') restart();
    }
});
document.addEventListener('keyup', function (e) {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') keys.left = false;
    if (k === 'arrowright' || k === 'd') keys.right = false;
    if (k === 'arrowup' || k === 'w') keys.up = false;
    if (k === 'arrowdown' || k === 's') keys.down = false;
});
restart();
requestAnimationFrame(loop);`
    }
];
