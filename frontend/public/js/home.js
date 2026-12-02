/* 首页：视频流 + 搜索（游客模式：未登录也能浏览与搜索） */
(async function () {
    const u = YT.user();
    const welcome = document.getElementById('welcome');
    const feed = document.getElementById('feed');

    let welcomeClosed = false;
    try { welcomeClosed = sessionStorage.getItem('yt_welcome_closed') === '1'; } catch (e) { }
    if (u || welcomeClosed) {
        welcome.style.display = 'none';
    } else {
        welcome.style.display = 'block';
        document.getElementById('welcome-login').onclick = () => {
            try { sessionStorage.setItem('yt_from', YT.currentPath()); } catch (e) { }
        };
        document.getElementById('welcome-close').onclick = () => {
            welcome.style.display = 'none';
            try { sessionStorage.setItem('yt_welcome_closed', '1'); } catch (e) { }
        };
    }
    feed.style.display = 'block';

    const grid = document.getElementById('grid');
    const empty = document.getElementById('empty');
    const chips = document.getElementById('chips');
    const userResults = document.getElementById('user-results');
    const q = new URLSearchParams(location.search).get('q');

    // 用户搜索结果卡片：头像 + 昵称 + 用户名，点击进 TA 的频道
    function userCard(usr) {
        const uid = YT.pick(usr, 'userId', 'user_id');
        const nick = YT.pick(usr, 'nickname') || uid;
        const uname = YT.pick(usr, 'username') || '';
        const av = YT.pick(usr, 'avatar');
        return `<a class="user-card" href="profile.html?userId=${encodeURIComponent(uid)}&name=${encodeURIComponent(nick)}">
            ${YT.avatarHtml(nick, av)}
            <span class="user-card-info">
                <span class="user-card-nick">${YT.esc(nick)}</span>
                <span class="user-card-name">@${YT.esc(uname || uid)}</span>
            </span>
        </a>`;
    }
    async function loadUsers(kw) {
        if (!userResults) return;
        if (!kw) { userResults.style.display = 'none'; userResults.innerHTML = ''; return; }
        try {
            const res = await YT.api.get('/api/user/search', { keyword: kw });
            const list = Array.isArray(res.data) ? res.data : [];
            if (!list.length) { userResults.style.display = 'none'; userResults.innerHTML = ''; return; }
            const head = `<div class="user-results-title">用户</div><div class="user-results-list">${list.map(userCard).join('')}</div>`;
            userResults.innerHTML = head;
            userResults.style.display = 'block';
        } catch (e) {
            userResults.style.display = 'none';
            userResults.innerHTML = '';
        }
    }

    function renderChips(cats) {
        chips.innerHTML = '';
        const lbl = document.createElement('span');
        lbl.className = 'chip-lbl';
        lbl.textContent = '热门标签';
        chips.appendChild(lbl);

        //硬编码添加一个“热榜”按钮
        const hotBtn = document.createElement('button');
        hotBtn.className = 'chip';
        hotBtn.textContent = '🔥 全站热榜';
        hotBtn.onclick = () => {
            chips.querySelectorAll('.chip').forEach(x => x.classList.remove('active'));
            hotBtn.classList.add('active');
            loadHotVideos(); // 调用新的加载函数
        };
        chips.appendChild(hotBtn);

        // 原来的分类按钮
        ['全部视频', ...cats].forEach((c, i) => {
            const b = document.createElement('button');
            b.className = 'chip' + (i === 0 && !q ? ' active' : ''); // 如果没搜索词，默认选中“全部视频”
            b.textContent = c;
            b.onclick = () => {
                chips.querySelectorAll('.chip').forEach(x => x.classList.remove('active'));
                b.classList.add('active');
                load(c === '全部视频' ? null : c);
            };
            chips.appendChild(b);
        });
    }

    function card(v) {
        const id = YT.pick(v, 'id');
        const title = YT.pick(v, 'title');
        // 热榜接口返回的是 up_name/up_avatar，普通列表是 uploader/uploader_avatar，这里都兼容
        const up = YT.pick(v, 'uploader', 'up_name', 'user_id') || '未知UP主';
        const upAv = YT.pick(v, 'uploader_avatar', 'uploaderAvatar', 'up_avatar', 'upAvatar');
        const views = YT.pick(v, 'view_count');
        const time = YT.pick(v, 'create_time');
        return `
        <div class="card" onclick="location.href='watch.html?id=${encodeURIComponent(id)}'">
            ${YT.thumb(v)}
            <div class="meta">
                ${YT.avatarHtml(up, upAv)}
                <div class="txt">
                    <div class="title">${YT.esc(title)}</div>
                    <div class="sub">${YT.esc(up)}</div>
                    <div class="sub">${YT.fmtNum(views)} 次观看 · ${YT.timeAgo(time)}</div>
                </div>
            </div>
        </div>`;
    }

    async function loadHotVideos() {
        empty.style.display = 'none';
        grid.innerHTML = '<div class="empty">加载热榜中…</div>';
        try {
            // 🟢 调用你刚刚写好的后端接口
            const res = await YT.api.get('/api/video/select/hot/video');
            const list = Array.isArray(res.data) ? res.data : [];

            if (!list.length) {
                grid.innerHTML = '';
                empty.textContent = '目前还没有上榜的视频哦';
                empty.style.display = 'block';
                return;
            }
            // 复用现有的 card(v) 渲染函数
            grid.innerHTML = list.map(card).join('');
        } catch (e) {
            grid.innerHTML = '';
            empty.textContent = '热榜加载失败：' + e.message;
            empty.style.display = 'block';
        }
    }


    async function load(kw) {
        empty.style.display = 'none';
        grid.innerHTML = '<div class="empty">加载中…</div>';
        const usersP = loadUsers(kw || null);   // 并行加载用户结果，与视频搜索互不影响
        try {
            let res;
            if (kw) {
                res = await YT.api.get('/api/video/select/like', { keyword: kw });
            } else {
                res = await YT.api.get('/api/video/select/videos/upinfor', {
                    viewerId: u ? u.userId : ''
                });
            }
            const list = Array.isArray(res.data) ? res.data : [];
            await usersP;   // 等用户结果就绪后再决定是否显示"没有找到"
            if (!list.length) {
                grid.innerHTML = '';
                if (kw) {
                    // 若上方已有用户结果，这里不重复强调"没有找到"
                    const hasUsers = userResults && userResults.style.display !== 'none' && userResults.innerHTML.trim();
                    empty.textContent = hasUsers
                        ? `没有找到与「${kw}」相关的视频，试试点击上方用户`
                        : `没有找到与「${kw}」相关的视频`;
                } else {
                    empty.innerHTML = '<div class="start-card">'
                        + '<div class="sc-t">试试搜索，开始使用</div>'
                        + '<div class="sc-s">' + (u ? '观看视频，帮助我们为你推荐喜欢的内容。' : '登录后可点赞、评论和订阅。') + '</div></div>';
                }
                empty.style.display = 'block';
                return;
            }
            grid.innerHTML = list.map(card).join('');
        } catch (e) {
            grid.innerHTML = '';
            empty.textContent = '加载失败：' + e.message;
            empty.style.display = 'block';
        }
    }

    const cats = ['音乐', '游戏', '科技', '美食', '旅行','猎奇','恐怖','电影','军事','全球'];
    renderChips(cats);
    load(q || null);
})();


