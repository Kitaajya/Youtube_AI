/* 首页：视频流 + 搜索（游客模式：未登录也能浏览与搜索） */
(async function () {
    const u = YT.user();
    const welcome = document.getElementById('welcome');
    const feed = document.getElementById('feed');
    const setEntityMode = on => feed.classList.toggle('entity-mode', !!on);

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
    const channelPanel = document.getElementById('channel-panel');
    const entityPanel = document.getElementById('entity-panel');
    const shortsShelf = document.getElementById('shorts-shelf');
    const knowledgePanel = document.getElementById('knowledge-panel');
    const q = new URLSearchParams(location.search).get('q');

    // 只有右栏有内容时才占 320px，否则首页右侧会空一大块
    const setSide = on => {
        feed.classList.toggle('with-side', !!on);
        knowledgePanel.style.display = on ? 'block' : 'none';
    };
    const SHORTS_IC = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.2 2.2 4.6 13.4h4.3L7.6 21.8l8.6-11.6h-4.5l1.4-8z"/></svg>';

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
        if (!kw) {
            userResults.style.display = 'none'; userResults.innerHTML = '';
            channelPanel.style.display = 'none'; channelPanel.innerHTML = '';
            return;
        }
        try {
            const res = await YT.api.get('/api/user/search', { keyword: kw });
            const list = Array.isArray(res.data) ? res.data : [];
            if (!list.length) {
                userResults.style.display = 'none'; userResults.innerHTML = '';
                channelPanel.style.display = 'none'; channelPanel.innerHTML = '';
                return;
            }
            // 第一个用户做成 YouTube 频道头部
            const first = list[0];
            const uid = YT.pick(first, 'userId', 'user_id');
            const nick = YT.pick(first, 'nickname') || uid;
            const uname = YT.pick(first, 'username') || uid;
            const av = YT.pick(first, 'avatar');
            const subs = YT.pick(first, 'subscriber_count', 'subscriberCount', 'fans');
            const desc = YT.pick(first, 'signature', 'bio', 'description') || '这个频道还没有简介。';
            channelPanel.innerHTML = `
                ${YT.avatarHtml(nick, av, 'lg')}
                <div class="channel-info">
                    <div class="channel-name">${YT.esc(nick)}</div>
                    <div class="channel-handle">@${YT.esc(uname)}${subs ? ' · ' + YT.fmtNum(subs) + ' 位订阅者' : ''}</div>
                    <div class="channel-desc">${YT.esc(desc)}</div>
                </div>
                <button class="btn light" id="ch-sub" type="button">订阅</button>`;
            channelPanel.style.display = 'flex';
            const subBtn = document.getElementById('ch-sub');
            if (subBtn) subBtn.onclick = () => YT.toast('订阅功能开发中');

            // 其余用户仍然用小卡片列出
            const rest = list.slice(1);
            userResults.innerHTML = rest.length
                ? `<div class="user-results-title">其他用户</div><div class="user-results-list">${rest.map(userCard).join('')}</div>`
                : '';
            userResults.style.display = rest.length ? 'block' : 'none';
        } catch (e) {
            userResults.style.display = 'none'; userResults.innerHTML = '';
            channelPanel.style.display = 'none'; channelPanel.innerHTML = '';
        }
    }

    function hidePanels() {
        setEntityMode(false);
        channelPanel.style.display = 'none'; channelPanel.innerHTML = '';
        entityPanel.style.display = 'none'; entityPanel.innerHTML = '';
        shortsShelf.style.display = 'none'; shortsShelf.innerHTML = '';
        setSide(false); knowledgePanel.innerHTML = '';
        userResults.style.display = 'none'; userResults.innerHTML = '';
    }

    // 贴近 YouTube 的筛选条：全部 / Shorts / 未观看 / 视频 / 最近上传 / 直播 / 热榜 / 筛选
    function renderChips() {
        chips.innerHTML = '';
        const labels = ['全部', 'Shorts', '未观看', '视频', '最近上传', '直播', '🔥 热榜'];
        labels.forEach((label, i) => {
            const b = document.createElement('button');
            b.className = 'chip' + (i === 0 && !q ? ' active' : '');
            b.textContent = label;
            b.onclick = () => {
                chips.querySelectorAll('.chip').forEach(x => x.classList.remove('active'));
                b.classList.add('active');
                if (label === '🔥 热榜') { hidePanels(); loadHotVideos(); return; }
                if (label === 'Shorts') { hidePanels(); loadShortsToGrid(); return; }
                if (label === '未观看') {
                    if (!u) { YT.toast('登录后才能按观看记录筛选'); return; }
                    hidePanels(); loadUnwatched(); return;
                }
                if (label === '直播') { YT.toast('暂无直播内容'); return; }
                load(q || null);
            };
            chips.appendChild(b);
        });
        const f = document.createElement('button');
        f.className = 'chip filter-btn';
        f.type = 'button';
        f.textContent = '⚙ 筛选';
        f.onclick = () => YT.toast('筛选面板开发中');
        chips.appendChild(f);
    }

    // 点「未观看」：后端按 watch_history 把看过的剔掉，前端只负责渲染
    async function loadUnwatched() {
        empty.style.display = 'none';
        grid.style.display = 'grid';
        grid.innerHTML = '<div class="empty">筛选中…</div>';
        try {
            const res = await YT.api.get('/api/video/select/unwatched', { userId: u.userId });
            const list = Array.isArray(res.data) ? res.data : [];
            if (!list.length) {
                grid.innerHTML = '';
                empty.textContent = '全站视频你都看过了，等 UP 主更新吧';
                empty.style.display = 'block';
                return;
            }
            grid.innerHTML = list.map(card).join('');
        } catch (e) {
            grid.innerHTML = '';
            empty.textContent = '筛选失败：' + e.message;
            empty.style.display = 'block';
        }
    }

    // 点 Shorts 筛选时，主网格直接展示短视频
    async function loadShortsToGrid() {
        empty.style.display = 'none';
        grid.style.display = 'grid';
        grid.innerHTML = '<div class="empty">加载短视频中…</div>';
        try {
            const res = await YT.api.get('/api/video/select/short', { size: 30, offset: 0, viewerId: u ? u.userId : '' });
            const list = Array.isArray(res.data) ? res.data : [];
            if (!list.length) {
                grid.innerHTML = '';
                empty.textContent = '暂无短视频';
                empty.style.display = 'block';
                return;
            }
            grid.innerHTML = list.map(card).join('');
        } catch (e) {
            grid.innerHTML = '';
            empty.textContent = '短视频加载失败：' + e.message;
            empty.style.display = 'block';
        }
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
                <div class="txt">
                    <div class="title">${YT.esc(title)}</div>
                    <div class="ch-line">${YT.avatarHtml(up, upAv, 'xs')}<span class="ch-name">${YT.esc(up)}</span></div>
                    <div class="sub">${YT.fmtNum(views)} 次观看 · ${YT.timeAgo(time)}</div>
                </div>
            </div>
        </div>`;
    }

    async function loadHotVideos() {
        empty.style.display = 'none';
        grid.style.display = 'grid';
        grid.innerHTML = '<div class="empty">加载热榜中…</div>';
        try {
            // 🟢 调用你刚刚写好的后端接口
            const res = await YT.api.get('/api/video/select/hot/video', { viewerId: u ? u.userId : '' });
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


    // 词条面板里的紧凑视频卡片
    function entityCard(v) {
        const id = encodeURIComponent(YT.pick(v, 'id'));
        const title = YT.esc(YT.pick(v, 'title') || '未命名视频');
        const up = YT.esc(YT.pick(v, 'uploader', 'up_name') || '');
        const views = YT.fmtNum(YT.pick(v, 'view_count', 'viewCount'));
        const time = YT.timeAgo(YT.pick(v, 'create_time'));
        const sec = Number(YT.pick(v, 'duration_sec', 'durationSec') || 0);
        const dur = sec > 0 ? Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0') : '';
        return `<div class="ep-card" onclick="location.href='watch.html?id=${id}'">
            <div class="ep-thumb">${YT.thumb(v)}${dur ? '<span class="ep-dur">' + dur + '</span>' : ''}</div>
            <div class="ep-t">${title}</div>
            <div class="ep-m">${up} · ${views}次观看 · ${time}</div>
        </div>`;
    }

    // 搜索词条大面板：模仿 YouTube 搜索页的「实体知识面板 + 横向视频货架」
    function renderEntityPanel(kw, list) {
        if (!kw || !list.length) {
            setEntityMode(false);
            entityPanel.style.display = 'none'; entityPanel.innerHTML = '';
            return;
        }
        const firstTitle = YT.esc(YT.pick(list[0], 'title') || kw);
        const rows = [list.slice(0, 8), list.slice(8, 16)];
        if (!rows[1].length) rows[1] = list.slice(0, 8);
        const tabs = ['首页', '直播', '最近', '精彩片段', '官方', '关于'];
        entityPanel.innerHTML = `
            <div class="ep-hero">
                <div class="ep-cover">${YT.thumb(list[0])}</div>
                <div class="ep-info">
                    <div class="ep-title">${YT.esc(kw)}</div>
                    <div class="ep-auto">根据搜索结果自动生成</div>
                    <div class="ep-desc">发现与「${YT.esc(kw)}」相关的视频和创作者，包含《${firstTitle}》等 ${YT.fmtNum(list.length)} 个视频。</div>
                    <div class="ep-meta">视频 · ${YT.fmtNum(list.length)} 个结果 · 点击卡片即可观看</div>
                    <button class="btn light ep-sub" type="button">订阅</button>
                </div>
            </div>
            <div class="ep-tabs">${tabs.map((t, i) =>
                `<button class="ep-tab${i === 0 ? ' active' : ''}" type="button" data-tab="${t}">${t}</button>`).join('')}</div>
            <div class="ep-section">
                <div class="ep-section-title">来自「${YT.esc(kw)}」</div>
                <div class="ep-row">${rows[0].map(entityCard).join('')}</div>
            </div>
            <div class="ep-section">
                <div class="ep-section-title">来自创作者</div>
                <div class="ep-row">${rows[1].map(entityCard).join('')}</div>
            </div>`;
        entityPanel.style.display = 'block';
        setEntityMode(true);
        const sub = entityPanel.querySelector('.ep-sub');
        if (sub) sub.onclick = () => YT.toast('订阅功能开发中');
        entityPanel.querySelectorAll('.ep-tab').forEach(tab => {
            tab.onclick = () => {
                entityPanel.querySelectorAll('.ep-tab').forEach(x => x.classList.remove('active'));
                tab.classList.add('active');
                if (tab.dataset.tab !== '首页' && tab.dataset.tab !== '最近') {
                    YT.toast('「' + tab.dataset.tab + '」暂无内容');
                }
            };
        });
    }

    // Shorts 横排货架：搜索时优先展示标题命中的短视频，没命中就用最新短视频
    async function loadShortsShelf(kw) {
        try {
            const res = await YT.api.get('/api/video/select/short', { size: 30, offset: 0, viewerId: u ? u.userId : '' });
            const all = Array.isArray(res.data) ? res.data : [];
            const matched = kw ? all.filter(v => String(YT.pick(v, 'title', '')).includes(kw)) : all;
            const list = (matched.length ? matched : all).slice(0, 8);
            if (!list.length) { shortsShelf.style.display = 'none'; shortsShelf.innerHTML = ''; return; }
            shortsShelf.innerHTML = `
                <div class="shelf-head">${SHORTS_IC}<span>Shorts</span></div>
                <div class="shorts-row">${list.map(v => {
                    const id = encodeURIComponent(YT.pick(v, 'id'));
                    const title = YT.esc(YT.pick(v, 'title') || '未命名短视频');
                    const views = YT.fmtNum(YT.pick(v, 'view_count', 'viewCount'));
                    return `<div class="short-card" onclick="location.href='shorts.html'">
                        ${YT.thumb(v)}
                        <div class="title">${title}</div>
                        <div class="sub">${views} 次观看</div>
                    </div>`;
                }).join('')}</div>`;
            shortsShelf.style.display = 'block';
        } catch (e) {
            shortsShelf.style.display = 'none'; shortsShelf.innerHTML = '';
        }
    }

    // 右侧知识面板：搜索词 + 相关视频，贴近 YouTube 搜索页右栏
    function videoDuration(v) {
        const sec = Number(YT.pick(v, 'duration_sec', 'durationSec') || 0);
        return sec > 0 ? Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0') : '';
    }
    function renderKnowledgePanel(kw, list) {
        if (!kw || !list.length) {
            setSide(false); knowledgePanel.innerHTML = '';
            return;
        }
        const hero = list[0];
        const heroTitle = YT.esc(YT.pick(hero, 'title') || '未命名视频');
        const heroUp = YT.esc(YT.pick(hero, 'uploader', 'up_name') || '');
        const heroViews = YT.fmtNum(YT.pick(hero, 'view_count', 'viewCount'));
        const heroTime = YT.timeAgo(YT.pick(hero, 'create_time'));
        const rest = list.slice(1, 5);
        knowledgePanel.innerHTML = `
            <div class="kp-filters-row">
                <button class="kp-filters" type="button">Filters <span aria-hidden="true">⚙</span></button>
            </div>
            <div class="knowledge-card">
                <div class="kd-title">${YT.esc(kw)}</div>
                <div class="kd-sub">视频 · ${YT.fmtNum(list.length)} 个结果</div>
                <div class="kd-hero">
                    ${YT.thumb(hero)}
                    <div class="kd-hero-overlay">
                        <div class="kd-hero-t">${heroTitle}</div>
                        <div class="kd-hero-m">${heroUp} · ${heroViews} · ${heroTime}</div>
                    </div>
                </div>
                <div class="kd-list">${rest.map(v => {
                    const title = YT.esc(YT.pick(v, 'title') || '未命名视频');
                    const up = YT.esc(YT.pick(v, 'uploader', 'up_name') || '');
                    const views = YT.fmtNum(YT.pick(v, 'view_count', 'viewCount'));
                    const time = YT.timeAgo(YT.pick(v, 'create_time'));
                    const dur = videoDuration(v);
                    return `<div class="kd-item" onclick="location.href='watch.html?id=${encodeURIComponent(YT.pick(v, 'id'))}'">
                        <div class="kd-thumb">${YT.thumb(v)}${dur ? '<span class="kd-dur">' + dur + '</span>' : ''}</div>
                        <div class="kd-txt"><div class="kd-t">${title}</div><div class="kd-m">${up} · ${views} · ${time}</div></div>
                    </div>`;
                }).join('')}</div>
            </div>`;
        setSide(true);
        const filters = knowledgePanel.querySelector('.kp-filters');
        if (filters) filters.onclick = () => YT.toast('筛选面板开发中');
    }

    // 首页右栏随机视频：从当前视频流里随机抽，点“换一批”重新抽
    let randomVideos = [];
    function shuffled(list) {
        const a = list.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }
    function drawRandomPanel() {
        if (!randomVideos.length) { setSide(false); return; }
        const pool = shuffled(randomVideos);
        const hero = pool[0];
        const rest = pool.slice(1, 5);
        const heroId = encodeURIComponent(YT.pick(hero, 'id'));
        const heroTitle = YT.esc(YT.pick(hero, 'title') || '未命名视频');
        const heroUp = YT.esc(YT.pick(hero, 'uploader', 'up_name') || '未知UP主');
        const heroViews = YT.fmtNum(YT.pick(hero, 'view_count', 'viewCount'));
        const heroTime = YT.timeAgo(YT.pick(hero, 'create_time'));
        knowledgePanel.innerHTML = `
            <div class="rp-head">
                <span class="rp-title">随机视频</span>
                <button class="rp-refresh" type="button" title="重新随机">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>
                    </svg>
                    换一批
                </button>
            </div>
            <div class="rp-card" onclick="location.href='watch.html?id=${heroId}'">
                ${YT.thumb(hero)}
                <div class="rp-info">
                    <div class="rp-t">${heroTitle}</div>
                    <div class="rp-m">${heroUp} · ${heroViews}次观看 · ${heroTime}</div>
                </div>
            </div>
            ${rest.length ? `<div class="rp-more">再看看这些
                <div class="kd-list">${rest.map(v => {
                    const id = encodeURIComponent(YT.pick(v, 'id'));
                    const title = YT.esc(YT.pick(v, 'title') || '未命名视频');
                    const up = YT.esc(YT.pick(v, 'uploader', 'up_name') || '');
                    const views = YT.fmtNum(YT.pick(v, 'view_count', 'viewCount'));
                    const time = YT.timeAgo(YT.pick(v, 'create_time'));
                    const dur = videoDuration(v);
                    return `<div class="kd-item" onclick="location.href='watch.html?id=${id}'">
                        <div class="kd-thumb">${YT.thumb(v)}${dur ? '<span class="kd-dur">' + dur + '</span>' : ''}</div>
                        <div class="kd-txt"><div class="kd-t">${title}</div><div class="kd-m">${up} · ${views} · ${time}</div></div>
                    </div>`;
                }).join('')}</div>
            </div>` : ''}`;
        setSide(true);
        const refresh = knowledgePanel.querySelector('.rp-refresh');
        if (refresh) refresh.onclick = drawRandomPanel;
    }
    function renderRandomPanel(list) {
        randomVideos = Array.isArray(list) ? list.slice() : [];
        if (!randomVideos.length) {
            setSide(false); knowledgePanel.innerHTML = '';
            return;
        }
        drawRandomPanel();
    }

    async function load(kw) {
        empty.style.display = 'none';
        grid.style.display = 'grid';
        grid.innerHTML = '<div class="empty">加载中…</div>';
        const usersP = loadUsers(kw || null);   // 并行加载用户结果，与视频搜索互不影响
        try {
            let res;
            if (kw) {
                res = await YT.api.get('/api/video/select/like', { keyword: kw, viewerId: u ? u.userId : '' });
            } else {
                res = await YT.api.get('/api/video/select/videos/upinfor', {
                    viewerId: u ? u.userId : ''
                });
            }
            const list = Array.isArray(res.data) ? res.data : [];
            await usersP;   // 等用户结果就绪后再决定是否显示"没有找到"
            setSide(false); knowledgePanel.innerHTML = '';

            // 搜索态：主区用大知识面板 + 横向视频货架，右栏填充相关视频（YouTube 同款）
            if (kw && list.length) {
                renderEntityPanel(kw, list);
                renderKnowledgePanel(kw, list);
                shortsShelf.style.display = 'none'; shortsShelf.innerHTML = '';
                grid.style.display = 'none'; grid.innerHTML = '';
                empty.style.display = 'none';
                return;
            }
            setEntityMode(false);
            entityPanel.style.display = 'none'; entityPanel.innerHTML = '';
            loadShortsShelf(kw);
            if (!kw) renderRandomPanel(list);   // 首页右栏填充随机视频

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
            setEntityMode(false);
            entityPanel.style.display = 'none'; entityPanel.innerHTML = '';
            shortsShelf.style.display = 'none'; shortsShelf.innerHTML = '';
            setSide(false);
            grid.style.display = 'grid';
            grid.innerHTML = '';
            empty.textContent = '加载失败：' + e.message;
            empty.style.display = 'block';
        }
    }

    renderChips();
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

    const drag = YT.makeDraggable
        ? YT.makeDraggable(toggleBtn, { storageKey: 'yt_ai_fab_pos', panel }) : null;

    // ---------- 面板尺寸 ----------
    // 两种调整方式：
    //   1. 面板右下角直接用浏览器原生的 resize 把手拖（CSS 里 resize: both）
    //   2. 双击标题栏，在「默认 380×600」和「大窗」之间切换 —— 手柄太小不好找，
    //      这一步是给"我就想看长代码"的人留的快捷方式
    // 尺寸记在 localStorage，下次打开保持。
    (function initPanelResize() {
        const header = document.getElementById('ai-header');
        const SIZE_KEY = 'yt_ai_panel_size';
        const DEF = { w: 380, h: 600 };
        const MIN_W = 320, MIN_H = 300;

        const clampW = w => Math.max(MIN_W, Math.min(Math.round(window.innerWidth * 0.94), w));
        const clampH = h => Math.max(MIN_H, Math.min(Math.round(window.innerHeight * 0.9), h));

        function apply(w, h) {
            panel.style.width = clampW(w) + 'px';
            panel.style.height = clampH(h) + 'px';
        }

        function bigSize() {
            return {
                w: Math.round(Math.min(window.innerWidth * 0.72, 760)),
                h: Math.round(window.innerHeight * 0.82),
            };
        }

        function isBig() {
            if (panel.classList.contains('ai-max')) return true;
            const b = bigSize();
            // 容差 24px，避免拖过一点点就判定不是"大窗"
            return Math.abs(panel.offsetWidth - clampW(b.w)) < 24 && Math.abs(panel.offsetHeight - clampH(b.h)) < 24;
        }

        function setBig(on) {
            panel.classList.toggle('ai-max', on);
            if (on) {
                const b = bigSize();
                panel.style.width = clampW(b.w) + 'px';
                panel.style.height = clampH(b.h) + 'px';
            } else {
                panel.style.width = DEF.w + 'px';
                panel.style.height = DEF.h + 'px';
            }
            save();
        }

        function save() {
            try {
                localStorage.setItem(SIZE_KEY, JSON.stringify({ w: panel.offsetWidth, h: panel.offsetHeight }));
            } catch (e) { /* 隐私模式忽略 */ }
        }

        // 恢复上次尺寸
        try {
            const s = JSON.parse(localStorage.getItem(SIZE_KEY) || 'null');
            if (s && s.w && s.h) apply(s.w, s.h);
        } catch (e) { /* 记录坏了就用默认值 */ }

        // 双击标题栏放大 / 还原（点关闭按钮不算）
        if (header) {
            header.addEventListener('dblclick', e => {
                if (e.target.closest('#ai-close-btn')) return;
                setBig(!isBig());
            });
        }

        // 用户拖动原生把手时不会有事件，用 ResizeObserver 记录最终尺寸
        if (window.ResizeObserver) {
            let t = 0;
            new ResizeObserver(() => {
                clearTimeout(t);
                t = setTimeout(save, 350);
            }).observe(panel);
        }

        // 窗口缩小后把面板夹回视口内
        window.addEventListener('resize', () => {
            apply(panel.offsetWidth, panel.offsetHeight);
            if (panel.classList.contains('ai-max')) setBig(true);
        });
    })();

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
                const cEl = node.querySelector('.content');
                // 渲染成 HTML 之后 innerText 会丢掉代码缩进、公式也会变成乱码，
                // 所以优先读原始文本（dataset.raw）
                const content = cEl.dataset.raw != null ? cEl.dataset.raw : cEl.innerText;
                // 忽略“思考中...”这种临时状态
                if (content !== '思考中...') {
                    msgs.push({ role, content });
                }
            });
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(msgs));
        } catch (e) { console.warn('保存聊天记录失败', e); }
    }

    // 把一段原始文本渲染成富文本（代码块 / 行内代码 / 公式），并记住原文
    function setRich(el, raw) {
        const text = raw == null ? '' : String(raw);
        el.dataset.raw = text;
        el.style.whiteSpace = 'normal';   // 渲染后靠 <br> 换行，不能再叠 pre-wrap
        el.innerHTML = YT.renderRich(text);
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
        setRich(contentDiv, text);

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
        if (!panel.classList.contains('hidden')) {
            if (drag) drag.syncPanel();
            input.focus();
        }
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
                setRich(aiContentDiv, '我无法回答此内容！');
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
            let raw = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                if (isFirstChunk) {
                    aiContentDiv.style.whiteSpace = 'pre-wrap';
                    aiContentDiv.textContent = '';
                    isFirstChunk = false;
                }
                raw += chunk;
                // 流式阶段先按纯文本滚：每来一块就重排 KaTeX 会明显卡顿，
                // 而且一块可能把 ``` 围栏切成两半，渲染出来是错的。收完再排版。
                aiContentDiv.textContent = raw;
                container.scrollTop = container.scrollHeight;
            }

            setRich(aiContentDiv, raw.trim() ? raw : '（没有收到回复内容）');
            container.scrollTop = container.scrollHeight;
        } catch (error) {
            setRich(aiContentDiv, '哎呀，出错了：' + error.message);
        } finally {
            sendBtn.disabled = false;
            input.focus();
            //流式输出结束后，保存完整的聊天记录
            saveHistory();
        }
    }
});