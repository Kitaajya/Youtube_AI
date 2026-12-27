/* 动态页（B 站式布局）
 * 接口：
 *   GET  /api/dynamic/dynamic/list?userId&page&size   动态流（userId 为空 = 全站）
 *   GET  /api/dynamic/dynamic/count?userId            某人动态总数
 *   POST /api/dynamic/dynamic/write                   content, id, userId
 *   POST /api/dynamic/dynamic/edit                    newContent, id, createTime
 *   DEL  /api/dynamic/dynamic/delete                  id, createTime
 *   GET  /api/user/search?keyword=                    @ 好友候选列表
 *   POST /api/dynamic/dynamic/at                      id, userId, targetUserIds（逗号分隔）
 * 注意：后端改 / 删要求 createTime 与库里完全一致，列表接口已经把时间格式化成
 *      "YYYY-MM-DDTHH:mm:ss"，直接原样回传即可，不要自己再拼格式。
 */
(async function () {
    const me = YT.user();
    if (!me) {
        try { sessionStorage.setItem('yt_from', 'dynamic.html'); } catch (e) { /* 忽略 */ }
        YT.toast('登录后即可查看动态');
        setTimeout(() => { location.href = 'login.html'; }, 600);
        return;
    }

    const $ = s => document.querySelector(s);
    const PAGE = 10;

    let tab = 'all';        // all | mine
    let page = 1;
    let loading = false;
    let hasMore = false;
    let feed = [];          // 当前已加载的动态，删除/修改后就地更新，不用整页重拉

    // ---------- 左栏：我的信息 ----------
    const meName = String(me.nickname || me.userId);
    $('#dyn-me-name').textContent = meName;
    $('#dyn-me-id').textContent = 'ID: ' + me.userId;

    // 注意：avatarHtml 渲染出来的 span 不带 id，只保留 class，
    // 所以重绘头像一律按 .dyn-me-avatar 选，别再按 id 找，否则第二次就找不到元素。
    function paintMeAvatar(av) {
        const box = document.querySelector('.dyn-me-avatar');
        if (box) box.outerHTML = YT.avatarHtml(meName, av || '', 'dyn-me-avatar');
    }
    paintMeAvatar(YT.myAvatar());
    // 头像在本机没缓存时补拉一次（频道页上传过头像才会写 localStorage）
    if (!YT.myAvatar()) {
        YT.api.get('/api/user/select/avatar', { userId: me.userId }).then(r => {
            const row = r && Array.isArray(r.data) ? r.data[0] : null;
            const av = row ? YT.pick(row, 'avatar') : '';
            if (av) paintMeAvatar(av);
        }).catch(() => { /* 拿不到就用首字母，不影响页面 */ });
    }

    // 左栏「动态」数字：发布 / 删除后都要重新查，不能只靠本地加减
    function refreshCount() {
        return YT.api.get('/api/dynamic/dynamic/count', { userId: me.userId })
            .then(r => { if (r && r.success) $('#dyn-stat-dyn').textContent = YT.fmtNum(r.data || 0); })
            .catch(() => { /* 计数失败不影响列表 */ });
    }
    refreshCount();

    $('#dyn-stat-link').addEventListener('click', e => {
        e.preventDefault();
        switchTab('mine');
    });

    // 关注 / 粉丝：后端没有计数接口，用列表长度推导（与频道页一致）
    (async () => {
        try {
            const [fansR, followR] = await Promise.all([
                YT.api.get('/api/user/select/me/fans', { me: me.userId }),
                YT.api.get('/api/user/select/me/follow', { me: me.userId }),
            ]);
            const fans = (fansR && fansR.data) || [];
            const follows = (followR && followR.data) || [];
            $('#dyn-stat-fans').textContent = YT.fmtNum(fans.length);
            $('#dyn-stat-follow').textContent = YT.fmtNum(follows.length);
            renderFollowing(follows);
        } catch (e) {
            $('#dyn-stat-fans').textContent = '0';
            $('#dyn-stat-follow').textContent = '0';
            renderFollowing([]);
        }
    })();

    function renderFollowing(arr) {
        const box = $('#dyn-following');
        if (!arr.length) {
            box.innerHTML = '<div class="dyn-side-empty">还没有关注任何人，去首页逛逛吧</div>';
            return;
        }
        box.innerHTML = arr.slice(0, 8).map(u => {
            const uid = String(YT.pick(u, 'user_id'));
            const nm = String(YT.pick(u, 'nickname') || uid);
            return `<a class="dyn-follow-row" href="profile.html?userId=${encodeURIComponent(uid)}">
                ${YT.avatarHtml(nm, YT.pick(u, 'avatar'))}
                <span class="dyn-follow-name">${YT.esc(nm)}</span>
            </a>`;
        }).join('');
    }

    // ---------- 中栏：动态流 ----------
    // mentions 后端用 JSON_ARRAYAGG 拼出来，MyBatis 拿到的是字符串，也可能已经是数组
    function parseMentions(v) {
        if (!v) return [];
        if (Array.isArray(v)) return v;
        try { const a = JSON.parse(v); return Array.isArray(a) ? a : []; } catch (e) { return []; }
    }

    function escRe(s) {
        return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    // 正文先整体转义，再把「@昵称」替换成可点链接。
    // 只认后端真实存在的那几条 mention：昵称可以重名，光按昵称拼 URL 会点错人。
    function contentHtml(d) {
        const html = YT.esc(YT.pick(d, 'content'));
        const list = parseMentions(YT.pick(d, 'mentions'));
        const map = new Map();                     // 转义后的昵称 -> { nm, uid }
        list.forEach(m => {
            const nm = String((m && m.nickname) || '').trim();
            const uid = String((m && (m.userId || m.user_id)) || '');
            if (nm && uid) map.set(YT.esc(nm), { nm: nm, uid: uid });
        });
        if (!map.size) return html;
        // 长昵称优先，「张三丰」不能被「张三」先吃掉
        const names = [...map.keys()].sort((a, b) => b.length - a.length);
        // 前面必须是行首或分隔符，避免把邮箱 a@b.com 也当成艾特
        const re = new RegExp('(^|[\\s，。！？、,.!?:：;；()（）\\[\\]])@(' + names.map(escRe).join('|') + ')', 'g');
        return html.replace(re, (all, pre, name) => {
            const hit = map.get(name);
            if (!hit) return all;
            return pre + `<a class="dyn-at" href="profile.html?userId=${encodeURIComponent(hit.uid)}" title="查看 ${YT.esc(hit.nm)} 的频道">@${name}</a>`;
        });
    }

    function cardEl(d) {
        const uid = String(YT.pick(d, 'user_id'));
        const mine = uid === me.userId;
        const nm = String(YT.pick(d, 'nickname') || uid);
        const time = YT.pick(d, 'create_time');
        const id = String(YT.pick(d, 'myid', 'id'));
        const cc = Number(YT.pick(d, 'comment_count') || 0);
        return `<article class="dyn-item" data-id="${YT.esc(id)}">
            <header class="dyn-item-head">
                <a href="profile.html?userId=${encodeURIComponent(uid)}">${YT.avatarHtml(nm, YT.pick(d, 'avatar'))}</a>
                <div class="dyn-item-who">
                    <a class="dyn-item-name" href="profile.html?userId=${encodeURIComponent(uid)}">${YT.esc(nm)}</a>
                    <div class="dyn-item-sub">${YT.esc(YT.timeAgo(time))} · 发布了动态${YT.ipTag(d)}</div>
                </div>
                ${mine ? `<div class="dyn-more">
                    <button class="dyn-more-btn" type="button" title="更多操作">⋮</button>
                    <div class="dyn-menu">
                        <button type="button" data-act="edit" data-id="${YT.esc(id)}">修改</button>
                        <button type="button" class="danger" data-act="del" data-id="${YT.esc(id)}">删除</button>
                    </div>
                </div>` : ''}
            </header>
            <div class="dyn-content">${contentHtml(d)}</div>
            <footer class="dyn-ops">
                <button class="dyn-op" type="button" data-act="share">
                    <svg class="ico" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10a4 4 0 0 1 0 8H9"/><path d="m7 4-3 3 3 3"/><path d="M20 17H10a4 4 0 0 1 0-8h5"/><path d="m17 20 3-3-3-3"/></svg>
                    转发
                </button>
                <button class="dyn-op" type="button" data-act="comment">
                    <svg class="ico" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8 8 0 0 1-8 8H8l-4 3v-4.3A8 8 0 0 1 13 3.5a8 8 0 0 1 8 8Z"/></svg>
                    评论${cc ? ' ' + cc : ''}
                </button>
                <button class="dyn-op" type="button" data-act="like">
                    <svg class="ico" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20V9l4-5 1 1v4h4.6a2 2 0 0 1 2 2.3l-.8 4.7A2 2 0 0 1 15.8 20Z"/><path d="M7 20H4V9h3"/></svg>
                    点赞
                </button>
            </footer>
        </article>`;
    }

    function paint() {
        const list = $('#dyn-list');
        list.innerHTML = feed.map(cardEl).join('');
        $('#dyn-empty').style.display = feed.length ? 'none' : 'block';
        $('#dyn-empty').textContent = tab === 'mine'
            ? '你还没有发布动态，在上面写点什么吧'
            : '还没有人发布动态，来做第一个吧';
        $('#dyn-more').style.display = hasMore ? '' : 'none';
    }

    async function load(reset) {
        if (loading) return;
        loading = true;
        if (reset) { page = 1; feed = []; }
        const btn = $('#dyn-more');
        if (!reset) { btn.disabled = true; btn.textContent = '加载中…'; }
        try {
            const params = { page, size: PAGE };
            if (tab === 'mine') params.userId = me.userId;
            const r = await YT.api.get('/api/dynamic/dynamic/list', params);
            const rows = (r && Array.isArray(r.data)) ? r.data : [];
            // 分页接口没有 total，只能靠「这一页拿满了」判断还有下一页
            hasMore = rows.length === PAGE;
            feed = reset ? rows : feed.concat(rows);
            page++;
            paint();
        } catch (e) {
            if (reset) {
                feed = [];
                hasMore = false;
                paint();
                $('#dyn-empty').textContent = '动态加载失败：' + (e.message || '网络错误');
            } else {
                YT.toast('加载失败：' + (e.message || '网络错误'));
            }
        } finally {
            loading = false;
            btn.disabled = false;
            btn.textContent = '加载更多';
        }
    }

    function switchTab(t) {
        tab = t;
        document.querySelectorAll('.dyn-tab').forEach(b => {
            const on = b.dataset.tab === t;
            b.classList.toggle('active', on);
            b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        $('#dyn-list').innerHTML = '';
        $('#dyn-empty').style.display = 'none';
        $('#dyn-more').style.display = 'none';
        load(true);
    }

    document.querySelectorAll('.dyn-tab').forEach(b => {
        b.addEventListener('click', () => { if (b.dataset.tab !== tab) switchTab(b.dataset.tab); });
    });
    $('#dyn-more').addEventListener('click', () => load(false));

    // ---------- 发布 ----------
    const ta = $('#dyn-content');
    const tip = $('#dyn-tip');
    const counter = $('#dyn-count');

    function showTip(msg, ok) {
        tip.textContent = msg;
        tip.className = 'dyn-pub-tip on' + (ok ? ' ok' : '');
    }

    // ---------- @ 好友：候选面板 ----------
    // 后端：GET /api/user/search?keyword=   按昵称/用户名模糊搜，最多 10 条
    //       POST /api/dynamic/dynamic/at    发布成功后把选中的 userId 批量写进 dynamic_mention
    // 只记「昵称 → userId」不够准（昵称可重名），所以选中时按 userId 记，发布前再用
    // 正文里是否还留着「@昵称」做一次过滤：用户把 @ 删了就不该算数。
    const atPanel = $('#dyn-at-panel');
    const atPicked = new Map();          // 昵称 -> userId
    const atState = { open: false, items: [], active: 0, range: null, seq: 0 };
    let atTimer = null;

    function closeAt() {
        atTimer && clearTimeout(atTimer);
        atState.open = false;
        atState.items = [];
        atState.range = null;
        atState.seq++;
        atPanel.hidden = true;
        atPanel.innerHTML = '';
    }

    function paintAtPanel() {
        if (!atState.items.length) return closeAt();
        atPanel.hidden = false;
        atPanel.innerHTML = atState.items.map((u, i) => {
            const nm = String(YT.pick(u, 'nickname') || YT.pick(u, 'username') || u.userId || '');
            return `<button class="dyn-at-item${i === atState.active ? ' on' : ''}" type="button" data-i="${i}">
                ${YT.avatarHtml(nm, YT.pick(u, 'avatar'), 'dyn-at-avatar')}
                <span class="dyn-at-name">${YT.esc(nm)}</span>
                <span class="dyn-at-id">${YT.esc(String(u.userId || ''))}</span>
            </button>`;
        }).join('');
        atState.open = true;
    }

    async function searchAt(kw, range) {
        const seq = ++atState.seq;
        try {
            const r = await YT.api.get('/api/user/search', { keyword: kw || '' });
            if (seq !== atState.seq) return;              // 只认最后一次输入的结果
            const rows = (r && Array.isArray(r.data)) ? r.data : [];
            atState.items = rows.filter(u => String(u.userId) !== me.userId).slice(0, 8);
            atState.active = 0;
            atState.range = range;
            paintAtPanel();
        } catch (e) {
            closeAt();
        }
    }

    // 光标前的 @ 片段：@xxx，xxx 不含空白和 @
    function caretMention() {
        const pos = ta.selectionStart;
        if (pos == null) return null;
        const m = ta.value.slice(0, pos).match(/@([^\s@]{0,20})$/);
        if (!m) return null;
        return { start: pos - m[0].length, end: pos, kw: m[1] };
    }

    function insertMention(u) {
        const nm = String(YT.pick(u, 'nickname') || YT.pick(u, 'username') || u.userId || '');
        if (!nm) return closeAt();
        const r = atState.range || { start: ta.selectionStart, end: ta.selectionStart };
        const text = '@' + nm + ' ';
        ta.value = ta.value.slice(0, r.start) + text + ta.value.slice(r.end);
        const caret = r.start + text.length;
        ta.selectionStart = ta.selectionEnd = caret;
        atPicked.set(nm, String(u.userId || ''));
        closeAt();
        counter.textContent = ta.value.length + '/1000';
        ta.focus();
    }

    atPanel.addEventListener('mousedown', e => {
        // 用 mousedown 而不是 click：textarea 失焦会先触发 blur，click 可能已经晚了一步
        e.preventDefault();
        const btn = e.target.closest('.dyn-at-item');
        if (!btn) return;
        const u = atState.items[Number(btn.dataset.i)];
        if (u) insertMention(u);
    });

    ta.addEventListener('input', () => {
        counter.textContent = ta.value.length + '/1000';
        const q = caretMention();
        if (!q) return closeAt();
        clearTimeout(atTimer);
        atTimer = setTimeout(() => searchAt(q.kw, { start: q.start, end: q.end }), 180);
    });

    ta.addEventListener('keydown', e => {
        if (!atState.open) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const n = atState.items.length;
            atState.active = (atState.active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
            paintAtPanel();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            insertMention(atState.items[atState.active]);
        } else if (e.key === 'Escape') {
            e.preventDefault();
            closeAt();
        }
    });

    document.addEventListener('click', e => {
        if (!atState.open) return;
        if (e.target.closest('.dyn-at-panel') || e.target === ta) return;
        closeAt();
    });

    document.querySelectorAll('.dyn-tool').forEach(b => {
        b.addEventListener('click', () => {
            if (b.dataset.tool !== '@好友') return YT.toast(b.dataset.tool + '功能暂未开放');
            const pos = ta.selectionStart == null ? ta.value.length : ta.selectionStart;
            const end = ta.selectionEnd == null ? pos : ta.selectionEnd;
            ta.value = ta.value.slice(0, pos) + '@' + ta.value.slice(end);
            ta.focus();
            ta.selectionStart = ta.selectionEnd = pos + 1;
            counter.textContent = ta.value.length + '/1000';
            clearTimeout(atTimer);
            searchAt('', { start: pos, end: pos + 1 });
        });
    });

    // 发布后同步 @ 关系：正文里还留着「@昵称」的才算数
    async function syncMentions(dynId, content) {
        const targets = [];
        atPicked.forEach((uid, nm) => {
            if (uid && content.includes('@' + nm)) targets.push(uid);
        });
        atPicked.clear();
        if (!targets.length) return;
        try {
            const r = await YT.api.post('/api/dynamic/dynamic/at', {
                id: dynId, userId: me.userId, targetUserIds: [...new Set(targets)].join(','),
            });
            const skipped = (r && r.data && r.data.skipped) || [];
            if (skipped.length) YT.toast('有 ' + skipped.length + ' 人设置了不接受 @');
        } catch (e) {
            YT.toast('@ 提醒没有发出去');
        }
    }

    $('#dyn-write').addEventListener('click', async () => {
        const content = ta.value.trim();
        if (!content) return showTip('先写点什么再发布吧', false);
        const btn = $('#dyn-write');
        btn.disabled = true;
        try {
            // ID 先算出来：发布成功后要用同一个 myid 去写 @ 关系
            const dynId = YT.randId();
            const r = await YT.api.post('/api/dynamic/dynamic/write', {
                content, id: dynId, userId: me.userId,
            });
            const data = (r && r.data) || {};
            if (r && r.success && data.success !== false) {
                ta.value = '';
                counter.textContent = '0/1000';
                tip.className = 'dyn-pub-tip';
                closeAt();
                YT.toast('发布成功');
                // 先落 @ 关系再拉列表，卡片渲染时就能拿到 mentions
                await syncMentions(dynId, content);
                // 后端用的是服务器时间，重新拉一次第一页，时间与 ID 以库里为准。
                // 不切标签：留在当前标签（「全部」里新动态也会排在第一位）
                load(true);
                refreshCount();
            } else {
                showTip((data && data.message) || (r && r.message) || '发布失败', false);
            }
        } catch (e) {
            showTip('发布失败：' + (e.message || '网络错误'), false);
        } finally {
            btn.disabled = false;
        }
    });

    // ---------- 卡片交互：⋮ 菜单 / 修改 / 删除 / 底部操作 ----------
    function closeMenus() {
        document.querySelectorAll('.dyn-menu.on').forEach(m => m.classList.remove('on'));
    }
    document.addEventListener('click', closeMenus);

    $('#dyn-list').addEventListener('click', async e => {
        const moreBtn = e.target.closest('.dyn-more-btn');
        if (moreBtn) {
            e.stopPropagation();
            const menu = moreBtn.nextElementSibling;
            const wasOn = menu.classList.contains('on');
            closeMenus();
            menu.classList.toggle('on', !wasOn);
            return;
        }

        const act = e.target.closest('[data-act]');
        if (!act) return;
        const kind = act.dataset.act;
        const item = act.closest('.dyn-item');
        const id = item ? item.dataset.id : act.dataset.id;
        const cur = feed.find(d => String(YT.pick(d, 'myid', 'id')) === id);
        if (!cur) return;
        const createTime = YT.pick(cur, 'create_time');

        if (kind === 'edit') {
            closeMenus();
            const nc = prompt('修改动态内容：', String(YT.pick(cur, 'content') || ''));
            if (nc === null || !nc.trim()) return;
            try {
                const r = await YT.api.post('/api/dynamic/dynamic/edit', {
                    newContent: nc.trim(), id, createTime,
                });
                const data = (r && r.data) || {};
                if (r && r.success && data.success !== false) {
                    cur.content = nc.trim();
                    paint();
                    YT.toast('已修改');
                } else {
                    YT.toast((data && data.message) || (r && r.message) || '修改失败');
                }
            } catch (err) {
                YT.toast('修改失败：' + (err.message || '网络错误'));
            }
            return;
        }

        if (kind === 'del') {
            closeMenus();
            if (!confirm('删除这条动态？')) return;
            try {
                const r = await YT.api.del('/api/dynamic/dynamic/delete', { id, createTime });
                const data = (r && r.data) || {};
                if (r && r.success && data.success !== false) {
                    feed = feed.filter(d => String(YT.pick(d, 'myid', 'id')) !== id);
                    paint();
                    refreshCount();
                    YT.toast('已删除');
                } else {
                    YT.toast((data && data.message) || (r && r.message) || '删除失败');
                }
            } catch (err) {
                YT.toast('删除失败：' + (err.message || '网络错误'));
            }
            return;
        }

        // 转发 / 评论 / 点赞：后端还没有对应接口，别假装成功
        const label = { share: '转发', comment: '评论区', like: '点赞' }[kind] || '该';
        YT.toast(label + '功能暂未开放');
    });

    // ---------- 右栏：热门视频 ----------
    (async () => {
        const box = $('#dyn-hot-list');
        try {
            const r = await YT.api.get('/api/video/select/hot/video', { viewerId: me.userId });
            const rows = (r && Array.isArray(r.data)) ? r.data.slice(0, 10) : [];
            if (!rows.length) {
                box.innerHTML = '<li class="dyn-hot-empty">暂无热门视频</li>';
                return;
            }
            box.innerHTML = rows.map(v => {
                const id = String(YT.pick(v, 'id'));
                const title = String(YT.pick(v, 'title') || '未命名视频');
                return `<li><a class="dyn-hot-link" href="watch.html?id=${encodeURIComponent(id)}" title="${YT.esc(title)}">
                    <span class="dyn-hot-title">${YT.esc(title)}</span>
                </a></li>`;
            }).join('');
        } catch (e) {
            box.innerHTML = '<li class="dyn-hot-empty">热门视频加载失败</li>';
        }
    })();

    load(true);
})();
