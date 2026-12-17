/* ===== 游戏中心：列表 / 详情 / 楼中楼评论 =====
 * 接口：
 *   GET  /api/game/select            已上架游戏列表
 *   GET  /api/game/info?gameId=      单个游戏详情
 *   GET  /api/game/comment/select    评论列表
 *   POST /api/game/comment/insert    发评论（commentId 由前端 YT.randId() 生成）
 *   POST /api/game/comment/delete    删评论
 *
 * gameId 是 game_center 自增的 BIGINT；commentId / parentId 是 13 位随机串，
 * 与项目里视频评论（video_comment）的做法完全一致，两者互不冲突。
 */
(async () => {
    const $ = id => document.getElementById(id);
    const pick = YT.pick, esc = YT.esc;
    const qs = new URLSearchParams(location.search);
    const gameIdParam = qs.get('gameId');

    let currentGameId = null;      // 当前详情的游戏（BIGINT）
    let replyTo = null;            // 正在回复的父评论 comment_id（13 位随机串）
    let comments = [];             // 后端返回的扁平评论列表

    // ---------- 工具 ----------
    function stars(score) {
        const n = Math.max(0, Math.min(5, Number(score) || 0));
        return `<span class="gm-stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`;
    }
    function avatar(name, path, cls) {
        const nm = String(name || '').trim();
        const url = path ? YT.mediaUrl(path) : '';
        const c = 'gm-avatar' + (cls ? ' ' + cls : '');
        return url
            ? `<div class="${c}"><img src="${esc(url)}" alt="" loading="lazy"></div>`
            : `<div class="${c}">${esc((nm.slice(0, 1) || '?').toUpperCase())}</div>`;
    }
    function timeText(t) {
        return esc(YT.timeAgo(t) || YT.fmtFull(t) || '');
    }
    function ok(r) { return !!(r && (r.success === true || r.code === 200)); }

    // ---------- 列表视图 ----------
    async function loadList() {
        try {
            const r = await YT.api.get('/api/game/select');
            const rows = ok(r) && Array.isArray(r.data) ? r.data : [];
            if (!rows.length) { $('game-empty').style.display = 'block'; return; }
            $('game-grid').innerHTML = rows.map(g => {
                const id = pick(g, 'game_id', 'gameId');
                const name = pick(g, 'game_name', 'gameName') || '';
                const cover = pick(g, 'cover_path', 'coverPath') || '';
                const intro = pick(g, 'game_introduction', 'gameIntroduction') || '';
                const score = pick(g, 'score');
                const cnt = pick(g, 'comment_count', 'commentCount') || 0;
                const time = pick(g, 'create_time', 'createTime') || '';
                const coverUrl = cover ? YT.mediaUrl(cover) : '';
                return `<article class="gm-card" data-id="${esc(id)}">
                    <div class="gm-cover">${coverUrl ? `<img src="${esc(coverUrl)}" alt="" loading="lazy">` : '🎮'}</div>
                    <div class="gm-name">${esc(name)}</div>
                    <div class="gm-intro">${esc(intro)}</div>
                    <div class="gm-meta">${stars(score)}<span>${cnt} 条评论</span><span>${timeText(time)}</span></div>
                </article>`;
            }).join('');
            $('game-grid').querySelectorAll('.gm-card').forEach(el => {
                el.addEventListener('click', () => {
                    location.href = 'game.html?gameId=' + encodeURIComponent(el.dataset.id);
                });
            });
        } catch (e) {
            $('game-grid').innerHTML = `<div class="empty">加载失败：${esc(e.message || e)}</div>`;
        }
    }

    // ---------- 详情视图 ----------
    async function loadDetail(gameId) {
        try {
            const r = await YT.api.get('/api/game/info', { gameId });
            if (!ok(r) || !r.data) { $('gm-detail').innerHTML = `<div class="empty">${esc(r && r.message || '游戏不存在')}</div>`; return; }
            const g = r.data;
            const cover = pick(g, 'cover_path', 'coverPath') || '';
            const video = pick(g, 'video_path', 'videoPath') || '';
            const name = pick(g, 'game_name', 'gameName') || '';
            const score = pick(g, 'score');
            const cnt = pick(g, 'comment_count', 'commentCount') || 0;
            const time = pick(g, 'create_time', 'createTime') || '';
            const intro = pick(g, 'game_introduction', 'gameIntroduction') || '';
            const videoUrl = video ? YT.mediaUrl(video) : '';
            const coverUrl = cover ? YT.mediaUrl(cover) : '';
            $('gm-detail').innerHTML = `
                <div class="gm-hero">${videoUrl
                    ? `<video src="${esc(videoUrl)}" controls playsinline ${coverUrl ? `poster="${esc(coverUrl)}"` : ''}></video>`
                    : (coverUrl ? `<img src="${esc(coverUrl)}" alt="">` : '')}</div>
                <div class="gm-body">
                    <h1>${esc(name)}</h1>
                    <div class="gm-meta">${stars(score)}<span>${cnt} 条评论</span><span>上架于 ${timeText(time)}</span></div>
                    <div class="gm-desc">${esc(intro) || '暂无介绍'}</div>
                </div>`;
        } catch (e) {
            $('gm-detail').innerHTML = `<div class="empty">加载失败：${esc(e.message || e)}</div>`;
        }
    }

    // ---------- 评论：组织成楼中楼 ----------
    function commentHtml(c, isReply) {
        const cid = String(pick(c, 'comment_id', 'commentId') || '');
        const uid = String(pick(c, 'user_id', 'userId') || '');
        const name = pick(c, 'nickname') || uid;
        const av = pick(c, 'avatar') || '';
        const text = String(pick(c, 'contents') || '');
        const time = pick(c, 'create_time', 'createTime') || '';
        const me = YT.user();
        const isMine = !!(me && uid === me.userId);
        return `<div class="gm-cmt" data-cid="${esc(cid)}">
            ${avatar(name, av, isReply ? 'sm' : '')}
            <div class="gm-cmt-main">
                <div class="gm-cmt-head"><span class="gm-cmt-author">${esc(name)}</span><span class="gm-cmt-time">${timeText(time)}</span></div>
                <div class="gm-cmt-text">${esc(text)}</div>
                <div class="gm-cmt-ops">
                    ${isReply ? '' : `<span data-act="reply" data-cid="${esc(cid)}" data-name="${esc(name)}">回复</span>`}
                    ${isMine ? `<span class="del" data-act="del" data-cid="${esc(cid)}">删除</span>` : ''}
                </div>
            </div>
        </div>`;
    }

    function paintComments() {
        const roots = [], children = new Map();
        comments.forEach(c => {
            const pid = String(pick(c, 'parent_id', 'parentId') || '');
            if (pid) {
                if (!children.has(pid)) children.set(pid, []);
                children.get(pid).push(c);
            } else roots.push(c);
        });
        const html = roots.map(c => {
            const cid = String(pick(c, 'comment_id', 'commentId') || '');
            const reps = children.get(cid) || [];
            return `<div class="gm-cmt-wrap">${commentHtml(c, false)}
                ${reps.length ? `<div class="gm-replies">${reps.map(r => commentHtml(r, true)).join('')}</div>` : ''}
            </div>`;
        }).join('');
        $('gm-cmt-list').innerHTML = html;
        $('gm-cmt-empty').style.display = roots.length ? 'none' : 'block';
        $('cmt-title').textContent = `评论 (${comments.length})`;
    }

    async function loadComments() {
        if (!currentGameId) return;
        try {
            const r = await YT.api.get('/api/game/comment/select', { gameId: currentGameId });
            comments = ok(r) && Array.isArray(r.data) ? r.data : [];
            paintComments();
        } catch (e) {
            $('gm-cmt-list').innerHTML = `<div class="empty">评论加载失败：${esc(e.message || e)}</div>`;
        }
    }

    // ---------- 发评论 / 回复 ----------
    function setReply(cid, name) {
        replyTo = cid;
        $('gm-reply-hint').textContent = `正在回复 @${name}`;
        $('gm-cmt-cancel').style.display = '';
        $('gm-cmt-text').focus();
    }
    function clearReply() {
        replyTo = null;
        $('gm-reply-hint').textContent = '';
        $('gm-cmt-cancel').style.display = 'none';
    }

    async function submitComment() {
        if (!YT.requireLogin('登录后才能发表评论')) return;
        const text = $('gm-cmt-text').value.trim();
        if (!text) { YT.toast('评论内容不能为空'); return; }
        const u = YT.user();
        const params = {
            commentId: YT.randId(),   // 13 位随机串，与后端 video_comment 一致
            gameId: currentGameId,    // BIGINT 自增主键
            userId: u.userId,
            contents: text,
        };
        if (replyTo) params.parentId = replyTo;
        const btn = $('gm-cmt-submit');
        btn.disabled = true;
        try {
            const r = await YT.api.post('/api/game/comment/insert', params);
            if (!ok(r)) { YT.toast((r && r.message) || '发表失败'); return; }
            $('gm-cmt-text').value = '';
            clearReply();
            await loadComments();
            YT.toast('评论成功');
        } catch (e) {
            YT.toast('发表失败：' + (e.message || e));
        } finally { btn.disabled = false; }
    }

    async function deleteComment(cid) {
        if (!YT.requireLogin('请先登录')) return;
        if (!confirm('确定删除这条评论吗？其下的回复也会一起删除。')) return;
        const u = YT.user();
        try {
            const r = await YT.api.post('/api/game/comment/delete', { commentId: cid, userId: u.userId });
            if (!ok(r)) { YT.toast((r && r.message) || '删除失败'); return; }
            await loadComments();
            YT.toast('已删除');
        } catch (e) { YT.toast('删除失败：' + (e.message || e)); }
    }

    // ---------- 事件绑定 ----------
    $('gm-back').addEventListener('click', () => { location.href = 'game.html'; });
    $('gm-cmt-submit').addEventListener('click', submitComment);
    $('gm-cmt-cancel').addEventListener('click', clearReply);
    $('gm-cmt-list').addEventListener('click', e => {
        const el = e.target.closest('[data-act]');
        if (!el) return;
        if (el.dataset.act === 'reply') setReply(el.dataset.cid, el.dataset.name);
        else if (el.dataset.act === 'del') deleteComment(el.dataset.cid);
    });

    // ---------- 启动 ----------
    const u = YT.user();
    $('gm-my-avatar').innerHTML = avatar(u ? u.nickname : '', u ? YT.myAvatar() : '');
    if (!u) $('gm-cmt-text').placeholder = '登录后即可发表评论…';

    if (gameIdParam) {
        currentGameId = gameIdParam;
        $('game-list-view').style.display = 'none';
        $('game-detail-view').style.display = '';
        await loadDetail(gameIdParam);
        await loadComments();
    } else {
        await loadList();
    }
})();
