/* ===== YouTube 仿站 公共工具 =====
 * 后端约定：
 *  - 所有接口返回 Result{code,success,message,data}
 *  - 参数全部是 @RequestParam，因此用 urlencoded / query string 提交
 */
const YT = (() => {
    const KEY = 'qwertyuiopasdfghjklzxcvbnmQWERTYUIOPASDFGHJKLZXCVBNM1234567890';

    // 与后端 RandomlyCreateID 一致的 13 位随机 ID（评论ID、动态ID由前端生成）
    function randId(len = 13) {
        let s = '';
        for (let i = 0; i < len; i++) s += KEY[Math.floor(Math.random() * KEY.length)];
        return s;
    }

    // 后端大量接口用 @RequestParam List<String>（如批量屏蔽 /api/video/obscure/users），
    // 这种参数必须「同名 key 重复出现」，即 userIds=a&userIds=b。
    // URLSearchParams.append 遇到数组会隐式 toString() 变成 "a,b"——虽然 Spring 默认
    // 也会按逗号拆分，但这里显式展开：语义准确，且不依赖 Spring 的隐式转换行为。
    function appendParam(q, k, v) {
        if (Array.isArray(v)) {
            for (const it of v) if (it !== undefined && it !== null) q.append(k, String(it));
        } else {
            q.append(k, String(v));
        }
    }

    async function request(method, path, params) {
        let url = path, opts = { method };

        // 🟢 新增：如果是 FormData（文件上传），直接透传，不要用 URLSearchParams 糟蹋它
        if (params instanceof FormData) {
            opts.body = params;
            // 注意：千万不要手动设置 Content-Type，浏览器会自动加上带 boundary 的 multipart/form-data
        }
        else if (method === 'GET' || method === 'DELETE') {
            if (params) {
                const q = new URLSearchParams();
                for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) appendParam(q, k, v);
                url = path + '?' + q.toString();
            }
        } else {
            const q = new URLSearchParams();
            for (const [k, v] of Object.entries(params || {})) if (v !== undefined && v !== null) appendParam(q, k, v);
            opts.headers = { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' };
            opts.body = q.toString();
        }

        const res = await fetch(url, opts);
        if (!res.ok && res.status === 404) throw new Error('接口不存在(404)：' + url);
        return res.json();
    }
    const api = {
        get: (p, params) => request('GET', p, params),
        post: (p, params) => request('POST', p, params),
        del: (p, params) => request('DELETE', p, params),
    };

    // ---------- 登录态（localStorage，登录后由 login.js 写入） ----------
    function user() {
        const userId = localStorage.getItem('userId');
        if (!userId) return null;
        return { userId, nickname: localStorage.getItem('nickname') || userId };
    }
    // 游客被拦截时记录来源页（当前页路径+query），登录成功后回跳。
    // 用 sessionStorage：新标签页打不开旧来源，也不会在会话间残留。
    const FROM_KEY = 'yt_from';
    // 只接受站内相对路径：拒绝 //evil.com、/\evil.com、http(s)://、data:、javascript: 等形态
    function safeFrom(v) {
        if (typeof v !== 'string' || !v) return '';
        if (v.startsWith('//') || v.startsWith('/\\')) return '';
        if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(v)) return '';   // 任何 scheme（http/https/data/javascript…）
        if (!/^[^/\\]/.test(v)) return '';                     // 必须是 "xxx.html?..." 形式的相对路径
        if (v.startsWith('login') || v.startsWith('register')) return ''; // 来源不能是登录/注册页自身
        return v;
    }
    function currentPath() {
        return location.pathname.replace(/^.*\//, '') + location.search + location.hash;
    }
    function requireLogin(msg) {
        if (user()) return true;
        try { sessionStorage.setItem(FROM_KEY, currentPath()); } catch (e) { /* 隐私模式忽略 */ }
        toast(msg || '请先登录');
        setTimeout(() => { location.href = 'login.html'; }, 600);
        return false;
    }
    function logout() {
        localStorage.removeItem('userId');
        localStorage.removeItem('nickname');
        // 头像缓存一并清掉：否则同浏览器换账号登录时会串号显示上一个人的头像
        localStorage.removeItem('avatar');
        location.href = 'index.html';
    }

    // ---------- 小工具 ----------
    function esc(s) {
        return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    /* ===== AI 回复富文本：围栏代码块 / 行内代码 / 数学公式 =====
     * 大模型返回的是 markdown 风格纯文本。之前直接 innerText 塞进去，结果
     * ```cpp 围栏、反引号、$...$ 全都原样暴露，代码挤在正文字体里，公式也没有数学排版。
     * 这里只做够用的子集，不引第三方 markdown 库：
     *   ```lang ... ``` → 等宽代码块（Consolas）
     *   `x`             → 行内等宽
     *   $$...$$ \[...\] → KaTeX 独立公式（没加载到 KaTeX 时退化成数学字体）
     *   $...$  \(...\)  → KaTeX 行内公式
     * 其余文本一律 esc 后按原样保留换行。
     */
    const RICH_RE = /```([\w+#.\-]*)[ \t]*\r?\n?([\s\S]*?)```|`([^`\n]+)`|\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^\n$]+?)\$|\\\(([\s\S]+?)\\\)/g;

    function mathHtml(tex, display) {
        const t = String(tex || '').trim();
        if (window.katex && t) {
            try {
                return `<span class="ai-math${display ? ' ai-math-block' : ''}">`
                    + window.katex.renderToString(t, { displayMode: !!display, throwOnError: false, strict: 'ignore' })
                    + '</span>';
            } catch (e) { /* 公式写坏了就走下面的降级分支，别让整条回复炸掉 */ }
        }
        return `<span class="ai-math-fallback${display ? ' ai-math-block' : ''}">${esc(t)}</span>`;
    }

    function codeHtml(code, lang) {
        const head = lang ? `<div class="ai-code-lang">${esc(lang)}</div>` : '';
        return `<div class="ai-code-block">${head}<pre><code>${esc(String(code).replace(/\s+$/, ''))}</code></pre></div>`;
    }

    function renderRich(raw) {
        const text = raw == null ? '' : String(raw);
        let out = '', last = 0, m;
        RICH_RE.lastIndex = 0;
        const pushText = t => {
            if (!t) return;
            let s = esc(t);
            // **加粗**：模型说明代码时几乎必用，之前星号会原样显示出来
            s = s.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
            // # ~ #### 小标题，收成独立一行
            s = s.replace(/(^|\n)[ \t]*(#{1,4})[ \t]+([^\n]+)/g,
                (mt, p, hashes, txt) => `${p}<span class="ai-h ai-h${hashes.length}">${txt}</span>`);
            out += s.replace(/\n/g, '<br>');
        };
        while ((m = RICH_RE.exec(text)) !== null) {
            pushText(text.slice(last, m.index));
            last = RICH_RE.lastIndex;
            if (m[2] !== undefined) out += codeHtml(m[2], m[1]);
            else if (m[3] !== undefined) out += `<code class="ai-inline">${esc(m[3])}</code>`;
            else {
                const tex = m[4] !== undefined ? m[4] : m[5] !== undefined ? m[5] : m[6] !== undefined ? m[6] : m[7];
                out += mathHtml(tex, m[4] !== undefined || m[5] !== undefined);
            }
        }
        pushText(text.slice(last));
        return out;
    }
    // Map 返回的列名可能是下划线或驼峰（取决于 MyBatis 配置），统一归一化后取值
    function norm(k) {
        return String(k).replace(/_([a-z0-9])/g, (m, c) => c.toUpperCase()).toLowerCase();
    }
    function pick(obj, ...keys) {
        if (!obj) return '';
        const map = {};
        for (const [k, v] of Object.entries(obj)) map[norm(k)] = v;
        for (const k of keys) {
            const v = map[norm(k)];
            if (v !== undefined && v !== null && v !== '') return v;
        }
        return '';
    }
    // 把数据库里存的本地绝对路径转成可访问的播放 URL
    // 后端已把 /videos/** 映射到配置的视频目录，因此取文件名拼到该前缀下即可
    function mediaUrl(p) {
        p = String(p || '').trim();
        if (!p) return '';
        if (/^(https?:|blob:|data:|\/videos\/)/i.test(p)) return p;
        const name = p.split(/[\\/]/).pop().replace(/[?#].*$/, '');
        return name ? '/videos/' + encodeURIComponent(name) : '';
    }

    // ---------- 评论表情（watch.html / shorts.html 共用） ----------
    // get/all/comments 与 select/parent/comments 现在会返回 emoji_url；没有该字段就是纯文字评论。
    function commentEmojiHtml(row) {
        const url = String(pick(row, 'emoji_url', 'emojiUrl') || '');
        if (!url) return '';
        return `<div class="cmt-emoji-box"><img class="cmt-emoji" src="${esc(url)}" alt="表情" loading="lazy"></div>`;
    }

    // 全页一个浮层：任何输入框的表情按钮都可以 open(anchor, onPick)
    const commentEmoji = (() => {
        let panel = null, rows = null, pickCb = null, lastAnchor = null;

        function close() { if (panel) panel.hidden = true; }
        function ensure() {
            if (panel) return panel;
            panel = document.createElement('div');
            panel.className = 'cmt-emoji-pop';
            panel.hidden = true;
            document.body.appendChild(panel);
            panel.addEventListener('click', e => {
                const cell = e.target.closest('[data-ce-id]');
                if (!cell) return;
                close();
                if (pickCb) pickCb({
                    emojiId: cell.dataset.ceId,
                    emojiOwner: cell.dataset.ceOwner || 'official',
                    url: cell.dataset.ceUrl,
                    name: cell.title || ''
                });
            });
            document.addEventListener('click', e => {
                if (panel && !panel.hidden && !panel.contains(e.target)
                    && !e.target.closest('[data-cmt-emoji-btn]')) close();
            });
            return panel;
        }

        async function open(anchor, cb) {
            const p = ensure();
            if (!p.hidden && lastAnchor === anchor) { close(); return; }  // 同一按钮再点 = 关闭
            lastAnchor = anchor;                                          // 换输入框则直接切过去
            pickCb = cb;
            const r = anchor.getBoundingClientRect();
            p.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 320)) + 'px';
            p.style.top = Math.max(8, Math.min(r.bottom + 6, window.innerHeight - 250)) + 'px';
            p.hidden = false;
            if (rows) return;
            p.innerHTML = '<div class="cmt-emoji-empty">表情加载中…</div>';
            try {
                const me = user();
                const res = await api.get('/api/private_message/emoji/list', me ? { me: me.userId } : {});
                rows = Array.isArray(res.data) ? res.data : [];
                if (!rows.length) { p.innerHTML = '<div class="cmt-emoji-empty">暂无可用表情</div>'; return; }
                p.innerHTML = rows.map(e => {
                    const url = String(pick(e, 'url') || '');
                    if (!url) return '';
                    const id = String(pick(e, 'emojiId', 'emoji_id') || '');
                    const owner = String(pick(e, 'emojiOwner', 'emoji_owner') || 'official');
                    const name = String(pick(e, 'name') || '表情');
                    return `<button type="button" class="cmt-emoji-cell" data-ce-id="${esc(id)}" data-ce-owner="${esc(owner)}" data-ce-url="${esc(url)}" title="${esc(name)}"><img src="${esc(url)}" alt="${esc(name)}" loading="lazy"></button>`;
                }).join('');
            } catch (err) {
                rows = null;
                p.innerHTML = `<div class="cmt-emoji-empty">表情加载失败：${esc(err.message)}</div>`;
            }
        }

        // 选中的表情挂在表单 DOM 上：发送时取回，成功后清掉
        function setPending(form, row) {
            const host = form.querySelector('.cf-btns') || form;
            let box = host.querySelector('.cmt-emoji-pending');
            if (!row) { if (box) box.remove(); form._pendingEmoji = null; return; }
            if (!box) {
                box = document.createElement('span');
                box.className = 'cmt-emoji-pending';
                host.appendChild(box);
            }
            box.innerHTML = `<img src="${esc(row.url)}" alt=""><button type="button" title="移除表情">×</button>`;
            box.querySelector('button').onclick = () => setPending(form, null);
            form._pendingEmoji = row;
        }
        const getPending = form => form._pendingEmoji || null;

        return { open, close, setPending, getPending, html: commentEmojiHtml };
    })();
    // ---------- 头像 ----------
    // 全站统一用这个函数渲染头像：有头像地址就出图片，没有就退回首字母。
    // 首字母用 .av-fb 垫在图片下面（见 style.css），所以图片 404 时自动露出首字母，
    // 不会出现"裂图"或空白圆圈，也不需要任何 onerror 内联脚本。
    function avatarHtml(name, avatarPath, extraClass) {
        const nm = String(name || '').trim();
        const initial = (nm.slice(0, 1) || '?').toUpperCase();
        const url = avatarPath ? mediaUrl(String(avatarPath)) : '';
        const cls = 'avatar' + (extraClass ? ' ' + extraClass : '');
        if (!url) return `<span class="${cls}">${esc(initial)}</span>`;
        return `<span class="${cls}"><span class="av-fb">${esc(initial)}</span><img src="${esc(url)}" alt="" loading="lazy"></span>`;
    }

    // 当前登录用户的头像地址：上传头像 / 打开个人主页时写进 localStorage.avatar。
    // 没缓存过就先渲染首字母，再由 refreshMyAvatar() 去后端补一次，这样顶栏在
    // 任何页面都能直接显示头像，不用先跑去个人主页"激活"。
    function myAvatar() {
        try { return localStorage.getItem('avatar') || ''; } catch (e) { return ''; }
    }
    let myAvatarBusy = false;
    async function refreshMyAvatar() {
        const u = user();
        if (!u || myAvatar() || myAvatarBusy) return;
        myAvatarBusy = true;
        try {
            const r = await api.get('/api/user/select/avatar', { userId: u.userId });
            const row = r && Array.isArray(r.data) ? r.data[0] : null;
            const av = row ? pick(row, 'avatar') : '';
            if (!av) return;
            try { localStorage.setItem('avatar', av); } catch (e) { /* 隐私模式忽略 */ }
            const el = document.getElementById('yt-me-av');
            if (el) el.outerHTML = avatarHtml(u.nickname, av);
        } catch (e) { /* 后端不可用就让首字母顶着 */ }
        finally { myAvatarBusy = false; }
    }

    // 视频封面：能取到播放地址时用视频首帧，取不到时退回纯色占位
    // 视频封面：优先用 cover_path（用户选的帧），没有则回退到视频首帧
    //就这一个函数。 首页/侧栏/搜索的结果都会自动优先显示封面。
    function thumb(v, extraCls) {
        const cls = 'thumb ' + (extraCls || '');
        const ic = '<div class="play-ic"></div>';

        const cover = pick(v, 'cover_path', 'coverPath');
        if (cover) {
            return `<div class="${cls}"><img src="${mediaUrl(cover)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;">${ic}</div>`;
        }

        const url = mediaUrl(pick(v, 'video_path', 'videoPath'));
        return url
            ? `<div class="${cls}"><video muted preload="metadata" playsinline src="${url}#t=0.1"></video>${ic}</div>`
            : `<div class="${cls}">&#9654;${ic}</div>`;
    }

    function timeAgo(t) {
        if (!t) return '';
        const d = new Date(String(t).replace(' ', 'T'));
        if (isNaN(d)) return '';
        const s = (Date.now() - d.getTime()) / 1000;
        if (s < 60) return '刚刚';
        if (s < 3600) return Math.floor(s / 60) + ' 分钟前';
        if (s < 86400) return Math.floor(s / 3600) + ' 小时前';
        // 一周内保留相对时间；超过 7 天改为具体日期（与 YouTube 一致）
        // 用整数天数判断，避免毫秒误差把「7 天前」误算成具体日期
        const days = Math.floor(s / 86400);
        if (days <= 7) return days + ' 天前';
        const m = d.getMonth() + 1;
        const day = d.getDate();
        // 今年只显示「X月X日」，往年补上年份
        return d.getFullYear() === new Date().getFullYear()
            ? `${m}月${day}日`
            : `${d.getFullYear()}年${m}月${day}日`;
    }
    function fmtNum(n) {
        n = Number(n || 0);
        if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + ' 万';
        return String(n);
    }
    function fmtFull(t) {
        if (!t) return '';
        const d = new Date(String(t).replace(' ', 'T'));
        if (isNaN(d)) return String(t);
        const p = x => String(x).padStart(2, '0');
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    }

    // ---------- 生日 ----------
    // 后端：GET /api/user/select/birthday?userId=xxx
    //   → { success:true, data:[{ birthday:"2000-10-31T00:00:00" }] }
    // 用户存在但没设生日时会返回 [{ birthday:null }]，所以必须判空，不能直接 String()
    const BDAY_CACHE_KEY = 'yt-birthday';
    const pad2 = n => String(n).padStart(2, '0');

    function todayMD() {
        const d = new Date();
        return pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    }
    // 后端可能返回 "2000-10-31"，也可能是被序列化成 UTC 的 "2000-10-30T16:00:00.000Z"。
    // 后者直接 slice(0,10) 在东八区会少一天，所以带时区的必须先转回本地日期。
    function normalizeBday(v) {
        const s = String(v || '').trim();
        if (!s) return '';
        if (/\d{4}-\d{2}-\d{2}T/.test(s) && /(Z|[+-]\d{2}:?\d{2})$/i.test(s)) {
            const d = new Date(s);
            if (isNaN(d)) return '';
            return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        }
        const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
        return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
    }
    function isBirthdayToday(bday) {
        const s = String(bday || '').slice(5, 10);      // "2000-10-31" → "10-31"
        if (!/^\d{2}-\d{2}$/.test(s)) return false;
        const md = todayMD();
        if (s === md) return true;
        // 2 月 29 日出生的人：平年按 2 月 28 日庆祝，免得四年才过一次
        const d = new Date();
        const leap = new Date(d.getFullYear(), 1, 29).getDate() === 29;
        return s === '02-29' && !leap && md === '02-28';
    }
    // 取某个用户的生日（yyyy-MM-dd）。后端查不到时，自己的生日退回本地缓存
    async function birthdayOf(userId) {
        if (!userId) return '';
        try {
            const r = await api.get('/api/user/select/birthday', { userId });
            const row = r && Array.isArray(r.data) ? r.data[0] : null;
            const s = normalizeBday(row ? pick(row, 'birthday') : '');
            if (s) {
                const u = user();
                if (u && u.userId === userId) {
                    try { localStorage.setItem(BDAY_CACHE_KEY, s); } catch (e) { /* 隐私模式忽略 */ }
                }
                return s;
            }
        } catch (e) { /* 接口不可用时走下面的本地兜底 */ }

        const u = user();
        if (u && u.userId === userId) {
            try { return localStorage.getItem(BDAY_CACHE_KEY) || ''; } catch (e) { return ''; }
        }
        return '';
    }

    // 全站生日贺卡：登录用户 + 今天生日 + 当天没弹过
    const BDAY_CARD_CSS = `
.yt-bday-card-mask{position:fixed;inset:0;z-index:4000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(8,8,10,.58);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);animation:yt-bday-fade .2s ease both;}
.yt-bday-card{position:relative;width:min(430px,92vw);max-height:90vh;overflow:auto;border-radius:22px;background:linear-gradient(160deg,#ffeaf3 0%,#fff8e8 52%,#e9f4ff 100%);box-shadow:0 26px 70px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.35) inset;animation:yt-bday-pop .4s cubic-bezier(.2,1.25,.45,1) both;}
[data-theme="dark"] .yt-bday-card{background:linear-gradient(160deg,#3a1b2a 0%,#332a17 52%,#152736 100%);box-shadow:0 26px 70px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.08) inset;}
.yt-bday-card-img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none;}
.yt-bday-card-body{padding:2px 26px 26px;text-align:center;}
.yt-bday-card-title{font-size:22px;line-height:1.35;font-weight:800;letter-spacing:1px;color:#c2276b;word-break:break-word;}
[data-theme="dark"] .yt-bday-card-title{color:#ff9dc4;}
.yt-bday-card-sub{margin-top:8px;font-size:13px;line-height:1.6;color:#77576a;}
[data-theme="dark"] .yt-bday-card-sub{color:#c7b3bd;}
.yt-bday-card-ok{margin-top:18px;height:38px;padding:0 28px;border:none;border-radius:19px;background:linear-gradient(135deg,#ff6f91,#ffa26b);color:#fff;font-size:14px;font-weight:600;cursor:pointer;box-shadow:0 6px 18px rgba(255,111,145,.4);transition:transform .15s ease,box-shadow .15s ease;}
.yt-bday-card-ok:hover{transform:translateY(-1px);box-shadow:0 9px 22px rgba(255,111,145,.5);}
.yt-bday-card-ok:active{transform:scale(.97);}
.yt-bday-card-close{position:absolute;top:10px;right:10px;width:32px;height:32px;padding:0;border:none;border-radius:50%;background:rgba(0,0,0,.28);color:#fff;font-size:20px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background .15s ease;}
.yt-bday-card-close:hover{background:rgba(0,0,0,.45);}
.yt-bday-card-mask.closing{animation:yt-bday-fade .18s ease reverse both;}
@keyframes yt-bday-fade{from{opacity:0}to{opacity:1}}
@keyframes yt-bday-pop{from{opacity:0;transform:translateY(16px) scale(.94)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){.yt-bday-card-mask,.yt-bday-card{animation:none;}}
`;

    function showBirthdayCard(nickname) {
        if (document.getElementById('yt-bday-card-mask')) return;
        if (!document.getElementById('yt-bday-card-css')) {
            const st = document.createElement('style');
            st.id = 'yt-bday-card-css';
            st.textContent = BDAY_CARD_CSS;
            document.head.appendChild(st);
        }

        const mask = document.createElement('div');
        mask.id = 'yt-bday-card-mask';
        mask.className = 'yt-bday-card-mask';
        mask.innerHTML = `
            <div class="yt-bday-card" role="dialog" aria-modal="true" aria-labelledby="yt-bday-card-title">
                <button class="yt-bday-card-close" id="yt-bday-card-close" type="button" aria-label="关闭">&times;</button>
                <img class="yt-bday-card-img" src="images/birthday-card.svg?v=1" alt="生日蛋糕插画">
                <div class="yt-bday-card-body">
                    <div class="yt-bday-card-title" id="yt-bday-card-title">生日快乐，${esc(nickname)}！</div>
                    <div class="yt-bday-card-sub">今天是属于你的日子，愿所有的美好都如期而至。</div>
                    <button class="yt-bday-card-ok" id="yt-bday-card-ok" type="button">收下祝福</button>
                </div>
            </div>`;
        document.body.appendChild(mask);

        let closed = false;
        const close = () => {
            if (closed) return;
            closed = true;
            mask.classList.add('closing');
            setTimeout(() => mask.remove(), 180);
        };
        mask.addEventListener('click', e => { if (e.target === mask) close(); });
        document.getElementById('yt-bday-card-close').addEventListener('click', close);
        document.getElementById('yt-bday-card-ok').addEventListener('click', close);
        document.addEventListener('keydown', function onKey(e) {
            if (e.key !== 'Escape') return;
            document.removeEventListener('keydown', onKey);
            close();
        });
    }

    async function maybeBirthdayCard() {
        const u = user();
        if (!u) return;

        let bday = '';
        try { bday = await birthdayOf(u.userId); } catch (e) { return; }
        if (!isBirthdayToday(bday)) return;

        const y = new Date().getFullYear();
        const key = 'yt-bday-card-' + u.userId + '-' + y + '-' + todayMD();
        try {
            if (localStorage.getItem(key)) return;   // 当天已经弹过
            localStorage.setItem(key, '1');
        } catch (e) { /* 隐私模式：无法记录，允许重复弹 */ }

        showBirthdayCard(u.nickname || u.userId);
    }

    let toastTimer = null;
    function toast(msg) {
        let el = document.getElementById('yt-toast');
        if (!el) { el = document.createElement('div'); el.id = 'yt-toast'; document.body.appendChild(el); }
        el.textContent = msg;
        el.style.display = 'block';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.style.display = 'none', 2600);
    }

    // ---------- 左侧导航栏图标 ----------
    const IC = {
        menu: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z"/></svg>',
        home: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M12 3.2 3.5 10.5V21h6v-6h5v6h6V10.5z"/></svg>',
        shorts: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M10.2 2.2 4.6 13.4h4.3L7.6 21.8l8.6-11.6h-4.5l1.4-8z"/></svg>',
        subs: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M6 4h13a2 2 0 0 1 2 2"/><path d="M10.8 10.6v4.8l4.2-2.4z" fill="currentColor" stroke="none"/></svg>',
        you: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/></svg>',
        history: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7v5l3.5 2"/><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3 8.5"/><path d="M3 3.5v5h5"/></svg>',
        music: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="7" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><path d="M10 18V5l11-2v13"/></svg>',
        live: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 16.2a6 6 0 0 0 0-8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 19.1a10 10 0 0 0 0-14.2"/></svg>',
        gaming: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 9h10a4 4 0 0 1 4 3.6l.5 4.2a2.2 2.2 0 0 1-3.9 1.6L15.9 16H8.1l-1.7 2.4a2.2 2.2 0 0 1-3.9-1.6L3 12.6A4 4 0 0 1 7 9z"/><path d="M7.5 12.5v2.5M6.25 13.75h2.5"/><circle cx="16" cy="13" r=".6" fill="currentColor"/><circle cx="18" cy="15" r=".6" fill="currentColor"/></svg>',
        chev: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M7.4 9.6 12 14.2l4.6-4.6L18 11l-6 6-6-6z"/></svg>',
        kids: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="4"/><path d="M10.5 9.3v5.4l4.5-2.7z" fill="currentColor" stroke="none"/></svg>',
        flag: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 4h12.5l-2.6 4 2.6 4H5"/></svg>',
        // 移动端底部 Tab 专用
        dyn: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9h10M7 13h10M7 17h6"/></svg>',
        msg: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 11.5a8 8 0 0 1-8 8 8.6 8.6 0 0 1-3.4-.7L4 20.5l1.7-4.6A8 8 0 1 1 20.5 11.5z"/><path d="M8.5 11.5h7M8.5 14.5h4"/></svg>',
        grid: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
        search: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="M16 16l4.5 4.5"/></svg>',
        mic: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
        bell: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 4.2 1.6 5.6 1.6 5.6H4.4S6 14.2 6 10"/><path d="M10.2 19h3.6"/></svg>',
        like:  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10.5 12 4h1.6c.9 0 1.5.8 1.3 1.6L14 10h4.2a2 2 0 0 1 1.95 2.45l-1.3 5.5A2 2 0 0 1 16.9 19H7"/><path d="M7 10.5V19"/><path d="M4 10.5h3V19H4z"/></svg>',
        liked: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10.5 12 4h1.6c.9 0 1.5.8 1.3 1.6L14 10h4.2a2 2 0 0 1 1.95 2.45l-1.3 5.5A2 2 0 0 1 16.9 19H7"/><path d="M7 10.5V19" fill="none"/><path d="M4 10.5h3V19H4z"/></svg>',

        // 专属于通知的图标
        cmtLike: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--link);"><path d="M7 10.5 12 4h1.6c.9 0 1.5.8 1.3 1.6L14 10h4.2a2 2 0 0 1 1.95 2.45l-1.3 5.5A2 2 0 0 1 16.9 19H7"/><path d="M7 10.5V19"/><path d="M4 10.5h3V19H4z"/></svg>',
        vidLike: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--link);"><path d="M7 10.5 12 4h1.6c.9 0 1.5.8 1.3 1.6L14 10h4.2a2 2 0 0 1 1.95 2.45l-1.3 5.5A2 2 0 0 1 16.9 19H7"/><path d="M7 10.5V19"/><path d="M4 10.5h3V19H4z"/></svg>'
    };

    // ---------- 消息提醒（顶栏铃铛）----------
    const NT_PAGE_SIZE = 20;
    const NT_POLL_MS = 5000;
    const NT_TYPE = {
        like:           { icon: IC.vidLike, label: '赞了你的视频' },
        comment_like:   { icon: IC.cmtLike, label: '赞了你的评论' },
        comment:        { icon: '\u{1F4AC}', label: '评论了你的视频' },
        reply:          { icon: '\u21A9\uFE0F', label: '回复了你的评论' },
        favorite:       { icon: '\u{1F516}', label: '收藏了你的视频' },
        follow:         { icon: '\u{1F464}', label: '关注了你' },
    };
    let ntTimer = null, ntBusy = false, ntStarted = false, ntOpen = false, ntLastSig = '';

    async function ntFetch() {
        const u = user();
        if (!u) return [];
        const r = await api.get('/api/video/notify', { me: u.userId, size: NT_PAGE_SIZE, offset: 0 });
        const rows = (r && r.data) || [];
        return Array.isArray(rows) ? rows : [];
    }

    function ntSig(rows) {
        return rows.map(n => [pick(n, 'notify_id'), pick(n, 'is_read')].join('|')).join(';');
    }

    function ntRow(n) {
        const type = String(pick(n, 'type') || '');
        const t = NT_TYPE[type] || { icon: '\u{1F514}', label: '有一条新消息' };
        const who = String(pick(n, 'nickname') || pick(n, 'from_user') || '有人');
        const vid = pick(n, 'video_id', 'videoId');
        const fromId = String(pick(n, 'from_user') || '');

        let href = '';
        if (type === 'follow') {
            href = fromId ? 'profile.html?userId=' + encodeURIComponent(fromId) + '&name=' + encodeURIComponent(who) : '';
        } else if (vid) {
            href = 'watch.html?id=' + encodeURIComponent(vid);
        }

        const isAnon = (type === 'favorite');
        const whoHtml = isAnon ? '' : `<b>${esc(who)}</b> `;

        const unread = Number(pick(n, 'is_read') || 0) === 0;
        let text = String(pick(n, 'contents') || '').trim();

        // 去重：如果通知内容开头有 "@对方昵称 "，把它切掉
        if (text.startsWith('@' + who)) {
            text = text.substring(who.length + 1).trim();
        }

        // 有头像就用头像当图标（YouTube 也是这么做的），没有才用类型图标
        const av = String(pick(n, 'avatar') || '');
        const lead = av
            ? `<span class="nt-av">${avatarHtml(who, av)}</span>`
            : `<span class="nt-ic" style="display:flex; align-items:center; justify-content:center;">${t.icon}</span>`;

        return `
        <div class="nt-item ${unread ? 'unread' : ''}"${href ? ` data-href="${esc(href)}"` : ''}>
            ${lead}
            <div class="nt-txt">
                <div class="nt-line">${whoHtml}${esc(text || t.label)}</div>
                <div class="nt-time">${esc(timeAgo(pick(n, 'create_time')) || '')}</div>
            </div>
        </div>`;
    }

    async function ntRefresh(force) {
        let rows;
        try { rows = await ntFetch(); } catch (e) { return; /* 后端不可用时保持现状 */ }
        const sig = ntSig(rows);
        if (!force && sig === ntLastSig) return;
        ntLastSig = sig;
        const unread = rows.filter(n => Number(pick(n, 'is_read') || 0) === 0).length;
        const badge = document.getElementById('nt-badge');
        if (badge) {
            badge.textContent = unread > 99 ? '99+' : String(unread);
            badge.style.display = unread > 0 ? '' : 'none';
        }
        // 面板没打开就不渲染列表，省掉无谓的 DOM 写入
        const list = document.getElementById('nt-list');
        if (list && ntOpen) {
            list.innerHTML = rows.length ? rows.map(ntRow).join('')
                : '<div class="nt-empty">暂无消息提醒</div>';
        }
    }

    function ntSchedule() {
        if (document.hidden) { ntTimer = null; return; }
        ntTimer = setTimeout(async () => {
            if (!ntBusy && !document.hidden) {
                ntBusy = true;
                try { await ntRefresh(false); } catch (e) { /* 单轮失败不中断轮询 */ }
                finally { ntBusy = false; }
            }
            ntSchedule();
        }, NT_POLL_MS);
    }

    function ntBind() {
        const btn = document.getElementById('nt-btn');
        const panel = document.getElementById('nt-panel');
        const list = document.getElementById('nt-list');
        if (!btn || !panel || !list) return;
        btn.addEventListener('click', async e => {
            e.stopPropagation();
            ntOpen = !ntOpen;
            panel.classList.toggle('open', ntOpen);
            if (ntOpen) {
                list.innerHTML = '<div class="nt-empty">加载中…</div>';
                await ntRefresh(true);

                const u = user();
                if (u) {
                    try {
                        await api.post('/api/video/notify/read/all', { me: u.userId });
                    } catch (err) { /* 标记失败不影响查看 */ }

                    const badge = document.getElementById('nt-badge');
                    if (badge) { badge.textContent = '0'; badge.style.display = 'none'; }

                    await ntRefresh(true);
                }
            }
        });
        panel.addEventListener('click', e => e.stopPropagation());
        list.addEventListener('click', e => {
            const item = e.target.closest('[data-href]');
            if (item) location.href = item.dataset.href;
        });
        if (!ntStarted) {
            ntStarted = true;
            document.addEventListener('click', () => {
                if (!ntOpen) return;
                ntOpen = false;
                const p = document.getElementById('nt-panel');
                if (p) p.classList.remove('open');
            });
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    if (ntTimer) { clearTimeout(ntTimer); ntTimer = null; }
                } else if (!ntTimer) {
                    ntRefresh(false).catch(() => { /* 忽略 */ });
                    ntSchedule();
                }
            });
        }
        ntRefresh(false).catch(() => { /* 忽略 */ });
        if (!ntTimer) ntSchedule();
    }

    // 侧栏展开/收起状态（mini = 72px 图标窄栏，hide = 完全隐藏）
    function applySb(m) {
        document.documentElement.setAttribute('data-sb', m);
        try { localStorage.setItem('yt-sb', m); } catch (e) { /* 隐私模式忽略 */ }
    }
    try {
        const m0 = localStorage.getItem('yt-sb');
        const def = window.innerWidth <= 1100 ? 'hide' : 'full';
        document.documentElement.setAttribute('data-sb',
            (m0 === 'mini' || m0 === 'hide' || m0 === 'full') ? m0 : def);
    } catch (e) { document.documentElement.setAttribute('data-sb', 'full'); }

    // ---------- 侧栏宽度：拖右边缘自由伸缩 + 记忆 ----------
    // 宽度只存在 CSS 变量 --sb-w 上，.sb 的宽度和 body 的 padding-left 都读它，
    // 所以拖动时只需要改一个变量，两者永远同步，不会出现"栏变宽了内容区没让位"。
    const SB_W_KEY = 'yt_sb_width';
    const SB_MIN_W = 180, SB_MAX_W = 440, SB_DEF_W = 240;
    function clampSbW(w) {
        return Math.min(SB_MAX_W, Math.max(SB_MIN_W, Math.round(w)));
    }
    function applySbWidth(w) {
        document.documentElement.style.setProperty('--sb-w', clampSbW(w) + 'px');
    }
    function savedSbW() {
        const raw = parseInt(localStorage.getItem(SB_W_KEY), 10);
        return (raw >= SB_MIN_W && raw <= SB_MAX_W) ? raw : SB_DEF_W;
    }
    // 尽早应用，避免首屏先按 240 画一遍再跳成用户设的宽度
    try {
        const w0 = parseInt(localStorage.getItem(SB_W_KEY), 10);
        if (w0 >= SB_MIN_W && w0 <= SB_MAX_W) applySbWidth(w0);
    } catch (e) { /* 隐私模式忽略 */ }

    function initSbResize() {
        if (document.getElementById('sb-resize')) return;
        const grip = document.createElement('div');
        grip.id = 'sb-resize';
        grip.className = 'sb-resize';
        grip.title = '拖动调整宽度（双击恢复默认）';
        grip.setAttribute('role', 'separator');
        grip.setAttribute('aria-label', '调整左侧栏宽度');
        document.body.appendChild(grip);

        let dragging = false, startX = 0, startW = 0;
        grip.addEventListener('pointerdown', e => {
            // 只有展开态能拖；迷你/隐藏态没有可拖的边界
            if (document.documentElement.getAttribute('data-sb') !== 'full') return;
            const nav = document.getElementById('app-sidebar');
            startW = nav ? nav.offsetWidth : savedSbW();
            startX = e.clientX;
            dragging = true;
            try { grip.setPointerCapture(e.pointerId); } catch (err) { /* 合成事件或旧浏览器没有指针捕获，忽略 */ }
            document.body.classList.add('sb-resizing');
            e.preventDefault();
        });
        grip.addEventListener('pointermove', e => {
            if (!dragging) return;
            applySbWidth(startW + (e.clientX - startX));
        });
        const stopDrag = () => {
            if (!dragging) return;
            dragging = false;
            document.body.classList.remove('sb-resizing');
            const nav = document.getElementById('app-sidebar');
            const w = nav ? nav.offsetWidth : clampSbW(startW);
            try { localStorage.setItem(SB_W_KEY, String(clampSbW(w))); } catch (e) { /* 忽略 */ }
        };
        grip.addEventListener('pointerup', stopDrag);
        grip.addEventListener('pointercancel', stopDrag);
        // 双击恢复默认，方便拖歪了回位
        grip.addEventListener('dblclick', () => {
            document.documentElement.style.removeProperty('--sb-w');
            try { localStorage.removeItem(SB_W_KEY); } catch (e) { /* 忽略 */ }
        });
    }

    // ---------- 侧栏 HTML ----------
    function sidebarHtml(u) {
        const page = (location.pathname.match(/[^/]+\.html/i) || ['index.html'])[0].toLowerCase();
        const isHome = page === 'index.html';
        const isYou = page === 'profile.html';
        const isHistory = page === 'history.html';
        const isShorts = page === 'shorts.html';
        const isReports = page === 'reports.html';
        const item = (icon, label, opts) => {
            opts = opts || {};
            let h = '<a class="sb-item' + (opts.active ? ' active' : '') + '"';
            if (opts.href) h += ' href="' + opts.href + '"';
            if (opts.toast) h += ' data-toast="' + esc(opts.toast) + '"';
            h += ' title="' + esc(label) + '">' + icon + '<span class="sb-lbl">' + esc(label) + '</span></a>';
            return h;
        };
        const rail = '<div class="sb-rail">'
            + item(IC.home, '首页', { href: 'index.html', active: isHome })
            + item(IC.shorts, 'Shorts', { href: 'shorts.html', active: isShorts })
            + item(IC.subs, '订阅', { href: 'profile.html' })
            + item(IC.you, '你', { href: 'profile.html', active: isYou })
            + item(IC.history, '历史', { href: 'history.html', active: isHistory })
            + '</div>';
        const more = ['科技', '美食', '旅行', '电影', '军事'].map(c =>
            item(IC.grid, c, { href: 'index.html?q=' + encodeURIComponent(c) })).join('');
        return rail + '<div class="sb-hide">'
            + '<div class="sb-sec">'
            + item(IC.home, '首页', { href: 'index.html', active: isHome })
            + item(IC.shorts, 'Shorts', { href: 'shorts.html', active: isShorts })
            + item(IC.subs, '订阅', { href: 'profile.html' })
            + item(IC.you, '你', { href: 'profile.html', active: isYou })
            + item(IC.history, '历史', { href: 'history.html', active: isHistory })
            + '</div>'
            + (u ? '' : '<div class="sb-sec sb-guest">Sign in to like videos, comment, and subscribe.<br><a href="login.html" class="btn primary sb-signin">Sign in</a></div>')
            + '<div class="sb-sec"><div class="sb-h">探索</div>'
            + item(IC.music, '音乐', { href: 'index.html?q=' + encodeURIComponent('音乐') })
            + item(IC.gaming, '游戏', { href: 'index.html?q=' + encodeURIComponent('游戏') })
            + item(IC.grid, 'Playables', { toast: 'Playables 暂未开放' })
            + '<a class="sb-item" id="yt-sb-more">' + IC.chev + '<span class="sb-lbl">显示更多</span></a>'
            + '<div class="sb-more-items" id="yt-sb-more-list">' + more + '</div>'
            + '</div>'
            + '<div class="sb-sec"><div class="sb-h">YouTube 的更多产品</div>'
            + item(IC.subs, 'YouTube Premium', { toast: 'YouTube Premium 暂未开放' })
            + item(IC.music, 'YouTube Music', { toast: 'YouTube Music 暂未开放' })
            + item(IC.kids, 'YouTube Kids', { toast: 'YouTube Kids 暂未开放' })
            + '</div>'
            + '<div class="sb-sec">'
            + item(IC.flag, '举报历史', { href: 'reports.html', active: isReports })
            + '</div>'
            + '</div>';
    }

    // ---------- 侧栏挂载与交互 ----------
    function renderSidebar(u) {
        let nav = document.getElementById('app-sidebar');
        if (!nav) {
            nav = document.createElement('nav');
            nav.id = 'app-sidebar';
            nav.className = 'sb';
            document.body.prepend(nav);
        }
        nav.innerHTML = sidebarHtml(u);
        document.documentElement.classList.add('has-sb');
        initSbResize();

        // 未开放项：点击给提示，不跳页
        nav.querySelectorAll('[data-toast]').forEach(el => {
            el.addEventListener('click', e => { e.preventDefault(); toast(el.dataset.toast); });
        });
        const moreBtn = document.getElementById('yt-sb-more');
        const moreList = document.getElementById('yt-sb-more-list');
        if (moreBtn && moreList) {
            moreBtn.addEventListener('click', e => {
                e.preventDefault();
                const open = moreList.classList.toggle('open');
                moreBtn.querySelector('.sb-lbl').textContent = open ? '显示更少' : '显示更多';
                moreBtn.classList.toggle('up', open);
            });
        }
    }

    function bindSbToggle() {
        const btn = document.getElementById('yt-sb-btn');
        if (!btn || btn.dataset.bound) return;
        btn.dataset.bound = '1';
        btn.addEventListener('click', () => {
            const cur = document.documentElement.getAttribute('data-sb');
            // full → mini → 隐藏 → full（窄屏下直接在展开/隐藏间切换）
            if (window.innerWidth <= 1100) {
                applySb(cur === 'hide' ? 'full' : 'hide');
            } else if (cur === 'mini') {
                applySb('hide');
            } else if (cur === 'hide') {
                applySb('full');
            } else {
                applySb('mini');
            }
        });
    }

    // ---------- 移动端底部 Tab 栏 ----------
    function renderMobileTabbar() {
        // 样式以独立文件注入，避免逐个 HTML 加 link；只在加载了 common.js 的页面生效
        if (!document.getElementById('yt-mobile-css')) {
            const link = document.createElement('link');
            link.id = 'yt-mobile-css';
            link.rel = 'stylesheet';
            link.href = 'css/mobile.css?v=2';
            document.head.appendChild(link);
        }
        // iPhone 留海 / 底部黑条：让 env(safe-area-inset-*) 生效
        const vp = document.querySelector('meta[name="viewport"]');
        if (vp && vp.content.indexOf('viewport-fit') < 0) vp.content += ', viewport-fit=cover';

        const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
        document.documentElement.classList.add('has-mtab');
        if (page === 'shorts.html') document.documentElement.classList.add('is-shorts');
        if (page === 'message.html') document.documentElement.classList.add('is-msg');

        const u = user();
        const tabs = [
            { href: 'index.html', icon: IC.home, label: '首页', match: ['index.html'] },
            { href: 'shorts.html', icon: IC.shorts, label: 'Shorts', match: ['shorts.html'] },
            { href: 'dynamic.html', icon: IC.dyn, label: '动态', match: ['dynamic.html'] },
            { href: 'message.html', icon: IC.msg, label: '私信', match: ['message.html'] },
            { href: u ? 'profile.html' : 'login.html', icon: IC.you, label: '我', match: ['profile.html', 'accounts.html'] }
        ];
        const nav = document.createElement('nav');
        nav.id = 'm-tabbar';
        nav.className = 'm-tabbar';
        nav.setAttribute('aria-label', '底部导航');
        nav.innerHTML = tabs.map(t =>
            '<a class="m-tab' + (t.match.indexOf(page) >= 0 ? ' active' : '') + '" href="' + t.href + '">'
            + '<span class="m-tab-ic">' + t.icon + '</span>'
            + '<span class="m-tab-lb">' + t.label + '</span></a>'
        ).join('');
        document.body.appendChild(nav);
    }
    document.addEventListener('DOMContentLoaded', renderMobileTabbar);

    // ---------- 智能客服：全站注入样式与脚本 ----------
    (function loadCustomerService() {
        if (!document.getElementById('yt-cs-css')) {
            const link = document.createElement('link');
            link.id = 'yt-cs-css';
            link.rel = 'stylesheet';
            link.href = 'css/customer-service.css?v=2';
            document.head.appendChild(link);
        }
        if (!document.getElementById('yt-cs-js')) {
            const s = document.createElement('script');
            s.id = 'yt-cs-js';
            s.src = 'js/customer-service.js?v=4';
            document.body.appendChild(s);
        }
    })();

    // ---------- 搜索下拉：搜索历史 + 8 条热度词条 ----------
    const SEARCH_HISTORY_KEY = 'yt_search_history';
    const TRASH_IC = '<svg viewBox="0 0 24 24" width="9" height="9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/></svg>';
    const HOT_FALLBACK = [
        '什么是Java', 'AI总结去哪了', 'Spring Boot教程', '减肥食谱推荐',
        'C++和Rust的区别', '考研英语攻略', '穿搭技巧', '搞笑视频合集'
    ];
    let hotTermsCache = null, hotTermsAt = 0;

    function getSearchHistory() {
        try {
            const a = JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY) || '[]');
            return Array.isArray(a) ? a.filter(x => typeof x === 'string' && x.trim()) : [];
        } catch (e) { return []; }
    }
    function addSearchHistory(kw) {
        if (!kw) return;
        try {
            const h = getSearchHistory().filter(x => x !== kw);
            h.unshift(kw);
            localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(h.slice(0, 12)));
        } catch (e) { /* 隐私模式下 localStorage 可能不可写 */ }
    }
    function removeSearchHistory(kw) {
        try {
            localStorage.setItem(SEARCH_HISTORY_KEY,
                JSON.stringify(getSearchHistory().filter(x => x !== kw)));
        } catch (e) { /* 隐私模式下 localStorage 可能不可写 */ }
    }
    function shortHotTerm(title) {
        let t = String(title || '').trim().split(/[|｜，,。！!？?：:；;]/)[0].trim();
        if (t.length > 16) t = t.slice(0, 15) + '…';
        return t;
    }
    // 从热榜视频里按播放量加权随机抽 8 个词条，再按热度排序展示
    function pickHotTerms(list) {
        const seen = new Set(), pool = [];
        (Array.isArray(list) ? list : []).forEach(v => {
            const term = shortHotTerm(pick(v, 'title'));
            if (!term || seen.has(term)) return;
            seen.add(term);
            const ts = Number(pick(v, 'create_time'));
            pool.push({
                term,
                views: Math.max(0, Number(pick(v, 'view_count', 'viewCount')) || 0),
                fresh: ts ? Date.now() - (ts > 1e12 ? ts : ts * 1000) < 7 * 86400000 : false
            });
        });
        pool.sort((a, b) => b.views - a.views);
        const top = pool.slice(0, Math.min(24, pool.length));
        const out = [];
        while (out.length < 8 && top.length) {
            const weights = top.map(v => Math.log(v.views + 2));
            let r = Math.random() * weights.reduce((a, b) => a + b, 0);
            let i = 0;
            for (; i < weights.length; i++) { r -= weights[i]; if (r <= 0) break; }
            out.push(top.splice(Math.min(i, top.length - 1), 1)[0]);
        }
        HOT_FALLBACK.forEach(term => {
            if (out.length >= 8 || out.some(v => v.term === term)) return;
            out.push({ term, views: 0, fresh: false });
        });
        out.sort((a, b) => b.views - a.views);
        return out.slice(0, 8);
    }

    // ---------- 顶栏渲染 ----------
    function renderHeader() {
        const box = document.getElementById('app-header');
        if (!box) return;
        const u = user();

        if (u) {
            YT.api.post('/api/user/trigger/birthday').catch(() => {});
        }

        const q = new URLSearchParams(location.search).get('q') || '';
        box.innerHTML = `
        <header class="hd">
            <button class="icon-btn" id="yt-sb-btn" type="button" title="菜单">${IC.menu}</button>
            <a class="logo" href="index.html">
                <svg viewBox="0 0 90 20" height="20"><path d="M27.97 3.12A3.51 3.51 0 0 0 25.5.64C23.27.07 14.6.07 14.6.07S5.93.07 3.7.64A3.51 3.51 0 0 0 1.23 3.12C.66 5.35.66 10 .66 10s0 4.65.57 6.88a3.51 3.51 0 0 0 2.47 2.48c2.23.57 10.9.57 10.9.57s8.67 0 10.9-.57a3.51 3.51 0 0 0 2.47-2.48c.57-2.23.57-6.88.57-6.88s0-4.65-.57-6.88z" fill="#FF0000"/><path d="M11.73 14.29L19.06 10l-7.33-4.29z" fill="#fff"/></svg>
                <span>YouTube</span><sup class="logo-cc">CN</sup>
            </a>
            <div class="search-wrap">
                <form class="search" id="yt-search">
                    <input id="yt-search-input" placeholder="搜索" value="${esc(q)}" autocomplete="off">
                    <button type="submit" title="搜索">${IC.search}</button>
                </form>
                <div class="search-suggest" id="yt-search-suggest" style="display:none;"></div>
            </div>
            <button class="icon-btn" id="yt-mic" type="button" title="语音搜索">${IC.mic}</button>
            <div class="hd-right">
                ${typeof YT_THEME !== 'undefined' ? YT_THEME.toggleHtml() : ''}
                ${u ? `
                    <a href="upload.html" class="icon-btn" title="上传视频">&#8679;</a>
                    <a href="dynamic.html" class="icon-btn" title="动态">&#9993;</a>
                    <div class="nt-wrap">
                        <button class="icon-btn" id="nt-btn" title="消息提醒">${IC.bell}<span class="nt-badge" id="nt-badge" style="display:none;">0</span></button>
                        <div class="nt-panel" id="nt-panel">
                            <div class="nt-head">消息提醒</div>
                            <div class="nt-list" id="nt-list"><div class="nt-empty">加载中…</div></div>
                        </div>
                    </div>
                    <div class="menu-wrap">
                        <button class="icon-btn" id="yt-menu-btn" style="width:auto;padding:0 4px;">
                            <span id="yt-me-av">${avatarHtml(u.nickname || u.userId, myAvatar())}</span>
                        </button>
                        <div class="menu" id="yt-menu">
                            <div class="m-name">${esc(u.nickname)}<br><span style="color:var(--text-tertiary);font-size:12px;">ID: ${esc(u.userId)}</span></div>
                            <a href="profile.html">我的频道</a>
                            <a href="accounts.html">切换账号</a>
                            <a href="message.html">私信</a>
                            <a href="upload.html">上传视频</a>
                            <a href="dynamic.html">我的动态</a>
                            <a href="settings.html">设置</a>
                            <button id="yt-logout">退出登录</button>
                        </div>
                    </div>`
            : `<a href="login.html" class="btn primary">登录</a>
                   <a href="register.html" class="btn">注册</a>`}
            </div>
        </header>`;

        const searchForm = document.getElementById('yt-search');
        const searchInput = document.getElementById('yt-search-input');
        const suggest = document.getElementById('yt-search-suggest');

        function hideSuggest() { suggest.style.display = 'none'; }
        function submitSearch(kw) {
            kw = String(kw || '').trim();
            addSearchHistory(kw);
            hideSuggest();
            location.href = kw ? 'index.html?q=' + encodeURIComponent(kw) : 'index.html';
        }
        function renderHistory() {
            const h = getSearchHistory();
            const head = `<div class="ss-head"><span class="ss-title">搜索历史</span>`
                + (h.length ? '<button class="ss-clear" type="button">清空</button>' : '') + '</div>';
            const chips = h.length
                ? `<div class="ss-chips">${h.map(x =>
                    `<span class="ss-chip-wrap">
                        <button class="ss-chip" type="button" data-history="${esc(x)}">${esc(x)}</button>
                        <button class="ss-history-del" type="button" data-del="${esc(x)}" title="删除此记录" aria-label="删除搜索历史">${TRASH_IC}</button>
                    </span>`).join('')}</div>`
                : '<div class="ss-empty">还没有搜索记录</div>';
            suggest.innerHTML = head + chips + '<div class="ss-hot-title">全站热搜</div><div class="ss-hot-grid"></div>';
        }
        function renderHot(items) {
            const grid = suggest.querySelector('.ss-hot-grid');
            if (!grid) return;
            grid.innerHTML = items.map((v, i) => {
                const badge = i < 2 ? '<span class="ss-badge hot">热</span>'
                    : (v.fresh ? '<span class="ss-badge new">新</span>' : '');
                return `<div class="ss-hot-item" data-kw="${esc(v.term)}">
                    <span class="ss-rank">${i + 1}</span>
                    <span class="ss-hot-text">${esc(v.term)}</span>${badge}
                </div>`;
            }).join('');
        }
        async function ensureHot() {
            if (hotTermsCache && Date.now() - hotTermsAt < 5 * 60 * 1000) {
                renderHot(hotTermsCache);
                return;
            }
            try {
                const res = await api.get('/api/video/select/hot/video', {
                    viewerId: (typeof user === 'function' && (user() || {}).userId) || ''
                });
                const terms = pickHotTerms(res.data);
                if (terms.length) { hotTermsCache = terms; hotTermsAt = Date.now(); }
            } catch (e) { /* 接口不可用时沿用兜底词条 */ }
            renderHot(hotTermsCache || pickHotTerms([]));
        }
        searchForm.addEventListener('submit', e => {
            e.preventDefault();
            submitSearch(searchInput.value);
        });
        searchInput.addEventListener('focus', () => {
            renderHistory();
            renderHot(hotTermsCache || pickHotTerms([]));   // 先渲染兜底，避免等接口时空白
            suggest.style.display = 'block';
            ensureHot();
        });
        document.addEventListener('mousedown', e => {
            if (!searchForm.contains(e.target) && !suggest.contains(e.target)) hideSuggest();
        });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') hideSuggest(); });
        suggest.addEventListener('click', e => {
            const del = e.target.closest('.ss-history-del');
            if (del) {
                e.preventDefault(); e.stopPropagation();
                removeSearchHistory(del.dataset.del);
                renderHistory();
                renderHot(hotTermsCache || pickHotTerms([]));
                return;
            }
            if (e.target.closest('.ss-clear')) {
                try { localStorage.removeItem(SEARCH_HISTORY_KEY); } catch (err) { }
                renderHistory();
                renderHot(hotTermsCache || pickHotTerms([]));
                return;
            }
            const history = e.target.closest('[data-history]');
            const hot = e.target.closest('[data-kw]');
            const kw = history ? history.dataset.history : (hot ? hot.dataset.kw : '');
            if (kw) submitSearch(kw);
        });
        renderSidebar(u);
        const mic = document.getElementById('yt-mic');

        //新增语音功能，便于搜索
        if (mic) {
            mic.addEventListener('click', async () => {
                // Web Speech API 兼容检测
                const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (!SpeechRecognition) {
                    // 浏览器不支持 -> 提示并可选择回退到录音上传
                    return YT.toast('当前浏览器不支持语音识别，建议使用 Chrome；或启用「录音上传」回退功能（开发中）。');
                }

                const inputEl = document.getElementById('yt-search-input');
                const form = document.getElementById('yt-search');
                const rec = new SpeechRecognition();
                rec.lang = 'zh-CN';         // 根据需要设置识别语言
                rec.interimResults = true;  // 显示临时结果（可选）
                rec.maxAlternatives = 1;
                let finalText = '';

                // 可选：改变按钮样式以表示正在录音
                mic.classList.add('listening');
                YT.toast('请开始说话…');

                rec.onresult = (ev) => {
                    let interim = '';
                    for (let i = ev.resultIndex; i < ev.results.length; i++) {
                        const r = ev.results[i];
                        if (r.isFinal) finalText += r[0].transcript;
                        else interim += r[0].transcript;
                    }
                    // 把临时/最终识别结果显示在输入框（不自动提交，用户可编辑）
                    inputEl.value = (finalText + interim).trim();
                };

                rec.onerror = (e) => {
                    mic.classList.remove('listening');
                    YT.toast('语音识别出错：' + (e.error || e.message || '未知错误'));
                };

                rec.onend = () => {
                    mic.classList.remove('listening');
                    // 识别结束后，如果有结果就提交搜索
                    if (inputEl.value && inputEl.value.trim()) {
                        // 自动跳转到搜索结果页面（与已有搜索一致，并记录历史）
                        submitSearch(inputEl.value.trim());
                    } else {
                        YT.toast('未识别到有效文本');
                    }
                };

                try {
                    rec.start();
                } catch (err) {
                    mic.classList.remove('listening');
                    YT.toast('无法开始语音识别：' + err.message);
                }
            });
        }

        const btn = document.getElementById('yt-menu-btn');
        if (btn) {
            const menu = document.getElementById('yt-menu');
            btn.addEventListener('click', e => { e.stopPropagation(); menu.classList.toggle('open'); });
            document.addEventListener('click', () => menu.classList.remove('open'));
            document.getElementById('yt-logout').addEventListener('click', logout);
        }
        if (typeof YT_THEME !== 'undefined') YT_THEME.bind();
        bindSbToggle();
        ntBind();          // 铃铛只在登录态下渲染出来，未登录时函数内部自动跳过
        refreshMyAvatar(); // 本地没缓存头像时，去后端补一张，顶栏任何页面都能显示
    }

    // ---------- 评论区智能词条（抖音小蓝词）：自动识别实体/话题词，蓝色可点 + 放大镜直达搜索 ----------
    // 纯前端实现：疑问句对象 + 话题词表 + 中文分词话题词 + 英文技术词，最多标 4 个。

    // 没有搜索价值的泛词、语气词，标出来反而打扰阅读
    const SEARCH_STOP = new Set([
        '什么', '怎么', '怎样', '为什么', '如何', '是否', '可以', '这个', '那个', '这些', '那些',
        '一个', '一下', '真的', '其实', '就是', '不是', '没有', '这样', '那样', '现在', '今天',
        '昨天', '明天', '觉得', '知道', '告诉', '看看', '说说', '聊聊', '请问', '问一下', '求助',
        '大佬', '新手', '大家', '视频', '主播', '评论', '内容', '东西', '事情', '问题', '时候',
        '地方', '情况', '意思', '答案', '谢谢', '感谢', '你好', '楼主', '兄弟', '朋友', '代码',
        '区别', '配置', '理解', '使用', '实现', '安装', '学习', '真好', '讲得', '数据', '推荐',
        '喜欢', '看完', '感觉', '应该', '可能', '需要', '建议', '方法', '原因', 'script', 'alert'
    ]);

    // 疑问句 / 求推荐模式：优先抓用户真正想搜的对象（"什么是Java"→Java，"AI总结去哪了"→AI总结）
    const ASK_PATTERNS = [
        /什么是([^\s，。？！?！,.;；]{2,12})/g,
        /([^\s，。？！?！,.;；]{2,12})是什么/g,
        /如何(?:使用|实现|配置|安装|学习|理解)?([^\s，。？！?！,.;；]{2,12})/g,
        /([^\s，。？！?！,.;；]{2,12})(?:怎么用|怎么学|怎么配置|怎么实现)/g,
        /([^\s，。？！?！,.;；]{2,12})和([^\s，。？！?！,.;；]{2,12}?)的?区别/g,
        /([^\s，。？！?！,.;；]{2,10})(?:去哪了|在哪|哪里有|哪里找|哪里买)/g,
        /(?:求推荐|想看|想学|想找|想买|想|求)([^\s，。？！?！,.;；]{2,10})/g,
        /([^\s，。？！?！,.;；]{2,10})(?:教程|攻略|测评|推荐|清单|怎么做|怎么学|是什么意思)/g
    ];
    // 常见可搜索实体/话题词（技术词 + 泛兴趣词），命中即标蓝
    const SMART_DICT = [
        'Java', 'Java基础', 'Java进阶', 'Java面试', 'Spring', 'Spring Boot', 'SpringCloud',
        'MyBatis', 'MySQL', 'Redis', 'MongoDB', 'Docker', 'Kubernetes', 'K8s', 'Linux', 'Git',
        'Maven', 'Nginx', 'Vue', 'React', 'Angular', 'Node.js', 'TypeScript', 'JavaScript',
        'HTML', 'CSS', 'Python', 'Go语言', 'C语言', 'Rust', 'PHP', '算法', '数据结构',
        '设计模式', '多线程', '线程池', 'JVM', 'GC', '集合框架', '微服务', '分布式', '高并发',
        '数据库', '前端开发', '后端开发', '全栈开发', '面试题', '简历优化', '源码解析',
        '项目实战', 'DeepSeek', 'ChatGPT', '人工智能', '大模型', 'AI绘画', 'AI总结', 'AIGC',
        '减肥食谱', '减脂餐', '显瘦穿搭', '通勤穿搭', '早八穿搭', '护肤', '化妆', '健身',
        '瑜伽', '露营', '旅行攻略', '美食教程', '拍照技巧', '手机摄影', '滤镜', '壁纸',
        '头像', '表情包', '考研', '高考', '英语', '四六级', '面试技巧', '求职', '旅行',
        '美食', '游戏攻略', '电影推荐', '电视剧', '小说推荐', '歌曲', 'iPhone', '华为',
        '小米', '苹果', '特斯拉', '耐克', '优衣库'
    ];
    // 话题词常见后缀：用中文分词结果兜底，只认明显有搜索价值的词
    const TOPIC_TAIL = /(教程|攻略|测评|推荐|清单|神器|好物|食谱|穿搭|护肤|健身|减肥|面试|简历|考研|高考|留学|旅游|露营|美食|拍照|滤镜|壁纸|头像|文案|游戏|电影|电视剧|小说|歌曲|手机|电脑|相机|耳机|键盘|显卡|系统|软件|网站|框架|数据库|算法|源码|项目|经验)$/;
    // 英文技术词：Java / Python / Node.js / Spring 等
    const EN_WORD_RE = /\b[A-Za-z][A-Za-z0-9.]*\b/g;
    // C++ / C# 的 + # 不属于 \b 单词边界，单独识别
    const SPECIAL_TECH = ['C++', 'C#'];

    // 放大镜用 SVG 画，不用 emoji
    const SEARCH_IC = '<svg class="search-term-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5 21 21"></path></svg>';

    // 从一段评论里挑出值得搜索的词；疑问句和英文词优先，最多 4 个避免满屏下划线
    function extractSearchTerms(text) {
        const raw = String(text == null ? '' : text);
        const found = [];
        const add = w => {
            let t = String(w || '').trim();
            t = t.replace(/^(?:求推荐|求教|想看|想学|想找|想买|请问|问一下|求|想|帮)+/, ''); // 去掉捕获到的引导词
            if (!t || SEARCH_STOP.has(t) || found.includes(t)) return;
            if (/^[\s\p{P}\p{S}]+$/u.test(t)) return;           // 纯标点/符号
            if (/[\u4e00-\u9fa5]/.test(t)) {                     // 中文词 2~8 字
                if (t.length < 2 || t.length > 8) return;
            } else if (t.length < 2) return;                     // 英文词至少 2 字符
            found.push(t);
        };

        SMART_DICT.forEach(t => { if (raw.includes(t)) add(t); });
        ASK_PATTERNS.forEach(re => {
            re.lastIndex = 0;
            let m;
            while ((m = re.exec(raw)) !== null) for (let i = 1; i < m.length; i++) add(m[i]);
        });
        SPECIAL_TECH.forEach(t => { if (raw.includes(t)) add(t); });
        EN_WORD_RE.lastIndex = 0;
        let em;
        while ((em = EN_WORD_RE.exec(raw)) !== null) add(em[0]);

        // 中文分词兜底：只保留话题词表命中或带明显话题后缀的词，避免普通陈述句满屏下划线
        if (typeof Intl !== 'undefined' && Intl.Segmenter) {
            try {
                const seg = new Intl.Segmenter('zh-CN', { granularity: 'word' });
                for (const part of seg.segment(raw)) {
                    if (!part.isWordLike) continue;
                    const t = String(part.segment).trim();
                    if (!/[\u4e00-\u9fa5]/.test(t) || t.length < 2 || t.length > 6) continue;
                    if (SMART_DICT.includes(t) || TOPIC_TAIL.test(t)) add(t);
                }
            } catch (e) { /* 旧浏览器没有 Segmenter 时跳过 */ }
        }

        // 去掉被更长词条包含、且没有独立出现的碎片词（AI总结 里的 AI、减肥食谱 里的 减肥）
        const countStandalone = (text, w) => {
            const escRe = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const re = /[\u4e00-\u9fa5]/.test(w)
                ? new RegExp(escRe, 'g')
                : new RegExp('\\b' + escRe + '\\b', 'g');
            return (text.match(re) || []).length;
        };
        const cleaned = found.filter((w, i) => !found.some((other, j) => {
            if (i === j || other.length <= w.length || !other.includes(w)) return false;
            return countStandalone(raw.split(other).join(''), w) === 0;
        }));
        return cleaned.slice(0, 4);
    }

    // 纯文本 → 带标记的 HTML（先整体转义，再占位符替换，避免 XSS 与二次解析）
    function markSearchable(text) {
        const raw = String(text == null ? '' : text);
        const terms = extractSearchTerms(raw).sort((a, b) => b.length - a.length);
        if (!terms.length) return esc(raw);
        let html = esc(raw);
        const tokens = [];
        terms.forEach((word, i) => {
            const safeWord = esc(word);
            if (!safeWord || html.indexOf(safeWord) < 0) return;
            const token = '\u0001S' + i + 'E';
            tokens[i] = '<a class="search-term" href="index.html?q=' + encodeURIComponent(word)
                + '" title="搜索：' + safeWord + '" data-term="' + safeWord + '">'
                + '<span class="search-term-text">' + safeWord + '</span>' + SEARCH_IC + '</a>';
            html = html.split(safeWord).join(token);
        });
        return html.replace(/\u0001S(\d+)E/g, (m, i) => tokens[Number(i)] || '');
    }

    // ---------- 视频隐私状态（本地标记：后端列表/详情目前不返回 is_public） ----------
    const PRIVATE_VIDEO_KEY = 'yt_private_videos';
    function privateVideoIds() {
        try {
            const arr = JSON.parse(localStorage.getItem(PRIVATE_VIDEO_KEY) || '[]');
            return Array.isArray(arr) ? arr.map(String) : [];
        } catch (e) { return []; }
    }
    function isPrivateVideo(id) {
        return privateVideoIds().includes(String(id));
    }
    function markPrivateVideo(id) {
        const ids = privateVideoIds(), k = String(id);
        if (ids.includes(k)) return;
        ids.push(k);
        try { localStorage.setItem(PRIVATE_VIDEO_KEY, JSON.stringify(ids)); } catch (e) { }
    }

    document.addEventListener('DOMContentLoaded', renderHeader);
    // 生日贺卡：全站生效，仅登录用户且今天生日时弹一次
    document.addEventListener('DOMContentLoaded', () => { maybeBirthdayCard().catch(() => { }); });

    // ---------- 悬浮球拖拽（智能客服 / DeepSeek 助手） ----------
    // 只拖动圆球；面板自动贴到球旁边。位置存 localStorage，刷新后保持。
    function makeDraggable(el, opts) {
        if (!el) return null;
        const key = opts.storageKey;
        const panel = opts.panel || null;
        const GAP = 12;
        el.classList.add('draggable-fab');
        el.style.touchAction = 'none';
        // 球里的 img 默认可原生拖拽，会抢走 pointermove，必须关掉
        el.querySelectorAll('img').forEach(img => {
            img.draggable = false;
            img.style.pointerEvents = 'none';
        });
        // 兜底：禁止浏览器原生拖拽接管指针，否则 pointercancel 会中断拖动
        el.addEventListener('dragstart', e => e.preventDefault());

        const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
        function saved() {
            try {
                const p = JSON.parse(localStorage.getItem(key) || 'null');
                return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null;
            } catch (e) { return null; }
        }
        function apply(x, y) {
            el.style.right = 'auto'; el.style.bottom = 'auto';
            el.style.left = x + 'px'; el.style.top = y + 'px';
        }
        function positionPanel() {
            if (!panel) return;
            const r = el.getBoundingClientRect();
            const w = panel.offsetWidth || 380;
            const h = panel.offsetHeight || 600;
            let left = r.right + GAP;
            if (left + w > window.innerWidth - 8) left = r.left - w - GAP;
            left = clamp(left, 8, Math.max(8, window.innerWidth - w - 8));
            const top = clamp(r.top + r.height / 2 - h / 2, 8, Math.max(8, window.innerHeight - h - 8));
            panel.style.right = 'auto'; panel.style.bottom = 'auto';
            panel.style.left = left + 'px'; panel.style.top = top + 'px';
        }
        function initPosition() {
            const p = saved();
            const r = el.getBoundingClientRect();
            if (p) {
                apply(clamp(p.x, 0, Math.max(0, window.innerWidth - r.width)),
                    clamp(p.y, 0, Math.max(0, window.innerHeight - r.height)));
            }
            positionPanel();
        }
        initPosition();
        window.addEventListener('resize', () => initPosition());

        let dragging = false, moved = false, pid = null, offX = 0, offY = 0, justDragged = false;
        // 监听挂在 window 上，指针移出圆球后仍能继续拖动
        function onMove(e) {
            if (!dragging || e.pointerId !== pid) return;
            const r = el.getBoundingClientRect();
            const x = clamp(e.clientX - offX, 0, Math.max(0, window.innerWidth - r.width));
            const y = clamp(e.clientY - offY, 0, Math.max(0, window.innerHeight - r.height));
            if (Math.abs(x - r.left) > 2 || Math.abs(y - r.top) > 2) moved = true;
            apply(x, y);
            positionPanel();
        }
        function end(e) {
            if (!dragging || (e && e.pointerId !== pid)) return;
            dragging = false;
            el.classList.remove('dragging');
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', end);
            window.removeEventListener('pointercancel', end);
            if (moved) {
                justDragged = true;
                const r = el.getBoundingClientRect();
                try { localStorage.setItem(key, JSON.stringify({ x: r.left, y: r.top })); } catch (err) { }
            }
        }
        el.addEventListener('pointerdown', e => {
            if (e.button !== undefined && e.button !== 0) return;
            const r = el.getBoundingClientRect();
            dragging = true; moved = false; pid = e.pointerId;
            offX = e.clientX - r.left; offY = e.clientY - r.top;
            el.classList.add('dragging');
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', end);
            window.addEventListener('pointercancel', end);
        });
        // 拖动结束浏览器会补发 click，这里吞掉，避免误开关面板
        el.addEventListener('click', e => {
            if (!justDragged) return;
            justDragged = false;
            e.preventDefault(); e.stopImmediatePropagation();
        }, true);
        return { syncPanel: positionPanel };
    }

    return { api, randId, user, requireLogin, logout, esc, pick, mediaUrl, thumb, timeAgo, fmtNum,
        fmtFull, toast, safeFrom, currentPath, FROM_KEY, IC, todayMD, isBirthdayToday, birthdayOf,
        avatarHtml, myAvatar, refreshMyAvatar, commentEmoji, renderRich,
        markSearchable, makeDraggable, isPrivateVideo, markPrivateVideo };})();
//截止2026/10/16/8:34，我已经修复了通知红点bug，以上的红点bug注释作废
//2026/10/21/14:48 修复通知图标丢失及文字重复问题