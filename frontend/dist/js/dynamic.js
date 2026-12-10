/* 动态页（B 站式布局）
 * 接口：
 *   GET  /api/dynamic/dynamic/list?userId&page&size   动态流（userId 为空 = 全站）
 *   GET  /api/dynamic/dynamic/count?userId            某人动态总数
 *   POST /api/dynamic/dynamic/write                   content, id, userId
 *   POST /api/dynamic/dynamic/edit                    newContent, id, createTime
 *   DEL  /api/dynamic/dynamic/delete                  id, createTime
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
                    <div class="dyn-item-sub">${YT.esc(YT.timeAgo(time))} · 发布了动态</div>
                </div>
                ${mine ? `<div class="dyn-more">
                    <button class="dyn-more-btn" type="button" title="更多操作">⋮</button>
                    <div class="dyn-menu">
                        <button type="button" data-act="edit" data-id="${YT.esc(id)}">修改</button>
                        <button type="button" class="danger" data-act="del" data-id="${YT.esc(id)}">删除</button>
                    </div>
                </div>` : ''}
            </header>
            <div class="dyn-content">${YT.esc(YT.pick(d, 'content'))}</div>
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

    ta.addEventListener('input', () => {
        counter.textContent = ta.value.length + '/1000';
    });

    document.querySelectorAll('.dyn-tool').forEach(b => {
        b.addEventListener('click', () => YT.toast(b.dataset.tool + '功能暂未开放'));
    });

    $('#dyn-write').addEventListener('click', async () => {
        const content = ta.value.trim();
        if (!content) return showTip('先写点什么再发布吧', false);
        const btn = $('#dyn-write');
        btn.disabled = true;
        try {
            const r = await YT.api.post('/api/dynamic/dynamic/write', {
                content, id: YT.randId(), userId: me.userId,
            });
            const data = (r && r.data) || {};
            if (r && r.success && data.success !== false) {
                ta.value = '';
                counter.textContent = '0/1000';
                tip.className = 'dyn-pub-tip';
                YT.toast('发布成功');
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
