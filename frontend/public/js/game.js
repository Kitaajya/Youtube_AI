/* ===== 游戏中心：列表 / 详情 / 楼中楼评论 =====
 * 接口：
 *   GET  /api/game/select            已上架游戏列表
 *   GET  /api/game/info?gameId=      单个游戏详情
 *   GET  /api/game/comment/select    评论列表
 *   POST /api/game/comment/insert    发评论（commentId 由前端 YT.randId() 生成）
 *   POST /api/game/comment/delete    删评论
 *   POST /api/function/report/game?gameId=  举报游戏（触发 DeepSeek 异步审核源码）
 *   GET  /api/game/comment/select?gameId=&viewerId=  评论（带 like_count/my_liked）
 *   POST /api/game/comment/like?me=&commentId=      评论点赞切换
 *   POST /api/game/comment/report                    举报评论
 *   GET  /api/game/comment/my/reports                我举报过的评论
 *   POST /api/game/comment/check/reported            DeepSeek 审核被举报评论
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
    const reportedIds = new Set(); // 我已举报过的评论ID（页面加载时从服务端拉）

    // 评论点赞图标（画出来，不用 emoji）
    const cmtSvgLike = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10.5 12 4h1.6c.9 0 1.5.8 1.3 1.6L14 10h4.2a2 2 0 0 1 1.95 2.45l-1.3 5.5A2 2 0 0 1 16.9 19H7"/><path d="M7 10.5V19"/><path d="M4 10.5h3V19H4z"/></svg>';
    const cmtSvgLiked = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10.5 12 4h1.6c.9 0 1.5.8 1.3 1.6L14 10h4.2a2 2 0 0 1 1.95 2.45l-1.3 5.5A2 2 0 0 1 16.9 19H7"/><path d="M7 10.5V19" fill="none"/><path d="M4 10.5h3V19H4z"/></svg>';

    // 举报原因枚举（与后端 reason 字段一致，与视频评论区相同）
    const REPORT_REASONS = [
        { value: 'porn', label: '色情低俗', hint: '包含裸露、性暗示或低俗内容' },
        { value: 'abuse', label: '谩骂攻击', hint: '人身攻击、侮辱、歧视言论' },
        { value: 'ad', label: '垃圾广告', hint: '推广导流、售卖、诈骗链接' },
        { value: 'spam', label: '重复刷屏', hint: '无意义复读、大量灌水' },
        { value: 'illegal', label: '违法有害', hint: '涉恐涉暴、违法违规信息' },
        { value: 'other', label: '其他', hint: '以上都不符合，请在下方说明' }
    ];
    const REPORT_DETAIL_MAX = 500;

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
                    : '<span class="gm-rank-ph"><i class="gamepad-icon"></i></span>'}</div>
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
            // 举报游戏：普通登录用户可举报，DeepSeek 异步审核源码；本地记住已举报的游戏，避免重复提交
            const reported = isGameReported(gameId);
            const reportBtn = reported
                ? `<button type="button" class="btn sm" disabled title="你已举报过该游戏" style="opacity:.6;">✓ 已举报</button>`
                : `<button type="button" class="btn sm gm-report" id="gm-report" title="举报该游戏（将由 AI 审核源码）"><svg class="gm-report-ico" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M5 21V4m0 1c2-2 5 2 8 0s4 0 4 0v9s-1-2-4 0-6-2-8 0"/></svg>举报</button>`;
            $('gm-detail').innerHTML = `
                <div class="gm-hero">${videoUrl
                    ? `<video src="${esc(videoUrl)}" controls playsinline ${coverUrl ? `poster="${esc(coverUrl)}"` : ''}></video>`
                    : (coverUrl ? `<img src="${esc(coverUrl)}" alt="">` : '')}</div>
                <div class="gm-body">
                    <h1>${esc(name)}</h1>
                    <div class="gm-meta">${stars(score)}<span>${cnt} 条评论</span><span>${esc(ups)} 次下载</span><span>v${esc(version)}</span><span>上架于 ${timeText(time)}</span></div>
                    <div class="gm-desc">${esc(intro) || '暂无介绍'}</div>
                    <div class="gm-actions">${actions}${reportBtn}</div>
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

    // ---------- 举报游戏 ----------
    // 本地去重键：同一浏览器对同一游戏只提示一次"已举报"。真正的幂等由后端 report_game 主键保证。
    const REPORTED_KEY = 'yt_reported_games';
    function reportedGames() {
        try { return new Set(JSON.parse(localStorage.getItem(REPORTED_KEY) || '[]')); }
        catch (e) { return new Set(); }
    }
    function isGameReported(gid) { return reportedGames().has(String(gid)); }
    function markGameReported(gid) {
        const s = reportedGames();
        s.add(String(gid));
        try { localStorage.setItem(REPORTED_KEY, JSON.stringify([...s])); } catch (e) { /* 隐私模式下写不进去也不影响主流程 */ }
    }
    async function reportGame(gid) {
        if (!gid) return;
        if (!YT.requireLogin('登录后才能举报游戏')) return;
        if (isGameReported(gid)) { YT.toast('你已举报过该游戏'); return; }
        if (!confirm('确定举报该游戏吗？\n提交后系统会用 AI 审核游戏源码，若违规将被下架。')) return;
        const btn = $('gm-report');
        if (btn) btn.disabled = true;
        try {
            const r = await YT.api.post('/api/function/report/game', { gameId: gid });
            if (!ok(r)) { YT.toast((r && r.message) || '举报失败'); if (btn) btn.disabled = false; return; }
            markGameReported(gid);
            if (btn) { btn.textContent = '✓ 已举报'; btn.setAttribute('disabled', ''); btn.style.opacity = '.6'; btn.title = '你已举报过该游戏'; }
            YT.toast(r.message || '举报成功，已提交内容审核');
        } catch (e) {
            YT.toast('举报失败：' + (e.message || e));
            if (btn) btn.disabled = false;
        }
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
        const likeCount = Number(pick(c, 'like_count', 'likeCount') || 0);
        const myLiked = Number(pick(c, 'my_liked', 'myLiked') || 0) > 0;
        // 举报：非自己的评论才显示；已举报过显示"已举报"
        let reportOp = '';
        if (!isMine && uid) {
            reportOp = reportedIds.has(cid)
                ? `<span class="gm-reported" title="你已举报过这条评论">已举报</span>`
                : `<span data-act="report" data-cid="${esc(cid)}" data-name="${esc(name)}">举报</span>`;
        }
        return `<div class="gm-cmt" data-cid="${esc(cid)}">
            ${avatar(name, av, isReply ? 'sm' : '')}
            <div class="gm-cmt-main">
                <div class="gm-cmt-head"><span class="gm-cmt-author">${esc(name)}</span><span class="gm-cmt-time">${timeText(time)}</span>${YT.ipTag(c)}</div>
                <div class="gm-cmt-text">${esc(text)}</div>
                <div class="gm-cmt-ops">
                    <button type="button" class="gm-cmt-like${myLiked ? ' liked' : ''}" data-act="like" data-cid="${esc(cid)}" title="${myLiked ? '取消点赞' : '点赞'}">${myLiked ? cmtSvgLiked : cmtSvgLike}<span class="gm-cmt-like-n">${likeCount > 0 ? likeCount : ''}</span></button>
                    ${isReply ? '' : `<span data-act="reply" data-cid="${esc(cid)}" data-name="${esc(name)}">回复</span>`}
                    ${isMine ? `<span class="del" data-act="del" data-cid="${esc(cid)}">删除</span>` : ''}
                    ${reportOp}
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
        const me = YT.user();
        const viewerId = me ? me.userId : '';
        try {
            const [r, rep] = await Promise.all([
                YT.api.get('/api/game/comment/select', { gameId: currentGameId, viewerId }),
                me ? YT.api.get('/api/game/comment/my/reports', { userId: viewerId, gameId: currentGameId }) : Promise.resolve(null)
            ]);
            comments = ok(r) && Array.isArray(r.data) ? r.data : [];
            reportedIds.clear();
            if (rep && ok(rep) && Array.isArray(rep.data)) rep.data.forEach(id => reportedIds.add(String(id)));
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

    // ---------- 评论点赞 ----------
    async function toggleCommentLike(cid, btn) {
        if (!YT.requireLogin('登录后才能点赞')) return;
        if (btn.disabled) return;
        btn.disabled = true;
        try {
            const me = YT.user();
            const r = await YT.api.post('/api/game/comment/like', { me: me.userId, commentId: cid });
            if (!ok(r)) { YT.toast((r && r.message) || '操作失败'); btn.disabled = false; return; }
            const d = r.data || {};
            const liked = !!d.liked;
            const count = Number(d.count) || 0;
            btn.classList.toggle('liked', liked);
            btn.title = liked ? '取消点赞' : '点赞';
            btn.innerHTML = (liked ? cmtSvgLiked : cmtSvgLike) + `<span class="gm-cmt-like-n">${count > 0 ? count : ''}</span>`;
        } catch (e) {
            YT.toast('操作失败：' + (e.message || e));
            btn.disabled = false;
        }
    }

    // ---------- 举报评论弹层（复刻视频评论区） ----------
    const REPORT_CSS = `
.gm-report-mask{position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px;}
.gm-report-mask.closing{opacity:0;transition:opacity .18s;}
.gm-report-card{background:var(--surface);color:var(--text-primary);width:100%;max-width:420px;max-height:86vh;overflow:auto;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.28);}
.gm-report-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px 18px 10px;}
.gm-report-title{font-size:17px;font-weight:600;line-height:1.4;}
.gm-report-sub{font-size:12.5px;color:var(--text-secondary);margin-top:4px;word-break:break-all;}
.gm-report-x{flex:none;background:none;border:none;font-size:22px;line-height:1;color:var(--text-secondary);cursor:pointer;padding:2px 6px;border-radius:6px;}
.gm-report-x:hover{background:var(--surface-hover);color:var(--text-primary);}
.gm-report-body{padding:4px 18px 6px;}
.gm-report-opt{display:flex;gap:10px;align-items:flex-start;padding:10px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px;cursor:pointer;transition:background .15s,border-color .15s;}
.gm-report-opt:hover{background:var(--surface-hover);}
.gm-report-opt input{margin:3px 0 0;flex:none;cursor:pointer;}
.gm-report-opt.sel{border-color:var(--danger);background:var(--surface-2);}
.gm-report-opt-t{font-size:14px;font-weight:500;}
.gm-report-opt-h{font-size:12px;color:var(--text-secondary);margin-top:2px;}
.gm-report-detail{padding:2px 18px 4px;}
.gm-report-detail textarea{width:100%;box-sizing:border-box;min-height:72px;resize:vertical;padding:8px 10px;font:inherit;font-size:13.5px;color:var(--text-primary);background:var(--bg);border:1px solid var(--border);border-radius:8px;}
.gm-report-detail textarea:focus{outline:none;border-color:var(--text-tertiary);}
.gm-report-count{font-size:11.5px;color:var(--text-tertiary);text-align:right;margin-top:3px;}
.gm-report-foot{display:flex;gap:10px;justify-content:flex-end;padding:12px 18px 18px;}
.gm-report-btn{font:inherit;font-size:14px;padding:8px 18px;border-radius:20px;border:1px solid var(--border);background:none;color:var(--text-primary);cursor:pointer;}
.gm-report-btn:hover{background:var(--surface-hover);}
.gm-report-btn.go{border-color:var(--danger);background:var(--danger);color:#fff;}
.gm-report-btn.go:hover{background:var(--danger-hover);border-color:var(--danger-hover);}
.gm-report-btn[disabled]{opacity:.55;cursor:not-allowed;}`;
    function ensureReportCss() {
        if (document.getElementById('gm-report-style')) return;
        const st = document.createElement('style');
        st.id = 'gm-report-style';
        st.textContent = REPORT_CSS;
        document.head.appendChild(st);
    }

    function openReportModal(commentId, commenterName) {
        if (!YT.requireLogin('登录后才能举报')) return;
        if (reportedIds.has(String(commentId))) return YT.toast('你已经举报过这条评论了');
        ensureReportCss();
        const opts = REPORT_REASONS.map((r, i) => `
            <label class="gm-report-opt" data-value="${r.value}">
                <input type="radio" name="gm-report-reason" value="${r.value}"${i === 0 ? ' checked' : ''}>
                <span><span class="gm-report-opt-t">${r.label}</span><span class="gm-report-opt-h">${r.hint}</span></span>
            </label>`).join('');
        const mask = document.createElement('div');
        mask.className = 'gm-report-mask';
        mask.innerHTML = `
            <div class="gm-report-card" role="dialog" aria-modal="true" aria-labelledby="gm-report-title">
                <div class="gm-report-head">
                    <div><div class="gm-report-title" id="gm-report-title">举报评论</div>
                    <div class="gm-report-sub">被举报人：${esc(commenterName || '匿名用户')}</div></div>
                    <button class="gm-report-x" type="button" aria-label="关闭">&times;</button>
                </div>
                <div class="gm-report-body">${opts}</div>
                <div class="gm-report-detail">
                    <textarea maxlength="${REPORT_DETAIL_MAX}" placeholder="补充说明（选填，${REPORT_DETAIL_MAX} 字以内），描述具体问题有助于更快处理"></textarea>
                    <div class="gm-report-count">0/${REPORT_DETAIL_MAX}</div>
                </div>
                <div class="gm-report-foot">
                    <button class="gm-report-btn" data-act="cancel" type="button">取消</button>
                    <button class="gm-report-btn go" data-act="submit" type="button">提交举报</button>
                </div>
            </div>`;
        document.body.appendChild(mask);
        const card = mask.querySelector('.gm-report-card');
        const ta = mask.querySelector('textarea');
        const counter = mask.querySelector('.gm-report-count');
        const submitBtn = mask.querySelector('[data-act="submit"]');
        let closed = false;
        const close = () => {
            if (closed) return;
            closed = true;
            mask.classList.add('closing');
            document.removeEventListener('keydown', onKey);
            setTimeout(() => mask.remove(), 180);
        };
        function onKey(e) { if (e.key === 'Escape') close(); }
        document.addEventListener('keydown', onKey);
        mask.addEventListener('click', e => { if (e.target === mask) close(); });
        mask.querySelector('.gm-report-x').addEventListener('click', close);
        mask.querySelector('[data-act="cancel"]').addEventListener('click', close);
        mask.querySelectorAll('.gm-report-opt').forEach(lb => {
            const radio = lb.querySelector('input');
            lb.classList.toggle('sel', radio.checked);
            radio.addEventListener('change', () => {
                mask.querySelectorAll('.gm-report-opt').forEach(x => x.classList.toggle('sel', x.querySelector('input').checked));
            });
        });
        ta.addEventListener('input', () => {
            if (ta.value.length > REPORT_DETAIL_MAX) ta.value = ta.value.slice(0, REPORT_DETAIL_MAX);
            counter.textContent = `${ta.value.length}/${REPORT_DETAIL_MAX}`;
        });
        submitBtn.addEventListener('click', async () => {
            const checked = card.querySelector('input[name="gm-report-reason"]:checked');
            if (!checked) return YT.toast('请选择举报原因');
            const detail = ta.value.trim();
            if (detail.length > REPORT_DETAIL_MAX) return YT.toast(`补充说明不能超过 ${REPORT_DETAIL_MAX} 字`);
            submitBtn.disabled = true;
            submitBtn.textContent = '提交中…';
            try {
                const me = YT.user();
                const r = await YT.api.post('/api/game/comment/report', {
                    commentId, userId: me.userId, reason: checked.value, detail: detail || null
                });
                if (r && r.success) {
                    reportedIds.add(String(commentId));
                    YT.toast('举报已提交，AI 将自动审核该评论');
                    close();
                    paintComments();
                    // 立刻触发一次 AI 审核（违规评论会被删除），审核完刷新评论区
                    setTimeout(() => YT.api.post('/api/game/comment/check/reported')
                        .then(() => loadComments()).catch(() => {}), 800);
                } else {
                    submitBtn.disabled = false;
                    submitBtn.textContent = '提交举报';
                    YT.toast((r && r.message) || '举报失败，请稍后重试');
                    if (r && /重复举报/.test(String(r.message || ''))) {
                        reportedIds.add(String(commentId));
                        paintComments();
                        close();
                    }
                }
            } catch (e) {
                submitBtn.disabled = false;
                submitBtn.textContent = '提交举报';
                YT.toast('举报失败：' + (e.message || e));
            }
        });
    }

    // ---------- 事件绑定 ----------
    $('gm-back').addEventListener('click', () => { location.href = 'game.html'; });
    $('gm-detail').addEventListener('click', e => {
        if (e.target.closest('#gm-download')) downloadGame(currentGameId);
        else if (e.target.closest('#gm-play')) startPlay();
        else if (e.target.closest('#gm-play-close')) stopPlay();
        else if (e.target.closest('#gm-report')) reportGame(currentGameId);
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
        const act = el.dataset.act;
        if (act === 'reply') setReply(el.dataset.cid, el.dataset.name);
        else if (act === 'del') deleteComment(el.dataset.cid);
        else if (act === 'like') toggleCommentLike(el.dataset.cid, el);
        else if (act === 'report') openReportModal(el.dataset.cid, el.dataset.name);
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
