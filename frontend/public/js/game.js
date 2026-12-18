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
    function fmtSize(n) {
        n = Number(n) || 0;
        if (n >= 1024 ** 3) return (n / 1024 ** 3).toFixed(2) + ' GB';
        if (n >= 1024 ** 2) return (n / 1024 ** 2).toFixed(1) + ' MB';
        if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
        return n + ' B';
    }
    function ok(r) { return !!(r && (r.success === true || r.code === 200)); }

    // ---------- 列表视图：三栏排行榜 ----------
    // 榜单（类似截图样式）：图标、色系、排序全部基于真实字段，不编造分类
    const IC_FIRE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12.6 1.2c.2 2.3 1.6 3.7 2.9 5.2 1.6 1.8 3.2 3.7 3.2 6.8a7.6 7.6 0 0 1-3.1 6.1c.3-.9.4-1.8.2-2.7-.3-1.5-1.3-2.7-2.6-3.7.1 1.6-.5 2.9-1.7 3.9-.6.5-1.3.9-2 1.5-1.1 1-1.7 2.4-1.5 4A7.7 7.7 0 0 1 4 13.2c0-2.4 1.3-4.3 2.9-6 .3 1.1 1 2 1.9 2.6C8.2 6.3 10.2 3.6 12.6 1.2z"/></svg>';
    const IC_TROPHY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v4.5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v1.6A3.4 3.4 0 0 0 7.4 11M17 6h3v1.6A3.4 3.4 0 0 1 16.6 11"/><path d="M12 13.5V17M8.5 20h7M9.5 17h5"/></svg>';
    const IC_SPARK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 4.9L19 9.8l-4.1 3.2 1.3 5.1L12 15.3 7.8 18.1l1.3-5.1L5 9.8l5.1-1.9L12 3z"/><path d="M19 16v4M17 18h4"/></svg>';

    const BOARDS = [
        { key: 'hot', title: '热门游戏榜', cls: 'hot', icon: IC_FIRE,
          sort: (a, b) => (b.ups - a.ups) || (b.score - a.score) || (b.ts - a.ts) || (b.id - a.id) },
        { key: 'top', title: '高分游戏榜', cls: 'top', icon: IC_TROPHY,
          sort: (a, b) => (b.score - a.score) || (b.ups - a.ups) || (b.ts - a.ts) || (b.id - a.id) },
        { key: 'new', title: '新游榜', cls: 'new', icon: IC_SPARK,
          sort: (a, b) => (b.ts - a.ts) || (b.id - a.id) },
    ];
    const boardExpanded = {};     // key -> 是否展开全部
    let allGames = [];

    function normGame(g) {
        const cover = pick(g, 'cover_path', 'coverPath') || '';
        return {
            id: pick(g, 'game_id', 'gameId'),
            name: pick(g, 'game_name', 'gameName') || '',
            coverUrl: cover ? YT.mediaUrl(cover) : '',
            score: Number(pick(g, 'score')) || 0,
            cnt: Number(pick(g, 'comment_count', 'commentCount')) || 0,
            ups: Number(pick(g, 'upload_count', 'uploadCount')) || 0,
            time: pick(g, 'create_time', 'createTime') || '',
            ts: Date.parse(pick(g, 'create_time', 'createTime')) || 0,
            version: pick(g, 'version') || '1.0.0',
            pkg: pick(g, 'game_file_path', 'gameFilePath') || '',
        };
    }

    function scoreHtml(score) {
        const n = Math.max(0, Math.min(5, score));
        const txt = (Math.round(n * 10) / 10).toFixed(1);
        return `<span class="gm-score"><span class="gm-star">★</span>${esc(txt)}</span>`;
    }

    function boardHtml(b) {
        const list = allGames.slice().sort(b.sort);
        const expanded = !!boardExpanded[b.key];
        const shown = expanded ? list : list.slice(0, 5);
        const rows = shown.map((g, i) => {
            const rank = i + 1;
            const rcls = rank <= 3 ? ' r' + rank : '';
            const canDl = !!g.pkg;
            const dlCls = canDl ? (rank <= 3 ? 'gm-dl' : 'gm-dl plain') : 'gm-dl plain view';
            const dlText = canDl ? '下载' : '查看';
            const meta = [
                `<span class="gm-meta-sep">·</span><span>${g.ups} 次下载</span>`,
                `<span class="gm-meta-sep">·</span><span>v${esc(g.version)}</span>`,
            ].join('');
            return `<li class="gm-rank-row" data-id="${esc(g.id)}">
                <span class="gm-rank${rcls}">${rank}</span>
                <div class="gm-rank-thumb">${g.coverUrl
                    ? `<img src="${esc(g.coverUrl)}" alt="" loading="lazy">`
                    : '<span class="gm-rank-ph">🎮</span>'}</div>
                <div class="gm-rank-info">
                    <div class="gm-rank-name" title="${esc(g.name)}">${esc(g.name)}</div>
                    <div class="gm-rank-meta">${scoreHtml(g.score)}${meta}</div>
                </div>
                <button type="button" class="${dlCls}" ${canDl ? `data-dl="${esc(g.id)}"` : ''}>${dlText}</button>
            </li>`;
        }).join('');
        const moreBtn = list.length > 5
            ? `<button type="button" class="gm-more" data-more="${b.key}">${expanded ? '收起' : '查看更多'} <span class="gm-more-arrow">${expanded ? '⌃' : '›'}</span></button>`
            : '';
        return `<section class="gm-board gm-board--${b.cls}" data-board="${b.key}">
            <header class="gm-board-head">
                <h2 class="gm-board-title"><span class="gm-board-ico">${b.icon}</span>${b.title}</h2>
                ${moreBtn}
            </header>
            ${shown.length
                ? `<ol class="gm-rank-list">${rows}</ol>`
                : '<div class="gm-board-empty">暂无游戏</div>'}
        </section>`;
    }

    function paintBoards() {
        $('gm-boards').innerHTML = BOARDS.map(boardHtml).join('');
    }

    async function loadList() {
        try {
            const r = await YT.api.get('/api/game/select');
            const rows = ok(r) && Array.isArray(r.data) ? r.data : [];
            allGames = rows.map(normGame);
            if (!allGames.length) {
                $('gm-boards').innerHTML = '';
                $('game-empty').style.display = 'block';
                return;
            }
            $('game-empty').style.display = 'none';
            paintBoards();
        } catch (e) {
            $('gm-boards').innerHTML = `<div class="empty">加载失败：${esc(e.message || e)}</div>`;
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
            const ups = pick(g, 'upload_count', 'uploadCount') || 0;
            const time = pick(g, 'create_time', 'createTime') || '';
            const intro = pick(g, 'game_introduction', 'gameIntroduction') || '';
            const version = pick(g, 'version') || '1.0.0';
            const pkg = pick(g, 'game_file_path', 'gameFilePath') || '';
            const pkgSize = pick(g, 'file_size', 'fileSize');
            const videoUrl = video ? YT.mediaUrl(video) : '';
            const coverUrl = cover ? YT.mediaUrl(cover) : '';
            const isHtml = /\.html?$/i.test(pkg);   // 单文件网页游戏（如游戏工坊发布的作品）可在线试玩
            const dlLabel = pkg
                ? ('下载游戏' + (pkgSize ? '（' + fmtSize(pkgSize) + '）' : ''))
                : '暂无可下载的游戏包';
            const actions = pkg
                ? (isHtml ? '<button type="button" class="btn sm primary" id="gm-play">▶ 在线试玩</button>' : '')
                  + `<button type="button" class="btn sm${isHtml ? '' : ' primary'}" id="gm-download">${esc(dlLabel)}</button>`
                : `<button type="button" class="btn sm primary" disabled title="该游戏暂未上传游戏包">${esc(dlLabel)}</button>`;
            $('gm-detail').innerHTML = `
                <div class="gm-hero">${videoUrl
                    ? `<video src="${esc(videoUrl)}" controls playsinline ${coverUrl ? `poster="${esc(coverUrl)}"` : ''}></video>`
                    : (coverUrl ? `<img src="${esc(coverUrl)}" alt="">` : '')}</div>
                <div class="gm-body">
                    <h1>${esc(name)}</h1>
                    <div class="gm-meta">${stars(score)}<span>${cnt} 条评论</span><span>${esc(ups)} 次下载</span><span>v${esc(version)}</span><span>上架于 ${timeText(time)}</span></div>
                    <div class="gm-desc">${esc(intro) || '暂无介绍'}</div>
                    <div class="gm-actions">${actions}</div>
                </div>`;
        } catch (e) {
            $('gm-detail').innerHTML = `<div class="empty">加载失败：${esc(e.message || e)}</div>`;
        }
    }

    // 下载游戏：/api/function/select/game 返回 downloadUrl 并让 upload_count +1，
    // 再用隐藏 <a> 触发 /api/function/download/game 流式下载真实游戏包
    async function downloadGame(gameId) {
        const gid = gameId || currentGameId;
        if (!gid) return;
        try {
            const r = await YT.api.get('/api/function/select/game', { gameId: gid });
            if (!ok(r)) { YT.toast((r && r.message) || '下载失败'); return; }
            const url = r.data && pick(r.data, 'downloadUrl', 'download_url');
            if (!url) { YT.toast('该游戏暂未上传游戏包'); return; }
            const a = document.createElement('a');
            a.href = url;
            a.download = '';
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            a.remove();
            YT.toast(r.message || '开始下载');
            // 刷新当前视图，让下载次数 +1 立刻显示
            if (currentGameId) await loadDetail(currentGameId);
            else await loadList();
        } catch (e) { YT.toast('下载失败：' + (e.message || e)); }
    }

    // 在线试玩：网页游戏（单文件 HTML）直接放进沙箱 iframe，由 /api/function/play/game 内联输出
    function startPlay() {
        if (!currentGameId) return;
        const hero = document.querySelector('#gm-detail .gm-hero');
        if (!hero) return;
        if (!hero.querySelector('.gm-player')) {
            const fr = document.createElement('iframe');
            fr.className = 'gm-player';
            fr.title = '在线试玩';
            fr.setAttribute('sandbox', 'allow-scripts allow-pointer-lock allow-modals allow-popups');
            fr.src = '/api/function/play/game?gameId=' + encodeURIComponent(currentGameId);
            hero.appendChild(fr);
            const close = document.createElement('button');
            close.type = 'button';
            close.className = 'gm-play-close';
            close.id = 'gm-play-close';
            close.textContent = '✕ 关闭试玩';
            hero.appendChild(close);
        }
        hero.classList.add('playing');
        const pbtn = document.querySelector('#gm-play');
        if (pbtn) pbtn.textContent = '▶ 正在试玩…';
    }
    function stopPlay() {
        const hero = document.querySelector('#gm-detail .gm-hero');
        if (!hero) return;
        hero.classList.remove('playing');
        const fr = hero.querySelector('.gm-player');
        if (fr) fr.remove();
        const close = hero.querySelector('.gm-play-close');
        if (close) close.remove();
        const pbtn = document.querySelector('#gm-play');
        if (pbtn) pbtn.textContent = '▶ 在线试玩';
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
    $('gm-detail').addEventListener('click', e => {
        if (e.target.closest('#gm-download')) downloadGame(currentGameId);
        else if (e.target.closest('#gm-play')) startPlay();
        else if (e.target.closest('#gm-play-close')) stopPlay();
    });
    // 榜单：查看更多 / 下载按钮 / 整行进详情
    $('gm-boards').addEventListener('click', e => {
        const more = e.target.closest('[data-more]');
        if (more) {
            const k = more.dataset.more;
            boardExpanded[k] = !boardExpanded[k];
            paintBoards();
            return;
        }
        const dl = e.target.closest('[data-dl]');
        if (dl) {
            e.stopPropagation();
            downloadGame(dl.dataset.dl);
            return;
        }
        const row = e.target.closest('.gm-rank-row');
        if (row) location.href = 'game.html?gameId=' + encodeURIComponent(row.dataset.id);
    });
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
