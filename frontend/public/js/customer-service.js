/* ===== 智能客服组件（由 common.js 加载，全站生效） =====
 * 后端接口（见 DeepSeekCustomerServiceController）：
 *   POST /api/deepseek/customer/service/response/question?question=  -> Flux<String> SSE 流式
 *   POST /api/deepseek/customer/service/history/write?userId=&sessionId=&role=&contents=
 *   GET  /api/deepseek/customer/service/history/select?userId=&sessionId=
 * 游客可用：没有登录时 userId 用前端生成的临时 guestId。
 */
(function () {
    'use strict';
    if (window.__ytCustomerServiceReady) return;
    window.__ytCustomerServiceReady = true;

    const BASE = '/api/deepseek/customer/service';
    const BAN_URL = '/api/deepseek/analyze/banned/words';
    const HISTORY_KEY = 'yt_cs_history';       // 本地兜底历史（后端不可用时）
    const SESSION_KEY = 'yt_cs_session';       // 同一轮对话共用的 sessionId
    const GUEST_KEY = 'yt_cs_guest';           // 游客临时 userId

    const KEY = 'qwertyuiopasdfghjklzxcvbnmQWERTYUIOPASDFGHJKLZXCVBNM1234567890';
    function randId(len = 13) {
        let s = '';
        for (let i = 0; i < len; i++) s += KEY[Math.floor(Math.random() * KEY.length)];
        return s;
    }
    function getUserId() {
        // 登录用户用真实 userId，游客用 sessionStorage 里的临时 ID（刷新不丢）
        const u = (typeof YT !== 'undefined' && YT.user && YT.user()) || null;
        if (u && u.userId) return u.userId;
        let g = sessionStorage.getItem(GUEST_KEY);
        if (!g) { g = 'guest_' + randId(8); sessionStorage.setItem(GUEST_KEY, g); }
        return g;
    }
    function getSessionId() {
        let s = sessionStorage.getItem(SESSION_KEY);
        if (!s) { s = randId(); sessionStorage.setItem(SESSION_KEY, s); }
        return s;
    }
    function esc(s) {
        return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    // 把 AI 回答里的 [文字](路径) 转成可点击入口；路径必须是站内白名单，防 XSS / 外链
    const SAFE_PATH = /^\/(index|watch|shorts|dynamic|message|profile|history|upload|reports|accounts|login|register)\.html(?:[#?][^\s]*)?$/;
    function linkify(text) {
        const escaped = esc(text);
        return escaped.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, label, path) => {
            const raw = path.replace(/&amp;/g, '&');
            if (!SAFE_PATH.test(raw)) return m;   // 非白名单原样保留为文字
            return '<a class="cs-entry" href="' + esc(raw) + '">' + label + '</a>';
        });
    }

    function buildUI() {
        if (document.getElementById('cs-fab')) return;
        const fab = document.createElement('button');
        fab.id = 'cs-fab';
        fab.className = 'cs-fab';
        fab.title = '智能客服（问网站怎么用）';
        fab.setAttribute('aria-label', '智能客服');
        fab.innerHTML = '<img class="cs-fab-img" src="images/cs-avatar.png" alt="客服"><span class="cs-badge"></span>';
        document.body.appendChild(fab);

        const panel = document.createElement('div');
        panel.id = 'cs-panel';
        panel.className = 'cs-panel hidden';
        panel.innerHTML = `
            <div class="cs-head">
                <div class="cs-title"><img class="cs-head-logo" src="images/cs-avatar.png" alt="">网站智能客服</div>
                <button class="cs-close" id="cs-close" title="关闭">✕</button>
            </div>
            <div class="cs-body" id="cs-body">
                <div class="cs-msg ai"><div class="cs-role">客服</div><div class="cs-content">你好！不知道怎么使用本站？直接问我，比如"在哪里搜索视频"，我可以告诉你位置，也可以给你一个按钮直接跳转。</div></div>
            </div>
            <div class="cs-chips" id="cs-chips"></div>
            <div class="cs-foot">
                <input class="cs-input" id="cs-input" placeholder="问：在哪里搜索视频？" autocomplete="off" />
                <button class="cs-send" id="cs-send">发送</button>
            </div>`;
        document.body.appendChild(panel);

        const chips = ['在哪里搜索视频？', '怎么上传视频？', '如何私信别人？', '怎么切换深色模式？'];
        document.getElementById('cs-chips').innerHTML = chips.map(c =>
            '<button class="cs-chip" data-q="' + esc(c) + '">' + esc(c) + '</button>').join('');

        return { fab, panel };
    }

    function init() {
        const ui = buildUI();
        if (!ui) return;
        const { fab, panel } = ui;
        const body = document.getElementById('cs-body');
        const input = document.getElementById('cs-input');
        const sendBtn = document.getElementById('cs-send');
        const closeBtn = document.getElementById('cs-close');

        let loaded = false;
        let sending = false;
        const drag = (typeof YT !== 'undefined' && YT.makeDraggable)
            ? YT.makeDraggable(fab, { storageKey: 'yt_cs_fab_pos', panel }) : null;

        function addMsg(role, contentHtml, isHtml) {
            const div = document.createElement('div');
            div.className = 'cs-msg ' + (role === 'user' ? 'user' : 'ai');
            const r = document.createElement('div');
            r.className = 'cs-role';
            r.textContent = role === 'user' ? '我' : '客服';
            const c = document.createElement('div');
            c.className = 'cs-content';
            if (isHtml) c.innerHTML = contentHtml; else c.textContent = contentHtml;
            div.appendChild(r);
            div.appendChild(c);
            body.appendChild(div);
            body.scrollTop = body.scrollHeight;
            return c;
        }

        // 读取本地兜底历史（后端历史可选，读不到就用本地）
        function loadLocalHistory() {
            try {
                const saved = JSON.parse(sessionStorage.getItem(HISTORY_KEY) || '[]');
                if (!saved.length) return;
                body.innerHTML = '';
                saved.forEach(m => addMsg(m.role, m.content, true));
            } catch (e) { console.warn('客服历史读取失败', e); }
        }
        // 从后端读历史；失败则回退本地
        async function loadHistory() {
            if (loaded) return;
            loaded = true;
            try {
                const res = await fetch(`${BASE}/history/select?userId=${encodeURIComponent(getUserId())}&sessionId=${encodeURIComponent(getSessionId())}`);
                if (!res.ok) throw new Error('no history api');
                const list = await res.json();
                if (Array.isArray(list) && list.length) {
                    body.innerHTML = '';
                    list.forEach(m => {
                        const role = String(m.role || '').toLowerCase().includes('user') ? 'user' : 'ai';
                        addMsg(role, linkify(String(m.contents || '')), true);
                    });
                    return;
                }
            } catch (e) { /* 后端历史不可用，用本地 */ }
            loadLocalHistory();
        }

        function saveLocal(role, content) {
            try {
                const saved = JSON.parse(sessionStorage.getItem(HISTORY_KEY) || '[]');
                saved.push({ role, content });
                if (saved.length > 100) saved.shift();
                sessionStorage.setItem(HISTORY_KEY, JSON.stringify(saved));
            } catch (e) { /* 忽略 */ }
        }
        async function saveRemote(role, content) {
            try {
                await fetch(`${BASE}/history/write?userId=${encodeURIComponent(getUserId())}` +
                    `&sessionId=${encodeURIComponent(getSessionId())}&role=${encodeURIComponent(role)}` +
                    `&contents=${encodeURIComponent(content)}`, { method: 'POST' });
            } catch (e) { /* 历史写入失败不影响对话 */ }
        }

        fab.addEventListener('click', () => {
            panel.classList.toggle('hidden');
            if (!panel.classList.contains('hidden')) {
                if (drag) drag.syncPanel();
                loadHistory(); input.focus();
            }
        });
        closeBtn.addEventListener('click', () => panel.classList.add('hidden'));

        document.getElementById('cs-chips').addEventListener('click', e => {
            const chip = e.target.closest('.cs-chip');
            if (!chip) return;
            input.value = chip.getAttribute('data-q') || '';
            send();
        });
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
        });
        sendBtn.addEventListener('click', send);

        async function send() {
            const question = input.value.trim();
            if (!question || sending) return;
            sending = true;
            input.value = '';
            sendBtn.disabled = true;

            addMsg('user', question, false);
            saveLocal('user', question);
            saveRemote('user', question);

            const aiDiv = addMsg('ai', '思考中…', false);

            // 敏感词拦截（复用主页 DeepSeek 的敏感词接口）
            try {
                const banRes = await fetch(`${BAN_URL}?question=${encodeURIComponent(question)}`, { method: 'POST' });
                if (banRes.ok && await banRes.json() === true) {
                    aiDiv.textContent = '我无法回答此内容！';
                    saveLocal('assistant', '我无法回答此内容！');
                    saveRemote('assistant', '我无法回答此内容！');
                    return;
                }
            } catch (e) { console.warn('敏感词检查失败，按正常流程提问', e); }

            let full = '';
            try {
                const res = await fetch(`${BASE}/response/question?question=${encodeURIComponent(question)}`, { method: 'POST' });
                if (!res.ok) throw new Error('网络请求失败(' + res.status + ')');
                const reader = res.body.getReader();
                const decoder = new TextDecoder('utf-8');
                let first = true;
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    const chunk = decoder.decode(value, { stream: true });
                    if (first) { aiDiv.textContent = ''; first = false; }
                    full += chunk;
                    aiDiv.textContent = full;
                    body.scrollTop = body.scrollHeight;
                }
                if (!full) aiDiv.textContent = '（客服暂时没有返回内容）';
                else aiDiv.innerHTML = linkify(full);   // 结束后把 [文字](路径) 变成可点击按钮
                saveLocal('assistant', full);
                saveRemote('assistant', full);
            } catch (err) {
                aiDiv.textContent = '哎呀，出错了：' + err.message;
            } finally {
                sending = false;
                sendBtn.disabled = false;
                input.focus();
            }
        }
    }

    // 本脚本由 common.js 动态注入，注入时 DOMContentLoaded 可能已触发过，
    // 因此用 readyState 判断：已就绪就直接初始化，否则等事件。
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