// =========================================================
// ====== AI 聊天窗逻辑（含本地缓存防丢失） ======
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.getElementById('ai-toggle-btn');
    const closeBtn = document.getElementById('ai-close-btn');
    const panel = document.getElementById('ai-chat-panel');
    const container = document.getElementById('ai-chat-container');
    const input = document.getElementById('ai-question');
    const sendBtn = document.getElementById('ai-send-btn');

    if (!toggleBtn) return;

    const STORAGE_KEY = 'yt_ai_chat_history';

    // 🟢 1. 从 sessionStorage 加载历史记录
    function loadHistory() {
        try {
            const saved = sessionStorage.getItem(STORAGE_KEY);
            if (saved) {
                const history = JSON.parse(saved);
                // 清空默认的欢迎语
                container.innerHTML = '';
                history.forEach(msg => {
                    renderDOM(msg.role, msg.content);
                });
            }
        } catch (e) { console.warn('读取聊天记录失败', e); }
    }

    // 🔴 2. 将 DOM 里的消息保存到 sessionStorage
    function saveHistory() {
        try {
            const msgs = [];
            container.querySelectorAll('.ai-message').forEach(node => {
                const role = node.querySelector('.role').innerText;
                const content = node.querySelector('.content').innerText;
                // 忽略“思考中...”这种临时状态
                if (content !== '思考中...') {
                    msgs.push({ role, content });
                }
            });
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(msgs));
        } catch (e) { console.warn('保存聊天记录失败', e); }
    }

    // 渲染单条消息 DOM
    function renderDOM(role, text) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `ai-message ${role === '你' ? 'user-msg' : 'ai-msg'}`;

        const roleDiv = document.createElement('div');
        roleDiv.className = 'role';
        roleDiv.innerText = role;

        const contentDiv = document.createElement('div');
        contentDiv.className = 'content';
        contentDiv.innerText = text;

        msgDiv.appendChild(roleDiv);
        msgDiv.appendChild(contentDiv);
        container.appendChild(msgDiv);

        container.scrollTop = container.scrollHeight;
        return contentDiv;
    }

    // 初始化时加载历史
    loadHistory();

    // 开关面板
    toggleBtn.addEventListener('click', () => {
        panel.classList.toggle('hidden');
        if (!panel.classList.contains('hidden')) input.focus();
    });
    closeBtn.addEventListener('click', () => panel.classList.add('hidden'));

    // 输入框自动撑高
    input.addEventListener('input', function() {
        this.style.height = '40px';
        this.style.height = (this.scrollHeight) + 'px';
    });

    // 发送消息
    input.addEventListener('keypress', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    sendBtn.addEventListener('click', sendMessage);

    async function sendMessage() {
        const question = input.value.trim();
        if (!question) return;

        // 渲染用户的提问
        renderDOM('你', question);
        input.value = '';
        input.style.height = '40px';
        sendBtn.disabled = true;

        // 渲染 AI 的占位符
        const aiContentDiv = renderDOM('AI', '思考中...');

        // 主页 DeepSeek 专用敏感词拦截：命中就直接回复固定文案，不请求大模型。
        // 群聊与视频评论区的 DeepSeek 走各自接口，不受这里影响。
        try {
            const banRes = await fetch(`/api/deepseek/analyze/banned/words?question=${encodeURIComponent(question)}`, { method: 'POST' });
            if (banRes.ok && await banRes.json() === true) {
                aiContentDiv.innerText = '我无法回答此内容！';
                container.scrollTop = container.scrollHeight;
                sendBtn.disabled = false;
                input.focus();
                saveHistory();
                return;
            }
        } catch (e) {
            // 检查接口不可用时降级为正常提问，避免整个智能体瘫痪
            console.warn('敏感词检查失败，按正常流程提问', e);
        }

        try {
            let apiUrl = '';

            if (question.includes('表情') || question.includes('表情包')) {
                apiUrl = `/api/deepseek/analyze/private/message/emoji?question=${encodeURIComponent(question)}`;
            } else if (question.includes('动态') || question.includes('说说') || question.includes('朋友圈')) {
                apiUrl = `/api/deepseek/analyze/dynamic/comments?question=${encodeURIComponent(question)}`;
            } else if (question.includes('用户') || question.includes('账号') || question.includes('注册') ||
                question.includes('电话') || question.includes('站长') || question.includes('密码')) {
                apiUrl = `/api/deepseek/analyze/user?question=${encodeURIComponent(question)}`;
            } else if (question.includes('点赞') || question.includes('赞') || question.includes('评论')) {
                apiUrl = `/api/deepseek/analyze/likes?question=${encodeURIComponent(question)}`;
            } else {
                apiUrl = `/api/deepseek/stream?question=${encodeURIComponent(question)}`;
            }

            const response = await fetch(apiUrl);
            if (!response.ok) throw new Error('网络请求失败');

            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let isFirstChunk = true;

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                if (isFirstChunk) {
                    aiContentDiv.innerText = '';
                    isFirstChunk = false;
                }
                aiContentDiv.innerText += chunk;
                container.scrollTop = container.scrollHeight;
            }
        } catch (error) {
            aiContentDiv.innerText = '哎呀，出错了：' + error.message;
        } finally {
            sendBtn.disabled = false;
            input.focus();
            //流式输出结束后，保存完整的聊天记录
            saveHistory();
        }
    }
});