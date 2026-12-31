/* 播放页 */
(async function () {
    const id = new URLSearchParams(location.search).get('id');
    if (!id) { location.href = 'index.html'; return; }

    const $ = s => document.querySelector(s);
    let video = null;

    // 直接读取本地存储的当前用户 ID
    const currentUserId = localStorage.getItem('userId') || '';

    // ---------- 视频详情 ----------
    // 详情接口万一一直不返回，页面会永远停在 <h1>加载中…</h1>（你截图里那个状态），
    // 所以这里加个超时兜底，至少把失败原因显示出来，不用靠 F12 猜。
    const withTimeout = (p, ms) => Promise.race([
        p,
        new Promise((_, reject) => setTimeout(() => reject(new Error(`${Math.round(ms / 1000)} 秒未响应`)), ms))
    ]);

    let loadError = '';
    try {
        // 带上 viewerId：如果 UP 主在这个视频下屏蔽了我，后端返回空数组，下面会提示不可见
        const res = await withTimeout(
            YT.api.get('/api/video/select/video/single/infor', { id, viewerId: currentUserId }),
            15000
        );
        video = (res && Array.isArray(res.data) ? res.data[0] : null) || null;
    } catch (e) {
        loadError = (e && e.message) || '未知错误';
        YT.toast('详情加载失败：' + loadError);
    }

    if (!video) {
        // 把"接口挂了/超时"和"视频真被删了"分开提示，否则后端一挂就显示成视频被删
        $('#w-title').textContent = loadError ? `视频加载失败（${loadError}）` : '视频不存在或已被删除';
        $('#w-stats').textContent = loadError ? '请确认后端已启动、网络正常，然后刷新重试' : '';
        return;
    }

    const title  = String(YT.pick(video, 'title'));
    const upName = String(YT.pick(video, 'uploader') || YT.pick(video, 'user_id'));
    const upId   = String(YT.pick(video, 'user_id'));

    // ⚠️ 注意：item() 内部又声明了一个局部 const isMine（那里表示"这条评论是我发的"），
    // 会把模块级的 isMine 遮蔽掉。屏蔽按钮要的是"我是这个视频的 UP 主"，
    // 所以这里另起一个不冲突的名字，避免在 item()/opBtns() 里拿到错误的值。
    const isUpOwner = !!currentUserId && currentUserId === upId;

    // ---------- 会员专享视频（必须放在 upId / upName / isUpOwner 声明之后） ----------
    // 原来这段写在文件最上面（第 23 行），而 upId、upName、isUpOwner 要到第 70+ 行才声明。
    // const 有"暂时性死区"：只要这条视频是会员专享（is_vip_only=1），
    // 判断 !isUpOwner 的瞬间就会抛
    //   ReferenceError: Cannot access 'isUpOwner' before initialization
    // 整个播放页脚本当场中断 —— 标题永远停在"加载中…"、播放器全黑、评论区/推荐全不出来。
    const isVipOnly = Number(YT.pick(video, 'is_vip_only') || 0) === 1;
    let isVipMember = false;

    // 如果是 VIP 视频，且不是本人，去查一下会员状态
    if (isVipOnly && !isUpOwner && currentUserId) {
        try {
            const vipRes = await YT.api.get('/api/user/check/youtuber/vip', { myUserId: currentUserId, youtuberId: upId });
            if (vipRes && vipRes.success) isVipMember = true;
        } catch (e) { console.log('查询会员状态失败', e); }
    }

    // 拦截：无权限则屏蔽播放器
    if (isVipOnly && !isUpOwner && !isVipMember) {
        $('#w-title').textContent = '该视频为 UP 主会员专享';
        $('#w-stats').textContent = '开通该 UP 主的专属会员后即可观看';

        document.getElementById('player').style.display = 'none';
        const fallback = document.getElementById('fallback');
        fallback.style.display = 'flex';
        fallback.innerHTML = `
        <div style="text-align:center; padding: 40px;">
            <h3 style="margin-bottom:8px;">这是一个会员专属视频</h3>
            <p style="color:var(--text-secondary);margin-bottom:16px;">加入 <b>${YT.esc(upName)}</b> 的会员，即刻解锁观看。</p>
            <button class="btn red" id="btn-join-vip" style="height:40px;border-radius:20px;padding:0 24px;">加入会员</button>
        </div>
    `;

        document.getElementById('btn-join-vip').onclick = async () => {
            if (!YT.requireLogin()) return;
            if (!confirm(`确定要加入 ${upName} 的专属会员吗？`)) return;
            try {
                const r = await YT.api.post('/api/user/join/youtuber/video/vip', { myUserId: currentUserId, youtuberId: upId });
                if (r.success) {
                    YT.toast('加入成功！正在刷新...');
                    setTimeout(() => location.reload(), 1000);
                } else {
                    YT.toast(r.message || '加入失败');
                }
            } catch (e) {
                YT.toast('网络错误：' + e.message);
            }
        };
        return; // 关键：阻断后续所有播放计数、评论加载、推荐加载逻辑
    }

    // 我是 UP 主时，先把自己在这个视频下屏蔽过的人拉下来（按 videoId 过滤，只针对本视频）：
    // 1) 评论按钮才能正确渲染成"已屏蔽" 2) 支持在评论区就地解除屏蔽
    // 用 shieldReady 保证 loadComments 首次渲染前它已经就绪，否则会出现按钮状态闪烁/错位。
    // 这块必须声明得很靠前：上面 runSilentAudit 的 2 秒定时器里也会调 loadComments()，
    // 而 loadComments 里有 `await shieldReady`——const 存在暂时性死区，声明晚了会抛 ReferenceError。
    const shieldedIds = new Set();
    const shieldReady = isUpOwner
        ? YT.api.get('/api/video/select/my/obscured/user', { upId: currentUserId, videoId: id })
            .then(r => {
                ((r && r.data) || []).forEach(u => {
                    const uid = String(YT.pick(u, 'user_id'));
                    if (uid) shieldedIds.add(uid);
                });
            })
            .catch(() => { /* 拉不到就当没屏蔽过，不影响正常看评论 */ })
        : Promise.resolve();

    // 禁言名单（user_block 表，按 UP 主整体生效，不区分视频）。
    // 这个 Set 以前压根没声明：UP 主一打开评论区，opBtns() 里的
    // blockedCommentIds.has(...) 就抛 ReferenceError，整条评论渲染直接中断。
    const blockedCommentIds = new Set();
    const banReady = isUpOwner
        ? YT.api.get('/api/video/select/my/blocked/users', { upId: currentUserId })
            .then(r => {
                ((r && r.data) || []).forEach(u => {
                    const uid = String(YT.pick(u, 'blocked_user_id', 'blockedUserId'));
                    if (uid) blockedCommentIds.add(uid);
                });
            })
            .catch(() => { /* 拉不到就当没禁言过 */ })
        : Promise.resolve();

    document.title = title + ' - YouTube';
    $('#w-title').textContent = title;
    $('#w-stats').textContent = `${YT.fmtNum(YT.pick(video, 'view_count'))} 次观看 · ${YT.fmtFull(YT.pick(video, 'create_time'))}`;
    $('#w-up-name').textContent = upName;
    $('#w-up-id').textContent = 'ID: ' + upId;

    // ---------- UP 主信息：视频下方一条 + 右栏作者卡，两处共用同一份数据 ----------
    const upAvatar = String(YT.pick(video, 'uploader_avatar', 'uploaderAvatar') || '');
    function paintUpAvatar(el) {
        if (!el) return;
        el.innerHTML = upAvatar
            ? `<span class="av-fb">${YT.esc(upName.slice(0, 1).toUpperCase())}</span><img src="${YT.esc(YT.mediaUrl(upAvatar))}" alt="" loading="lazy">`
            : YT.esc(upName.slice(0, 1).toUpperCase());
    }
    paintUpAvatar($('#w-up-av'));
    paintUpAvatar($('#upc-av'));

    const goChannel = () => {
        if (!upId) return;
        location.href = 'profile.html?userId=' + encodeURIComponent(upId) + '&name=' + encodeURIComponent(upName);
    };
    const goPM = e => {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        if (!upId) return;
        location.href = 'message.html?peer=' + encodeURIComponent(upId) + '&name=' + encodeURIComponent(upName);
    };

    $('#w-up').style.cursor = 'pointer';
    $('#w-up').title = '查看 ' + upName + ' 的频道';
    $('#w-up').onclick = goChannel;

    // 右栏作者卡（B 站式）：昵称 + 头像可点进频道，简介没有就留一句兜底。
    // #up-card 是 watch.html 新加的结构，如果浏览器还在用缓存里的旧版 HTML，
    // 这里取不到节点就整段跳过 —— 不能让下面的点赞/评论脚本跟着断掉。
    if ($('#up-card')) {
        $('#upc-name').textContent = upName || upId || '';
        $('#upc-name').style.cursor = 'pointer';
        $('#upc-name').onclick = goChannel;
        $('#upc-av').style.cursor = 'pointer';
        $('#upc-av').onclick = goChannel;
        $('#upc-sign').textContent = 'TA 还没有填写简介';
        if (upId) {
            // 简介走 /api/user/info（它已返回 signature），拿不到就保留兜底文案
            YT.api.get('/api/user/info', { userId: upId })
                .then(r => {
                    const sign = String(YT.pick((r && r.data) || {}, 'signature') || '').trim();
                    const el = $('#upc-sign');
                    if (sign && el) el.textContent = sign;
                })
                .catch(() => { });
        }
    }

    if (currentUserId && upId && currentUserId !== upId) {
        const pmBtn = $('#w-pm');
        pmBtn.style.display = '';
        pmBtn.onclick = goPM;
        const pmCard = $('#upc-pm');
        if (pmCard) {
            pmCard.style.display = '';
            pmCard.onclick = goPM;
        }
    }

    /**
     * deepseek自动审查评论
     *
     *
     * **/

        // =========================================================
        //静默自动审查违规评论（全站触发，不区分是否本人视频）
        // =========================================================
        // 浏览器空闲时才发起请求，不抢视频加载的带宽和主线程资源
    const runSilentAudit = () => {
            console.log("【静默审查】开始检测视频ID:", id);
            YT.api.post('/api/video/delete/auto/prohibited/comment', {
                videoId: id,
                //升级成不用作者本人，DeepSeek就能杀死违规评论
               // userId: currentUserId || 'system' // 如果没登录，随便传个占位符防报错
            }).then(r => {
                if (r.success) {
                    console.log("【静默审查】结果：", r.data);
                    // 如果 AI 真的删除了评论（返回内容里包含删除了X条），才悄悄刷新评论区
                    if (r.data && (r.data.includes("删除") && !r.data.includes("共 0 行"))) {
                        console.log("【静默审查】发现违规并删除，刷新评论区...");
                        loadComments();
                    }
                } else {
                    // 比如权限不足，或者没有评论，不用管
                    console.log("【静默审查】跳过：", r.message);
                }
            }).catch(e => console.warn("【静默审查】请求失败", e));
        };

    // 延迟 2 秒执行，确保视频和页面完全加载完毕
    setTimeout(() => {
        if (window.requestIdleCallback) {
            window.requestIdleCallback(() => runSilentAudit(), { timeout: 3000 });
        } else {
            runSilentAudit(); // 兼容老浏览器
        }
    }, 2000);
    // =========================================================

    // =========================================================
    // 后台触发一次「被举报评论」的 AI 审核
    // ---------------------------------------------------------
    // 后端 POST /api/video/check/reported/comments 负责拉 status=0 的举报 → 送 DeepSeek →
    // 违规的删评论、其余驳回。这个接口目前没有定时任务，需要有人调一次，否则举报会一直挂着。
    // 这里跟上面的静默审查一样，在页面空闲时兜底触发；为了不把本地大模型打爆，
    // 同一个浏览器 10 分钟内只触发一次（时间戳存 localStorage）。
    // =========================================================
    const REPORT_AUDIT_KEY = 'yt_report_audit_at';
    const REPORT_AUDIT_GAP = 10 * 60 * 1000;
    function runReportedAudit(force) {
        if (!currentUserId) return;                       // 没登录就别触发，省得白发请求
        let last = 0;
        try { last = Number(localStorage.getItem(REPORT_AUDIT_KEY) || 0); } catch (e) { }
        // force=true 用于"用户刚提交举报"，这时候必须马上送审，不能等 10 分钟节流；
        // 否则只有"我自己还有待处理举报"时才触发，避免每个路人都在调本地大模型
        if (!force) {
            if (!myPendingReports) return;
            if (Date.now() - last < REPORT_AUDIT_GAP) return;
        }
        try { localStorage.setItem(REPORT_AUDIT_KEY, String(Date.now())); } catch (e) { }
        YT.api.post('/api/video/check/reported/comments').then(r => {
            // 注意：后端是 Result.success("审核完毕：…") 单参调用 → 摘要文本在 data 里，
            // message 只会是默认的"操作成功"，所以两个都兜一下
            const msg = String((r && (r.data || r.message)) || '');
            console.log('【举报审核】', msg);
            // 返回形如"审核完毕：待审 N 条，判定违规 M 条并已删除…"，只有真删了评论才提示 + 刷新
            if (r && r.success && /判定违规 [1-9]/.test(msg)) {
                YT.toast('有被举报的违规评论已被 AI 删除');
                loadComments();
            }
        }).catch(e => console.warn('【举报审核】请求失败', e));
    }
    setTimeout(() => {
        if (window.requestIdleCallback) {
            window.requestIdleCallback(() => runReportedAudit(), { timeout: 4000 });
        } else {
            runReportedAudit();
        }
    }, 4000);
    // =========================================================

    // ---------- 关注模块 ----------
    // 两处入口：视频下方的小按钮 + 右栏作者卡里的整宽按钮。
    // 两边共用 following/fansCount 一份状态，paintFollow 一次刷两处，避免出现
    // "下面显示已关注、右栏还显示 + 关注" 的错位。
    const followBtn = $('#btn-follow'), fansEl = $('#w-up-fans'), upcFollow = $('#upc-follow');
    let following = false, fansCount = 0, followBusy = false;
    function paintFollow() {
        followBtn.classList.toggle('light', following);
        followBtn.innerHTML = following ? '已关注' : '关注';
        followBtn.disabled = followBusy;
        fansEl.textContent = fansCount > 0 ? `${YT.fmtNum(fansCount)} 位粉丝` : '';
        if (upcFollow) {
            const fc = fansCount > 0 ? `<span class="fc">${YT.fmtNum(fansCount)}</span>` : '';
            upcFollow.classList.toggle('on', following);
            upcFollow.disabled = followBusy;
            upcFollow.innerHTML = following ? '已关注' + fc : '<span class="plus">+</span> 关注' + fc;
        }
    }
    if (currentUserId && upId && currentUserId !== upId) {
        followBtn.style.display = '';
        if (upcFollow) upcFollow.style.display = '';
        paintFollow();
    }
    YT.api.get('/api/user/select/me/fans', { me: upId })
        .then(r => {
            const fans = (r && r.data) || [];
            fansCount = fans.length;
            following = !!(currentUserId && fans.some(f => String(YT.pick(f, 'user_id')) === currentUserId));
            paintFollow();
        }).catch(() => { });

    async function toggleFollow() {
        if (followBusy) return;
        followBusy = true; paintFollow();
        const wasFollowing = following;
        try {
            const url = wasFollowing ? '/api/user/unfollow' : '/api/user/follow';
            const res = await YT.api.post(url, { me: currentUserId, upId: upId });
            if (res.success) {
                following = !wasFollowing;
                fansCount = Math.max(0, fansCount + (following ? 1 : -1));
                YT.toast(res.message || (wasFollowing ? '已取关' : '关注成功'));
            } else YT.toast(res.message || '操作失败，请重试');
        } catch (err) {
            YT.toast('请求失败：' + err.message);
        } finally {
            followBusy = false; paintFollow();
        }
    }
    if (currentUserId && upId && currentUserId !== upId) {
        followBtn.onclick = e => { e.stopPropagation(); toggleFollow(); };
        if (upcFollow) upcFollow.onclick = e => { e.stopPropagation(); toggleFollow(); };
    }

    $('#w-desc').innerHTML = `<b>视频文件路径：</b>${YT.esc(YT.pick(video, 'video_path'))}<br>
        <b>视频 ID：</b>${YT.esc(id)}　<b>点赞数：</b>${YT.esc(YT.pick(video, 'like_count') || 0)}`;

    // ---------- 播放计数 ----------
    YT.api.post('/api/video/add/view', { id })
        .then(r => {
            if (!r.success) return;
            const v = Number(r.data && r.data.view_count);
            if (Number.isFinite(v)) {
                $('#w-stats').textContent = `${YT.fmtNum(v)} 次观看 · ${YT.fmtFull(YT.pick(video, 'create_time'))}`;
            }
        }).catch(() => { });

    // ---------- 观看历史 ----------
    // 之前只有 Shorts 页在写历史，播放页只加播放量，导致首页「未观看」筛不掉长视频。
    // watch_history 主键是 (user_id, video_id)，重复看只会刷新 watch_time，不会产生重复行。
    if (currentUserId) {
        YT.api.post('/api/video/insert/history', { userId: currentUserId, videoId: id }).catch(() => { });
    }

    const isMine = currentUserId && currentUserId === upId;
    if (isMine) { $('#w-more-wrap').style.display = ''; }

    // ---------- 播放器 ----------
    let path = String(YT.pick(video, 'video_path'));
    if (!path) {
        try {
            const r = await YT.api.get('/api/video/select/path', { id, viewerId: currentUserId });
            path = String((r.data || [])[0]?.video_path || (r.data || [])[0]?.videoPath || '');
        } catch (e) { }
    }
    const fb = $('#fallback'), player = $('#player');
    function showFallback(msg) {
        player.style.display = 'none';
        fb.style.display = 'flex';
        fb.innerHTML = msg;
    }
    if (!path) {
        showFallback('该视频没有登记文件路径，无法播放');
    } else {
        const url = YT.mediaUrl(path);
        player.src = url;
        player.style.display = 'block';
        fb.style.display = 'none';
        player.addEventListener('error', () => {
            showFallback(`浏览器取不到这个文件<br><span style="font-size:12px;">服务器已把视频目录挂到 <b>/videos/</b> 网址下，请检查文件是否在目录中。</span>`);
        });
    }

    // ---------- 侧栏推荐 ----------
    try {
        const r = await YT.api.get('/api/video/select/videos/upinfor', { viewerId: currentUserId });
        const list = (r.data || []).filter(v => String(YT.pick(v, 'id')) !== String(id)).slice(0, 12);
        // 旧版 HTML 里没有 #side-list，退回直接写 #side
        const sideBox = $('#side-list') || $('#side');
        sideBox.innerHTML = list.map(v => `
            <div class="card" onclick="location.href='watch.html?id=${encodeURIComponent(YT.pick(v, 'id'))}'">
                ${YT.thumb(v)}
                <div class="txt">
                    <div class="title">${YT.esc(YT.pick(v, 'title'))}</div>
                    <div class="sub" style="display:flex; align-items:center; gap:6px;">
                        ${YT.avatarHtml(YT.pick(v, 'uploader') || '', YT.pick(v, 'uploader_avatar', 'uploaderAvatar'), 'xs')}
                        <span>${YT.esc(YT.pick(v, 'uploader') || '')}</span>
                    </div>
                    <div class="sub">${YT.fmtNum(YT.pick(v, 'view_count'))} 次观看</div>
                </div>
            </div>`).join('') || '<div class="empty" style="padding:20px;">暂无其他视频</div>';
    } catch (e) { }

    // ---------- 视频点赞 ----------
    const likeBtn = $('#btn-like'), likeIc = $('#like-ic'), likeNum = $('#like-num');

    const svgLike = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10.5 12 4h1.6c.9 0 1.5.8 1.3 1.6L14 10h4.2a2 2 0 0 1 1.95 2.45l-1.3 5.5A2 2 0 0 1 16.9 19H7"/><path d="M7 10.5V19"/><path d="M4 10.5h3V19H4z"/></svg>';
    const svgLiked = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10.5 12 4h1.6c.9 0 1.5.8 1.3 1.6L14 10h4.2a2 2 0 0 1 1.95 2.45l-1.3 5.5A2 2 0 0 1 16.9 19H7"/><path d="M7 10.5V19" fill="none"/><path d="M4 10.5h3V19H4z"/></svg>';

    // 强制转换 1/0/"true"
    function normalizeLiked(v) {
        if (typeof v === 'boolean') return v;
        if (typeof v === 'number') return v !== 0;
        if (typeof v === 'string') {
            const s = v.trim().toLowerCase();
            if (['true', '1', 'yes', 'y'].includes(s)) return true;
        }
        return false;
    }

    function forceRenderVideoLike(isLiked, count) {
        if (!likeBtn) return;
        likeBtn.setAttribute('aria-pressed', isLiked ? 'true' : 'false');
        // 移除原本的 .light 写法，直接用属性控制样式即可
        // likeBtn.classList.toggle('light', isLiked);

        if (likeIc) likeIc.innerHTML = isLiked ? svgLiked : svgLike;
        if (likeNum) {
            const n = Number(count) || 0;
            likeNum.textContent = n > 0 ? YT.fmtNum(n) : '0';
        }
    }

    // 初始渲染
    forceRenderVideoLike(normalizeLiked(video.liked), Number(YT.pick(video, 'like_count')) || 0);

    // 如果登录了，查真实状态
    if (currentUserId) {
        YT.api.get('/api/video/select/like/count', { id, userId: currentUserId })
            .then(r => {
                if (r.success && r.data) {
                    forceRenderVideoLike(normalizeLiked(r.data.liked), Number(r.data.like_count));
                }
            }).catch(e => console.log('查询点赞状态失败', e));
    }

    if (likeBtn) {
        let busy = false;
        likeBtn.onclick = async () => {
            if (!YT.requireLogin() || busy) return;
            busy = true;
            likeBtn.disabled = true;
            const isNowLiked = likeBtn.getAttribute('aria-pressed') === 'true';
            try {
                const url = isNowLiked ? '/api/video/cancel/like' : '/api/video/add/like';
                const r = await YT.api.post(url, { id, userId: currentUserId });
                if (r.success && r.data) {
                    forceRenderVideoLike(normalizeLiked(r.data.liked), Number(r.data.like_count));
                    YT.toast(normalizeLiked(r.data.liked) ? '已点赞' : '已取消');
                } else {
                    YT.toast(r.message || '操作失败，请重试');
                }
            } catch (e) {
                YT.toast('操作失败：' + (e.message || '网络异常'));
            } finally {
                busy = false;
                likeBtn.disabled = false;
            }
        };
    }

    // ---------- 油币投币 ----------
    const boostBtn = $('#btn-boost');
    const boostPop = $('#boost-pop');
    const boostNum = $('#boost-num');
    const boostBalance = $('#boost-balance');
    let boostInfo = null;

    function paintBoost(info) {
        boostInfo = info;
        boostNum.textContent = info && info.video_boost ? YT.fmtNum(info.video_boost) : '0';
        if (currentUserId) {
            boostBalance.textContent = `余额 ${info ? info.balance : 0} 枚 · 已投 ${info ? info.my_boost : 0} 枚`;
            const left = info ? Math.max(0, info.max_per_video - info.my_boost) : 3;
            boostPop.querySelectorAll('[data-q]').forEach(b => { b.disabled = left <= 0 || Number(b.dataset.q) > left; });
            boostBtn.title = left > 0 ? `投油币支持 UP 主（还可投 ${left} 枚）` : '这个视频你已经投满 3 枚了';
        } else {
            boostBalance.textContent = '登录后查看余额';
        }
    }

    async function loadBoostInfo() {
        try {
            const r = await YT.api.get('/api/video/boost/info', { videoId: id, userId: currentUserId });
            if (r.success && r.data) paintBoost(r.data);
        } catch (e) { console.log('查询投币信息失败', e); }
    }
    if (currentUserId) loadBoostInfo();

    if (boostBtn) {
        boostBtn.onclick = e => {
            e.stopPropagation();
            if (!YT.requireLogin()) return;
            boostPop.hidden = !boostPop.hidden;
            if (!boostPop.hidden) loadBoostInfo();
        };
    }
    document.addEventListener('click', e => {
        if (boostPop && !boostPop.hidden && !boostPop.contains(e.target) && e.target !== boostBtn) boostPop.hidden = true;
    });
    if (boostPop) {
        boostPop.addEventListener('click', async e => {
            const b = e.target.closest('[data-q]');
            if (!b || b.disabled) return;
            b.disabled = true;
            try {
                const r = await YT.api.post('/api/video/boost', {
                    videoId: id, userId: currentUserId, quantity: Number(b.dataset.q)
                });
                if (r.success && r.data) {
                    paintBoost(r.data);
                    boostPop.hidden = true;
                    YT.toast(`投币成功，投出 ${r.data.quantity} 枚油币，余额 ${r.data.balance} 枚`);
                } else {
                    YT.toast((r && r.message) || '投币失败，请重试');
                    await loadBoostInfo();
                }
            } catch (err) {
                YT.toast('投币失败：' + (err.message || '网络异常'));
            } finally {
                b.disabled = false;
            }
        });
    }

    // ---------- 收藏 ----------
    const favBtn = $('#btn-fav');
    if (currentUserId) favBtn.style.display = '';

    let favModal = null;
    let favPublic = true;
    function paintVis(btn) {
        if (!btn) return;
        btn.classList.toggle('private', !favPublic);
        btn.innerHTML = favPublic ? '&#127760; 公开' : '&#128274; 私密';
        btn.title = favPublic ? '当前公开，点击改为仅自己可见' : '当前私密，点击改为公开';
    }
    function buildFavModal() {
        const el = document.createElement('div');
        el.className = 'fav-modal';
        el.innerHTML = `
            <div class="fav-mask"></div>
            <div class="fav-box">
                <div class="fav-head">收藏到</div>
                <div class="fav-list" id="fav-list"><div class="w-stats">加载中…</div></div>
                <div class="fav-new">
                    <input type="text" id="fav-name" maxlength="100" placeholder="新建收藏夹名称">
                    <button class="btn sm fav-vis" id="fav-vis" type="button"></button>
                    <button class="btn sm primary" id="fav-create">创建</button>
                </div>
                <button class="btn sm fav-close" id="fav-close">关闭</button>
            </div>`;
        document.body.appendChild(el);
        el.querySelector('.fav-mask').addEventListener('click', closeFav);
        el.querySelector('#fav-close').addEventListener('click', closeFav);
        el.querySelector('#fav-create').addEventListener('click', createPlaylist);
        el.querySelector('#fav-name').addEventListener('keydown', e => { if (e.key === 'Enter') createPlaylist(); });
        const visBtn = el.querySelector('#fav-vis');
        paintVis(visBtn);
        visBtn.addEventListener('click', () => { favPublic = !favPublic; paintVis(visBtn); });
        el.querySelector('#fav-list').addEventListener('click', e => {
            const item = e.target.closest('.fav-item');
            if (item) toggleFav(item);
        });
        return el;
    }
    async function openFav() {
        if (!favModal) favModal = buildFavModal();
        favModal.style.display = '';
        paintVis(favModal.querySelector('#fav-vis'));
        await renderFavList();
    }
    function closeFav() { if (favModal) favModal.style.display = 'none'; }

    async function renderFavList() {
        const box = favModal.querySelector('#fav-list');
        box.innerHTML = '<div class="w-stats">加载中…</div>';
        try {
            const r = await YT.api.get('/api/video/select/like/format', { owner: currentUserId, viewer: currentUserId, videoId: id });
            const rows = r.data || [];
            if (!rows.length) { box.innerHTML = '<div class="w-stats">还没有收藏夹，先创建一个</div>'; return; }
            box.innerHTML = rows.map(p => {
                const pid = String(YT.pick(p, 'playlist_id'));
                const inList = Number(YT.pick(p, 'in_list') || 0) > 0;
                return `
                <div class="fav-item ${inList ? 'on' : ''}" data-pid="${YT.esc(pid)}">
                    <span class="fi-check">${inList ? '✓' : ''}</span>
                    <span class="fi-name">${YT.esc(YT.pick(p, 'name'))}</span>
                    <span class="w-stats">${YT.fmtNum(YT.pick(p, 'video_count') || 0)} 个视频${Number(YT.pick(p, 'is_public') || 0) ? '' : ' · 私密'}</span>
                </div>`;
            }).join('');
        } catch (e) {
            box.innerHTML = `<div class="w-stats">加载失败：${YT.esc(e.message)}</div>`;
        }
    }

    async function toggleFav(item) {
        const pid = item.dataset.pid;
        const wasOn = item.classList.contains('on');
        item.style.opacity = '.5';
        try {
            const r = wasOn
                ? await YT.api.del('/api/video/remove/from/like', { pList: pid, videoId: id })
                : await YT.api.post('/api/video/add/to/like', { pList: pid, videoId: id, userId: currentUserId });
            if (r.success) {
                item.classList.toggle('on', !wasOn);
                item.querySelector('.fi-check').textContent = wasOn ? '' : '✓';
                const cntEl = item.querySelector('.w-stats');
                const m = cntEl.textContent.match(/^([\d.]+万?) 个视频/);
                if (m) {
                    const raw = m[1].endsWith('万') ? parseFloat(m[1]) * 10000 : Number(m[1]);
                    const n = Math.max(0, raw + (wasOn ? -1 : 1));
                    cntEl.textContent = cntEl.textContent.replace(m[1] + ' 个视频', YT.fmtNum(n) + ' 个视频');
                }
            } else YT.toast(r.message || '操作失败');
        } catch (e) {
            YT.toast('请求失败：' + e.message);
        } finally {
            item.style.opacity = '';
        }
    }

    async function createPlaylist() {
        const input = favModal.querySelector('#fav-name');
        const name = input.value.trim();
        if (!name) { YT.toast('收藏夹名称不能为空'); return; }
        input.value = '';
        try {
            const r = await YT.api.post('/api/video/create/like/format', {
                pList: YT.randId(), userId: currentUserId, name, description: '',
                isPublic: favPublic ? 1 : 0,
            });
            if (r.success) { YT.toast(`已创建：${name}（${favPublic ? '公开' : '私密'}）`); await renderFavList(); }
            else YT.toast(r.message || '创建失败');
        } catch (e) { YT.toast('请求失败：' + e.message); }
    }

    favBtn.onclick = () => { if (YT.requireLogin()) openFav(); };

    // ---------- 作者三点菜单：隐私设置 ----------
    const moreWrap = $('#w-more-wrap'), morePop = $('#w-more-pop'), moreBtn = $('#btn-more');
    const privateBtn = $('#btn-private'), privBadge = $('#w-priv-badge');
    function closeMore() { moreWrap.classList.remove('open'); }
    function paintPrivacy() {
        const priv = YT.isPrivateVideo(id);
        privateBtn.textContent = priv ? '已设为仅自己可见' : '设为仅自己可见';
        privateBtn.disabled = priv;
        privBadge.style.display = priv ? 'inline-flex' : 'none';
    }
    if (moreBtn) {
        paintPrivacy();
        moreBtn.addEventListener('click', e => {
            e.stopPropagation();
            moreWrap.classList.toggle('open');
        });
        morePop.addEventListener('click', e => e.stopPropagation());
        document.addEventListener('click', closeMore);
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMore(); });

        privateBtn.addEventListener('click', async () => {
            if (privateBtn.disabled) return;
            privateBtn.disabled = true;
            try {
                const r = await YT.api.post('/api/video/set/video/private', {
                    videoId: id, userId: currentUserId
                });
                if (r.success) {
                    YT.markPrivateVideo(id);
                    paintPrivacy();
                    YT.toast(r.message && r.message.includes('重复')
                        ? '该视频已是仅自己可见'
                        : '已设为仅自己可见，其他用户将无法看到');
                    closeMore();
                } else {
                    YT.toast(r.message || '设置失败');
                }
            } catch (e) {
                YT.toast('请求失败：' + e.message);
            } finally {
                paintPrivacy();
            }
        });
    }

    // 作者三点菜单：把已有视频移入 YouTube Kids（Mapper.setKidsOnKnownVideo）
    const kidsBtn = $('#btn-kids');
    if (kidsBtn) {
        kidsBtn.addEventListener('click', async () => {
            if (kidsBtn.disabled) return;
            kidsBtn.disabled = true;
            try {
                const r = await YT.api.post('/api/kids/video/set', {
                    videoId: id, userId: currentUserId
                });
                if (r.success) {
                    kidsBtn.textContent = '已设为儿童视频';
                    YT.toast('已设为儿童视频，该视频将从主站移入 YouTube Kids');
                    closeMore();
                } else {
                    YT.toast(r.message || '设置失败');
                    kidsBtn.disabled = false;
                }
            } catch (e) {
                YT.toast('请求失败：' + e.message);
                kidsBtn.disabled = false;
            }
        });
    }

    // ---------- 自己视频操作 ----------
    $('#btn-edit').onclick = async () => {
        const t = prompt('输入新的视频标题：', title);
        if (t === null || !t.trim()) return;
        const r = await YT.api.post('/api/video/edit/title', { newTitle: t.trim(), id, userId: currentUserId });
        if (r.success) { YT.toast('标题已修改'); setTimeout(() => location.reload(), 700); }
        else YT.toast(r.message || '修改失败');
    };
    $('#btn-del').onclick = async () => {
        if (!confirm('确定删除这个视频吗？评论会一并删除，且不可恢复。')) return;
        const r = await YT.api.del('/api/video/delete/videos', { id, userId: currentUserId });
        if (r.success) { YT.toast('已删除'); setTimeout(() => location.href = 'profile.html', 800); }
        else YT.toast(r.message || '删除失败');
    };

    // ---------- 评论区 ----------
    if (currentUserId) {
        // 评论框里"我"的头像：有就显示图片，没有才用首字母
        const myAv = YT.myAvatar();
        $('#me-av1').innerHTML = myAv
            ? `<span class="av-fb">${YT.esc((localStorage.getItem('nickname') || currentUserId).slice(0, 1).toUpperCase())}</span><img src="${YT.esc(YT.mediaUrl(myAv))}" alt="" loading="lazy">`
            : YT.esc((localStorage.getItem('nickname') || currentUserId).slice(0, 1).toUpperCase());
    } else {
        $('#me-av1').textContent = '\uD83D\uDD12';
        $('#me-av1').style.filter = 'grayscale(1)';
        $('#me-av1').style.opacity = '.6';
        const ta = $('#root-content');
        ta.readOnly = true;
        ta.placeholder = '登录后即可发表评论…';
        $('#root-cancel').style.display = 'none';
    }

    const list = $('#c-list');

    const cmtSvgLike = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10.5 12 4h1.6c.9 0 1.5.8 1.3 1.6L14 10h4.2a2 2 0 0 1 1.95 2.45l-1.3 5.5A2 2 0 0 1 16.9 19H7"/><path d="M7 10.5V19"/><path d="M4 10.5h3V19H4z"/></svg>';
    const cmtSvgLiked = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10.5 12 4h1.6c.9 0 1.5.8 1.3 1.6L14 10h4.2a2 2 0 0 1 1.95 2.45l-1.3 5.5A2 2 0 0 1 16.9 19H7"/><path d="M7 10.5V19" fill="none"/><path d="M4 10.5h3V19H4z"/></svg>';

    function opBtns(c, isMine, commentUid) {
        const cid = YT.esc(YT.pick(c, 'comment_id'));
        const cLikeCount = Number(c.like_count || 0);
        const myLiked = Number(c.my_liked || 0) > 0;

        const color = myLiked ? 'var(--link)' : 'var(--text-secondary)';
        const icon = myLiked ? cmtSvgLiked : cmtSvgLike;

        const uid = YT.esc(commentUid);
        let shieldBtn = '';
        if (isUpOwner && commentUid && !isMine) {
            shieldBtn = shieldedIds.has(String(commentUid))
                ? `<span class="op-btn" data-unshield-user="${uid}">已屏蔽</span>`
                : `<span class="op-btn" data-shield-user="${uid}" data-shield-name="${YT.esc(YT.pick(c, 'commenter') || commentUid)}">屏蔽此人</span>`;
        }

        // 新增：禁止评论按钮（与屏蔽按钮独立，可以同时存在）
        let banBtn = '';
        if (isUpOwner && commentUid && !isMine) {
            banBtn = blockedCommentIds.has(String(commentUid))
                ? `<span class="op-btn ban-btn" data-unban-user="${uid}" style="color:var(--danger);">已禁言</span>`
                : `<span class="op-btn ban-btn" data-ban-user="${uid}" data-ban-name="${YT.esc(YT.pick(c, 'commenter') || commentUid)}">禁止评论</span>`;
        }

        // 举报按钮 —— 不是自己发的评论都可以举报（屏蔽/禁言只有 UP 主能用，举报对所有登录用户开放）
        // 已经举报过的（本次会话提交过，或页面加载时从 /select/my/reports 拉到的）直接显示"已举报"
        let reportBtn = '';
        if (!isMine && commentUid) {
            const cidRaw = String(YT.pick(c, 'comment_id'));
            reportBtn = reportedIds.has(cidRaw)
                ? `<span class="op-btn" style="opacity:.55;cursor:default;" title="你已举报过这条评论">已举报</span>`
                : `<span class="op-btn" data-report="${cid}" data-report-name="${YT.esc(YT.pick(c, 'commenter') || commentUid)}">举报</span>`;
        }

        return `<div class="ops">
            <button class="js-cmt-like" data-comment-like="${cid}" type="button" style="display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:${color};cursor:pointer;padding:0;font-size:13px;margin-right:8px;transition:color 0.2s;">
                <span class="cmt-like-ic" style="display:flex;align-items:center;">${icon}</span>
                <span class="cmt-like-count">${cLikeCount > 0 ? YT.fmtNum(cLikeCount) : ''}</span>
            </button>
            <span class="op-btn" data-reply="${cid}">回复</span>
            ${isMine ? `<span class="op-btn" style="color:var(--danger);" data-del="${cid}">删除</span>` : ''}
            ${shieldBtn}
            ${banBtn}
            ${reportBtn}
        </div>`;
    }

    // ---------- 举报视频评论 ----------
    // 后端：POST /api/video/report  表单参数 commentId / userId / reason / detail
    // reason 只能取下面六个枚举值，detail 选填且最长 500 字，同一人对同一评论不能重复举报。
    const REPORT_REASONS = [
        { value: 'porn', label: '色情低俗', hint: '包含裸露、性暗示或低俗内容' },
        { value: 'abuse', label: '谩骂攻击', hint: '人身攻击、侮辱、歧视言论' },
        { value: 'ad', label: '垃圾广告', hint: '推广导流、售卖、诈骗链接' },
        { value: 'spam', label: '重复刷屏', hint: '无意义复读、大量灌水' },
        { value: 'illegal', label: '违法有害', hint: '涉恐涉暴、违法违规信息' },
        { value: 'other', label: '其他', hint: '以上都不符合，请在下方说明' }
    ];
    const REPORT_DETAIL_MAX = 500;
    // 已经举报过的评论：本次页面会话内提交成功后加进来；
    // 页面加载时还会从服务端把"我在这个视频下举报过的"补进来，刷新后按钮也不会退回"举报"。
    const reportedIds = new Set();
    // 我自己还有多少条"待处理"的举报：>0 才值得在页面空闲时去触发一次全局 AI 审核，
    // 免得每个路过的人都把本地大模型叫起来跑一遍
    let myPendingReports = 0;
    const reportsReady = currentUserId
        ? YT.api.get('/api/video/select/my/reports', { userId: currentUserId, videoId: id })
            .then(r => {
                ((r && r.data) || []).forEach(x => {
                    const cid = String(YT.pick(x, 'commentId', 'comment_id'));
                    if (cid) reportedIds.add(cid);
                    if (Number(YT.pick(x, 'status') || 0) === 0) myPendingReports++;
                });
            })
            .catch(() => { /* 拉不到就按没举报过渲染；真的重复举报由后端唯一约束兜底 */ })
        : Promise.resolve();

    const REPORT_CSS = `
.yt-report-mask{position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px;}
.yt-report-mask.closing{opacity:0;transition:opacity .18s;}
.yt-report-card{background:var(--surface);color:var(--text-primary);width:100%;max-width:420px;max-height:86vh;overflow:auto;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.28);}
.yt-report-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px 18px 10px;}
.yt-report-title{font-size:17px;font-weight:600;line-height:1.4;}
.yt-report-sub{font-size:12.5px;color:var(--text-secondary);margin-top:4px;word-break:break-all;}
.yt-report-x{flex:none;background:none;border:none;font-size:22px;line-height:1;color:var(--text-secondary);cursor:pointer;padding:2px 6px;border-radius:6px;}
.yt-report-x:hover{background:var(--surface-hover);color:var(--text-primary);}
.yt-report-body{padding:4px 18px 6px;}
.yt-report-opt{display:flex;gap:10px;align-items:flex-start;padding:10px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px;cursor:pointer;transition:background .15s,border-color .15s;}
.yt-report-opt:hover{background:var(--surface-hover);}
.yt-report-opt input{margin:3px 0 0;flex:none;cursor:pointer;}
.yt-report-opt.sel{border-color:var(--danger);background:var(--surface-2);}
.yt-report-opt-t{font-size:14px;font-weight:500;}
.yt-report-opt-h{font-size:12px;color:var(--text-secondary);margin-top:2px;}
.yt-report-detail{padding:2px 18px 4px;}
.yt-report-detail textarea{width:100%;box-sizing:border-box;min-height:72px;resize:vertical;padding:8px 10px;font:inherit;font-size:13.5px;color:var(--text-primary);background:var(--bg);border:1px solid var(--border);border-radius:8px;}
.yt-report-detail textarea:focus{outline:none;border-color:var(--text-tertiary);}
.yt-report-count{font-size:11.5px;color:var(--text-tertiary);text-align:right;margin-top:3px;}
.yt-report-foot{display:flex;gap:10px;justify-content:flex-end;padding:12px 18px 18px;}
.yt-report-btn{font:inherit;font-size:14px;padding:8px 18px;border-radius:20px;border:1px solid var(--border);background:none;color:var(--text-primary);cursor:pointer;}
.yt-report-btn:hover{background:var(--surface-hover);}
.yt-report-btn.go{border-color:var(--danger);background:var(--danger);color:#fff;}
.yt-report-btn.go:hover{background:var(--danger-hover);border-color:var(--danger-hover);}
.yt-report-btn[disabled]{opacity:.55;cursor:not-allowed;}`;

    function ensureReportCss() {
        if (document.getElementById('yt-report-style')) return;
        const st = document.createElement('style');
        st.id = 'yt-report-style';
        st.textContent = REPORT_CSS;
        document.head.appendChild(st);
    }

    // 打开举报弹层；commentId / commenterName 来自按钮的 data-* 属性
    function openReportModal(commentId, commenterName) {
        if (!YT.requireLogin()) return;
        if (reportedIds.has(String(commentId))) return YT.toast('你已经举报过这条评论了');
        ensureReportCss();

        const opts = REPORT_REASONS.map((r, i) => `
            <label class="yt-report-opt" data-value="${r.value}">
                <input type="radio" name="yt-report-reason" value="${r.value}"${i === 0 ? ' checked' : ''}>
                <span>
                    <span class="yt-report-opt-t">${r.label}</span>
                    <span class="yt-report-opt-h">${r.hint}</span>
                </span>
            </label>`).join('');

        const mask = document.createElement('div');
        mask.className = 'yt-report-mask';
        mask.innerHTML = `
            <div class="yt-report-card" role="dialog" aria-modal="true" aria-labelledby="yt-report-title">
                <div class="yt-report-head">
                    <div>
                        <div class="yt-report-title" id="yt-report-title">举报评论</div>
                        <div class="yt-report-sub">被举报人：${YT.esc(commenterName || '匿名用户')}</div>
                    </div>
                    <button class="yt-report-x" type="button" aria-label="关闭">&times;</button>
                </div>
                <div class="yt-report-body">${opts}</div>
                <div class="yt-report-detail">
                    <textarea maxlength="${REPORT_DETAIL_MAX}" placeholder="补充说明（选填，${REPORT_DETAIL_MAX} 字以内），描述具体问题有助于更快处理"></textarea>
                    <div class="yt-report-count">0/${REPORT_DETAIL_MAX}</div>
                </div>
                <div class="yt-report-foot">
                    <button class="yt-report-btn" data-act="cancel" type="button">取消</button>
                    <button class="yt-report-btn go" data-act="submit" type="button">提交举报</button>
                </div>
            </div>`;
        document.body.appendChild(mask);

        const card = mask.querySelector('.yt-report-card');
        const ta = mask.querySelector('textarea');
        const counter = mask.querySelector('.yt-report-count');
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
        mask.querySelector('.yt-report-x').addEventListener('click', close);
        mask.querySelector('[data-act="cancel"]').addEventListener('click', close);

        // 选中态样式随单选同步，方便看出当前选了哪一项
        mask.querySelectorAll('.yt-report-opt').forEach(lb => {
            const radio = lb.querySelector('input');
            lb.classList.toggle('sel', radio.checked);
            radio.addEventListener('change', () => {
                mask.querySelectorAll('.yt-report-opt').forEach(x => {
                    x.classList.toggle('sel', x.querySelector('input').checked);
                });
            });
        });
        ta.addEventListener('input', () => {
            if (ta.value.length > REPORT_DETAIL_MAX) ta.value = ta.value.slice(0, REPORT_DETAIL_MAX);
            counter.textContent = `${ta.value.length}/${REPORT_DETAIL_MAX}`;
        });

        submitBtn.addEventListener('click', async () => {
            const checked = card.querySelector('input[name="yt-report-reason"]:checked');
            if (!checked) return YT.toast('请选择举报原因');
            const detail = ta.value.trim();
            if (detail.length > REPORT_DETAIL_MAX) return YT.toast(`补充说明不能超过 ${REPORT_DETAIL_MAX} 字`);

            submitBtn.disabled = true;
            submitBtn.textContent = '提交中…';
            try {
                const r = await YT.api.post('/api/video/report', {
                    commentId, userId: currentUserId, reason: checked.value, detail: detail || null
                });
                if (r && r.success) {
                    reportedIds.add(String(commentId));
                    // 举报已入库(status=0)，由 DeepSeek 审核后决定删除/驳回
                    YT.toast('举报已提交，AI 将自动审核；进度可在左侧「举报历史」查看');
                    refreshReportBtn(commentId);
                    close();
                    // 刚提交的举报立刻送审一次（不受 10 分钟节流限制），
                    // 审核真删了评论会顺势刷新评论区
                    setTimeout(() => runReportedAudit(true), 800);
                } else {
                    // 失败原因（如"不能重复举报""评论不存在或已被删除"）由后端给出，恢复按钮让用户能再操作
                    submitBtn.disabled = false;
                    submitBtn.textContent = '提交举报';
                    YT.toast((r && r.message) || '举报失败，请稍后重试');
                    if (r && /重复举报/.test(String(r.message || ''))) {
                        reportedIds.add(String(commentId));
                        refreshReportBtn(commentId);
                        close();
                    }
                }
            } catch (e) {
                submitBtn.disabled = false;
                submitBtn.textContent = '提交举报';
                YT.toast('举报失败：' + (e.message || '网络错误'));
            }
        });
    }

    // 举报成功后把该条评论上的按钮就地改成"已举报"，避免整块刷新评论区
    function refreshReportBtn(commentId) {
        document.querySelectorAll(`.comment [data-report="${CSS.escape(commentId)}"]`).forEach(el => {
            el.textContent = '已举报';
            el.removeAttribute('data-report');
            el.style.opacity = '.6';
            el.style.pointerEvents = 'none';
        });
    }
    /**
     * @param {string} upId
     * @param {string} blockedUserId
     * @since 2026/11/05/17:16
     * 视频评论区禁言操作
     * @功能 禁止某人评论我的视频与解除禁言
     *
     *
     *
     * **/

    async function blockUserFromComment(upId, blockedUserId) {
        try {
            const res = await YT.api.post('/api/video/ban/comment', {
                upId: upId,
                userId: blockedUserId
            });

            if (res.success) {
                YT.toast('已禁止该用户评论你的视频');
            } else {
                YT.toast(res.message || '操作失败');
            }
            return res;
        } catch (err) {
            console.error('禁止评论失败:', err);
            YT.toast('网络错误，请稍后重试');
        }
    }

    // 取消禁止
    async function unblockUserFromComment(upId, blockedUserId) {
        try {
            const res = await YT.api.post('/api/video/unban/comment', {
                upId: upId,
                userId: blockedUserId
            });

            if (res.success) {
                YT.toast('已恢复该用户评论权限');
            } else {
                YT.toast(res.message || '操作失败');
            }
            return res;
        } catch (err) {
            console.error('取消禁止失败:', err);
            YT.toast('网络错误，请稍后重试');
        }
    }
    // 评论时间：一天以内用相对时间，超过一天显示具体年月日时分
    const CN_HOURS = ['', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十',
        '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
        '二十一', '二十二', '二十三'];
    function commentTimeText(t) {
        if (!t) return '';
        const d = new Date(String(t).replace(' ', 'T'));
        if (isNaN(d)) return String(t);
        const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
        if (s < 60) return '刚刚';
        if (s < 3600) return Math.floor(s / 60) + '分钟前';
        if (s < 86400) return CN_HOURS[Math.floor(s / 3600)] + '小时前';
        return YT.fmtFull(t);
    }

    // ---------- 评论配图灯箱：点击缩略图弹大图，多张可左右 SVG 箭头切换 ----------
    const LB_ARROW_L = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const LB_ARROW_R = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const LB_CLOSE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
    let lbBox = null, lbList = [], lbIndex = 0;
    function ensureLightbox() {
        if (lbBox) return lbBox;
        lbBox = document.createElement('div');
        lbBox.id = 'cmt-lightbox';
        lbBox.className = 'cmt-lightbox';
        lbBox.hidden = true;
        lbBox.innerHTML = `
            <button type="button" class="cmt-lb-close" title="关闭 (Esc)" aria-label="关闭">${LB_CLOSE}</button>
            <button type="button" class="cmt-lb-arrow prev" title="上一张 (←)" aria-label="上一张">${LB_ARROW_L}</button>
            <img class="cmt-lb-img" alt="评论配图">
            <button type="button" class="cmt-lb-arrow next" title="下一张 (→)" aria-label="下一张">${LB_ARROW_R}</button>
            <div class="cmt-lb-count"></div>`;
        lbBox.addEventListener('click', e => {
            if (e.target.closest('.cmt-lb-arrow.prev')) { showLightbox(lbIndex - 1); return; }
            if (e.target.closest('.cmt-lb-arrow.next')) { showLightbox(lbIndex + 1); return; }
            // 点图片本身不关，点遮罩空白处或关闭按钮才关
            if (e.target.closest('.cmt-lb-img')) return;
            closeLightbox();
        });
        document.body.appendChild(lbBox);
        document.addEventListener('keydown', e => {
            if (!lbBox || lbBox.hidden) return;
            if (e.key === 'Escape') closeLightbox();
            else if (e.key === 'ArrowLeft') showLightbox(lbIndex - 1);
            else if (e.key === 'ArrowRight') showLightbox(lbIndex + 1);
        });
        return lbBox;
    }
    function showLightbox(i) {
        if (!lbList.length) return;
        const n = lbList.length;
        lbIndex = ((i % n) + n) % n;
        const box = ensureLightbox();
        box.querySelector('.cmt-lb-img').src = lbList[lbIndex];
        box.querySelector('.cmt-lb-count').textContent = n > 1 ? `${lbIndex + 1} / ${n}` : '';
        const arrows = box.querySelectorAll('.cmt-lb-arrow');
        arrows.forEach(a => { a.style.display = n > 1 ? '' : 'none'; });
    }
    function openLightbox(list, i) {
        lbList = list;
        const box = ensureLightbox();
        box.hidden = false;
        document.body.style.overflow = 'hidden';
        showLightbox(i);
    }
    function closeLightbox() {
        if (!lbBox) return;
        lbBox.hidden = true;
        lbBox.querySelector('.cmt-lb-img').removeAttribute('src');
        document.body.style.overflow = '';
    }
    // 左键点击缩略图走站内灯箱；Ctrl/中键等仍可新标签打开原图
    document.addEventListener('click', e => {
        const a = e.target.closest('.cmt-pics .cmt-pic-item');
        if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        const group = a.closest('.cmt-pics');
        const list = String(group.dataset.pics || '').split('|').filter(Boolean);
        if (!list.length) return;
        openLightbox(list, Number(a.dataset.picIdx) || 0);
    });

    // 评论配图：pictures 为逗号分隔的 /videos/cmt_xxx 地址
    function commentPicsHtml(row) {
        const raw = String(YT.pick(row, 'pictures') || '').trim();
        if (!raw) return '';
        const urls = raw.split(',').map(s => String(YT.mediaUrl(s.trim()))).filter(Boolean);
        if (!urls.length) return '';
        return `<div class="cmt-pics" data-pics="${YT.esc(urls.join('|'))}">${urls.map((u, i) =>
            `<a href="${YT.esc(u)}" class="cmt-pic-item" target="_blank" rel="noopener" data-pic-idx="${i}" title="点击查看大图"><img src="${YT.esc(u)}" alt="评论配图" loading="lazy"></a>`
        ).join('')}</div>`;
    }

    function item(c, isReply) {
        const cid = String(YT.pick(c, 'comment_id'));
        const who = String(YT.pick(c, 'commenter') || YT.pick(c, 'user_id') || '匿名用户');
        const isMine = !!currentUserId && String(YT.pick(c, 'user_id')) === currentUserId;
        // 评论者的 userId，屏蔽功能要用它（opBtns 只拿到 c，这里显式传进去）
        const commentUid = String(YT.pick(c, 'user_id') || '');
        const roAttr = currentUserId ? '' : ' readonly';
        const roPh = currentUserId ? `回复 ${YT.esc(who)}…` : '登录后即可回复…';
        const rootAttr = isReply ? ` data-root="${YT.esc(cid)}"` : '';
        const av = String(YT.pick(c, 'commenter_avatar', 'commenterAvatar') || '');
        const avInner = av
            ? `<span class="av-fb">${YT.esc(who.slice(0, 1).toUpperCase())}</span><img src="${YT.mediaUrl(av)}" alt="" loading="lazy">`
            : YT.esc(who.slice(0, 1).toUpperCase());
        return `
        <div class="comment${isReply ? ' is-reply' : ''}" data-cid="${YT.esc(cid)}" data-who="${YT.esc(who)}" data-uid="${YT.esc(commentUid)}"${rootAttr}>
            <span class="avatar">${avInner}</span>
            <div class="body">
                <div class="who">@${YT.esc(who)}<span class="time" title="${YT.esc(YT.pick(c, 'create_time'))}">${commentTimeText(YT.pick(c, 'create_time'))}</span>${YT.ipTag(c)}</div>
                <div class="text">${YT.markSearchable(YT.pick(c, 'contents'))}${YT.commentEmoji.html(c)}</div>
                ${commentPicsHtml(c)}
                ${opBtns(c, isMine, commentUid)}
                ${isReply ? '' : `<button class="toggle-replies" data-toggle="${YT.esc(cid)}" hidden></button>`}
                <div class="edit-form" style="display:none;"></div>
                <div class="reply-form">
                    <textarea placeholder="${roPh}" rows="2"${roAttr} style="width:100%;font-family:inherit;font-size:13px;border:1px solid var(--input-border);border-radius:8px;padding:8px;outline:none;background:var(--input-bg);color:var(--text-primary);"></textarea>
                    <div class="cf-btns" style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
                        <button class="btn sm" data-cancel-reply>取消</button>
                        <button class="btn sm" data-reply-emoji data-cmt-emoji-btn title="添加表情">☺ 表情</button>
                        <button class="btn sm primary" data-send-reply="${YT.esc(cid)}">回复</button>
                    </div>
                </div>
                <div class="replies" data-replies="${YT.esc(cid)}"></div>
            </div>
        </div>`;
    }

    function mountReplies(rootCid, replyList) {
        const root = list.querySelector(`.comment[data-cid="${CSS.escape(rootCid)}"]`);
        if (!root) return;
        const box = root.querySelector(`:scope > .body > [data-replies="${CSS.escape(rootCid)}"]`);
        const toggle = root.querySelector(`:scope > .body > .toggle-replies[data-toggle="${CSS.escape(rootCid)}"]`);
        if (!box || !toggle) return;
        box.innerHTML = replyList.map(c => item(c, true)).join('');
        box.classList.remove('open');
        toggle.hidden = replyList.length === 0;
        toggle.dataset.count = replyList.length;
        toggle.innerHTML = `查看 ${replyList.length} 条回复 <span class="tri">▾</span>`;
    }

    async function loadComments() {
        list.innerHTML = '<div class="empty" style="padding:20px;">加载评论…</div>';
        // 我是 UP 主时，先等屏蔽名单/禁言名单到位再渲染，否则按钮会先画错再闪一次；
        // reportsReady 也要等：不然"已举报"的评论会先显示成"举报"，点下去后端报"不能重复举报"
        await Promise.all([shieldReady, banReady, reportsReady]);
        let data = [];
        try {
            // 加上 currentUserId 传给后端
            const r = await YT.api.get('/api/video/get/all/comments', { videoId: id, userId: currentUserId });
            data = r.data || [];
        } catch (e) {
            list.innerHTML = `<div class="empty" style="padding:20px;">评论加载失败：${YT.esc(e.message)}</div>`;
            return;
        }
        const roots = data.filter(c => !c.parent_id && !c.parentId);
        const replies = data.filter(c => c.parent_id || c.parentId);
        $('#c-head span').textContent = `评论 ${data.length}`;
        if (!data.length) { list.innerHTML = '<div class="empty" style="padding:20px;">还没有评论，来说两句吧</div>'; return; }
        list.innerHTML = roots.map(c => item(c, false)).join('');

        const byId = new Map(data.map(c => [String(YT.pick(c, 'comment_id')), c]));
        const rootOf = c => {
            let cur = c, guard = 0;
            while (cur && (cur.parent_id || cur.parentId) && guard++ < 50) {
                cur = byId.get(String(cur.parent_id || cur.parentId));
            }
            return cur;
        };
        const groups = new Map();
        replies.forEach(rc => {
            const root = rootOf(rc);
            if (!root) return;
            const rid = String(YT.pick(root, 'comment_id'));
            (groups.get(rid) || groups.set(rid, []).get(rid)).push(rc);
        });
        groups.forEach((arr, rid) => mountReplies(rid, arr));
    }

    const rootForm = $('#root-form');
    $('#root-emoji-btn').addEventListener('click', e => {
        YT.commentEmoji.open(e.currentTarget, row => YT.commentEmoji.setPending(rootForm, row));
    });

    // ---------- 评论配图：逐张上传，URL 存在 pendingPics，发送时一并提交 ----------
    let pendingPics = [];
    const rootPics = $('#root-pics');
    const picInput = $('#root-pic-input');
    function renderPendingPics() {
        rootPics.innerHTML = pendingPics.map((u, i) =>
            `<span class="cmt-pic-thumb"><img src="${YT.esc(u)}" alt="配图"><button type="button" class="cmt-pic-del" data-pic-del="${i}" title="移除">×</button></span>`
        ).join('');
    }
    $('#root-pic-btn').addEventListener('click', () => {
        if (!YT.requireLogin()) return;
        picInput.click();
    });
    rootPics.addEventListener('click', e => {
        const btn = e.target.closest('[data-pic-del]');
        if (!btn) return;
        pendingPics.splice(Number(btn.dataset.picDel), 1);
        renderPendingPics();
    });
    picInput.addEventListener('change', async () => {
        const files = Array.from(picInput.files || []);
        picInput.value = '';
        for (const f of files) {
            if (pendingPics.length >= 9) { YT.toast('一条评论最多 9 张图片'); break; }
            if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) { YT.toast('只支持 jpg/png/webp/gif'); continue; }
            if (f.size > 5 * 1024 * 1024) { YT.toast('每张图片不能超过 5MB'); continue; }
            const fd = new FormData();
            fd.append('file', f);
            try {
                const r = await YT.api.post('/api/video/upload/comment/image', fd);
                if (r && r.success && r.data && r.data.url) {
                    pendingPics.push(r.data.url);
                    renderPendingPics();
                } else {
                    YT.toast((r && r.message) || '图片上传失败');
                }
            } catch (err) {
                YT.toast('图片上传失败：' + (err.message || '网络错误'));
            }
        }
    });

    $('#root-cancel').onclick = () => {
        $('#root-content').value = '';
        YT.commentEmoji.setPending(rootForm, null);
        pendingPics = [];
        renderPendingPics();
    };
    $('#root-submit').onclick = async () => {
        if (!YT.requireLogin()) return;
        const content = $('#root-content').value.trim();
        const emoji = YT.commentEmoji.getPending(rootForm);
        const pictures = pendingPics.join(',');
        if (!content && !emoji && !pictures) return YT.toast('评论内容不能为空');
        if (emoji && pictures) return YT.toast('表情和图片不能同时发送，请二选一');
        const base = { commentId: YT.randId(), videoId: id, userId: currentUserId, content, parentId: null };
        const r = pictures
            ? await YT.api.post('/api/video/add/pictures/comments', { ...base, pictures })
            : emoji
                ? await YT.api.post('/api/video/add/comment/emoji', {
                    ...base, emojiId: emoji.emojiId, emojiOwner: emoji.emojiOwner
                })
                : await YT.api.post('/api/video/add/my/comments', base);
        if (r.success) {
            $('#root-content').value = '';
            YT.commentEmoji.setPending(rootForm, null);
            pendingPics = [];
            renderPendingPics();
            YT.toast('评论成功');
            loadComments();
            //判断用户是否 @ 了 DeepSeek
            if (content.includes('@DeepSeek')) triggerDeepSeekAnswer(id);
        } else {
            YT.toast(r.message || '评论失败');
        }
    };
    // ================= 新增：触发 AI 回答并流式展示 =================
    async function triggerDeepSeekAnswer(videoId) {
        // 在评论区顶部插入一个临时的 AI 气泡
        let aiBox = document.getElementById('ai-reply-box');
        if (!aiBox) {
            aiBox = document.createElement('div');
            aiBox.id = 'ai-reply-box';
            aiBox.style.cssText = 'padding:12px; background:var(--surface-2); border:1px solid var(--link); border-radius:8px; margin-bottom:16px; font-size:14px; line-height:1.6;';
            aiBox.innerHTML = '<b style="color:var(--link);">DeepSeek 助手：</b><br><span id="ai-reply-text">正在思考...</span>';

            const form = document.querySelector('.comment-form');
            form.parentNode.insertBefore(aiBox, form.nextSibling);
        } else {
            document.getElementById('ai-reply-text').innerText = '正在思考...';
        }

        const textEl = document.getElementById('ai-reply-text');
        let fullText = '';

        try {
            //改这里：地址改对 + 改成 POST
            const response = await fetch(`/api/video/select/comments/at_deepseek?videoId=${videoId}`, {
                method: 'POST',
                headers: { 'Accept': 'text/event-stream' }
            });
            if (!response.ok) throw new Error('网络请求失败');

            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let isFirstChunk = true;

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                if (isFirstChunk) {
                    textEl.innerHTML = '';
                    isFirstChunk = false;
                }

                fullText += chunk;
                textEl.innerText = fullText;
            }

            // 流结束 → 后端已入库 → 刷新评论区
            YT.toast('DeepSeek 已回复！');
            loadComments();
            if (aiBox) aiBox.remove();

        } catch (error) {
            textEl.innerText = '哎呀，出错了：' + error.message;
        }
    }    // =========================================================

    // =========================================================
    // 终极防弹版：直接监听整个文档的点击事件
    // =========================================================
    document.addEventListener('click', async function(e) {
        const t = e.target;

        // 1. 强行拦截【评论点赞】
        const likeBtn = t.closest('.js-cmt-like');
        if (likeBtn) {
            if (!YT.requireLogin()) return;
            if (likeBtn.dataset.busy) return;

            likeBtn.dataset.busy = '1';
            likeBtn.disabled = true;

            const commentId = likeBtn.dataset.commentLike;
            try {
                const r = await YT.api.post('/api/video/add/comment/like', { me: currentUserId, commentId });

                if (r.success && r.data) {
                    const countEl = likeBtn.querySelector('.cmt-like-count');
                    const icEl = likeBtn.querySelector('.cmt-like-ic');

                    if (normalizeLiked(r.data.liked)) {
                        likeBtn.style.color = 'var(--link)';
                        icEl.innerHTML = cmtSvgLiked;
                    } else {
                        likeBtn.style.color = 'var(--text-secondary)';
                        icEl.innerHTML = cmtSvgLike;
                    }

                    if (countEl) {
                        countEl.textContent = r.data.count > 0 ? YT.fmtNum(r.data.count) : '';
                    }
                    YT.toast(r.data.liked ? '已点赞' : '已取消');
                } else {
                    YT.toast(r.message || '操作失败');
                }
            } catch (err) {
                console.error('评论点赞失败', err);
                YT.toast('点赞失败：' + err.message);
            } finally {
                likeBtn.dataset.busy = '';
                likeBtn.disabled = false;
            }
            return;
        }

        // 2. 强行拦截【回复/删除/修改等操作】
        const cid = t.dataset;

        // 2.0 屏蔽 / 解除屏蔽（按钮只有视频 UP 主才看得到）
        // data-shield-user="xxx" → 屏蔽此人；data-unshield-user="xxx" → 已屏蔽，点了解除
        // 视频级屏蔽：请求必须带 videoId，只影响当前这个视频，不会再把 TA 挡在其它视频外面
        if (cid.shieldUser || cid.unshieldUser) {
            if (!isUpOwner) return;
            const uid = String(cid.shieldUser || cid.unshieldUser);
            if (!uid) return;
            const shielding = !!cid.shieldUser;
            const nm = cid.shieldName || uid;
            if (!confirm(shielding
                ? `确定屏蔽 @${nm}？屏蔽后 TA 将看不到这个视频，TA 的评论也不会出现在这个视频下（你其它视频不受影响）。`
                : `确定解除对 @${nm} 的屏蔽？解除后 TA 又能看到这个视频并在这里评论。`)) return;
            try {
                const r = await YT.api.post(
                    shielding ? '/api/video/obscure/users' : '/api/video/cancel/obscure',
                    { upId: currentUserId, videoId: id, userIds: [uid] }
                );
                if (r && r.success) {
                    if (shielding) shieldedIds.add(uid); else shieldedIds.delete(uid);
                    YT.toast(r.message || (shielding ? '已屏蔽' : '已解除屏蔽'));
                    // 重新拉一次评论：等后端把屏蔽过滤接上后，被屏蔽者的评论会在这里自然消失
                    loadComments();
                } else {
                    YT.toast((r && r.message) || (shielding ? '屏蔽失败' : '解除屏蔽失败'));
                }
            } catch (e) {
                YT.toast((shielding ? '屏蔽失败：' : '解除屏蔽失败：') + (e.message || '网络错误'));
            }
            return;
        }

        // 新增：禁止/解除禁止评论
        if (cid.banUser || cid.unbanUser) {
            if (!isUpOwner) return;
            const uid = String(cid.banUser || cid.unbanUser);
            if (!uid) return;
            const banning = !!cid.banUser;
            const nm = cid.banName || uid;
            if (!confirm(banning
                ? `确定禁止 @${nm} 评论你的视频吗？TA 仍可以观看视频，但无法发表评论。`
                : `确定解除对 @${nm} 的禁言吗？解除后 TA 可以重新评论。`)) return;
            try {
                const res = banning
                    ? await blockUserFromComment(currentUserId, uid)
                    : await unblockUserFromComment(currentUserId, uid);
                if (res && res.success) {
                    if (banning) blockedCommentIds.add(uid); else blockedCommentIds.delete(uid);
                    YT.toast(res.message || (banning ? '已禁止评论' : '已解除禁言'));
                    loadComments();
                }
            } catch (e) {
                YT.toast((banning ? '禁止失败：' : '解除禁言失败：') + (e.message || '网络错误'));
            }
            return;
        }

        if (cid.toggle) {
            const root = t.closest('.comment');
            const box = root.querySelector(`:scope > .body > [data-replies="${CSS.escape(cid.toggle)}"]`);
            const open = box.classList.toggle('open');
            const n = box.children.length;
            t.innerHTML = open ? `收起回复 <span class="tri">▴</span>`
                : `查看 ${n} 条回复 <span class="tri">▾</span>`;
            return;
        }

        if (cid.reply) {
            const box = t.closest('.comment').querySelector('.reply-form');
            box.classList.toggle('open');
            if (box.classList.contains('open')) {
                const root = t.closest('.comment');
                const rp = root.querySelector(`:scope > .body > [data-replies="${CSS.escape(cid.reply)}"]`);
                const tg = root.querySelector(`:scope > .body > .toggle-replies[data-toggle="${CSS.escape(cid.reply)}"]`);
                if (rp && tg && !tg.hidden && !rp.classList.contains('open')) {
                    rp.classList.add('open');
                    tg.innerHTML = `收起回复 <span class="tri">▴</span>`;
                }
            }
            return;
        }
        if (cid.cancelReply !== undefined) { t.closest('.reply-form').classList.remove('open'); return; }

        // 回复框的表情按钮：与顶级评论共用一个浮层，选中的表情挂在对应 reply-form 上
        if (cid.replyEmoji !== undefined) {
            const box = t.closest('.reply-form');
            if (!box) return;
            YT.commentEmoji.open(t, row => YT.commentEmoji.setPending(box, row));
            return;
        }

        if (cid.sendReply) {
            if (!YT.requireLogin()) return;
            const form = t.closest('.reply-form');
            const ta = form.querySelector('textarea');
            let content = ta.value.trim();
            const emoji = YT.commentEmoji.getPending(form);
            if (!content && !emoji) return YT.toast('回复不能为空');
            const target = t.closest('.comment');
            if (target.classList.contains('is-reply')) {
                const who = target.dataset.who || '';
                if (who && !content.startsWith('@' + who)) content = `@${who} ${content}`;
            }
            const base = { commentId: YT.randId(), videoId: id, userId: currentUserId, content, parentId: cid.sendReply };
            const r = emoji
                ? await YT.api.post('/api/video/add/comment/emoji', {
                    ...base, emojiId: emoji.emojiId, emojiOwner: emoji.emojiOwner
                })
                : await YT.api.post('/api/video/add/my/comments', base);
            if (r.success) { ta.value = '';
                YT.commentEmoji.setPending(form, null);
                form.classList.remove('open');
                YT.toast('回复成功');
                loadComments();
                //如果回复里包含 @DeepSeek，触发 AI 流式回答
                if (content.includes('@DeepSeek')) {
                    triggerDeepSeekAnswer(id);
                }
            }
            else YT.toast(r.message || '回复失败');
            return;
        }

        // 举报评论：点击"举报"打开原因选择弹层
        if (cid.report) {
            openReportModal(String(cid.report), cid.reportName || '');
            return;
        }

        if (cid.del) {
            if (!confirm('删除这条评论？')) return;
            const r = await YT.api.del('/api/video/delete/my/comments', { myUserId: currentUserId, videoId: id, commentId: cid.del });
            if (r.success) { YT.toast('已删除'); loadComments(); } else YT.toast(r.message || '删除失败');
            return;
        }

        if (cid.edit) {
            const body = t.closest('.body');
            const box = body.querySelector('.edit-form');
            const textEl = body.querySelector('.text');
            if (box.style.display === 'block') return;
            box.style.display = 'block';
            box.innerHTML = `<textarea>${YT.esc(textEl.textContent)}</textarea>
                <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
                    <button class="btn sm" data-edit-cancel>取消</button>
                    <button class="btn sm primary" data-edit-save="${cid.edit}">保存</button>
                </div>`;
            return;
        }

        if (t.dataset.editCancel !== undefined) { t.closest('.edit-form').style.display = 'none'; return; }

        if (t.dataset.editSave) {
            const box = t.closest('.edit-form');
            const content = box.querySelector('textarea').value.trim();
            if (!content) return YT.toast('内容不能为空');
            const r = await YT.api.post('/api/video/edit/my/comments', { newContent: content, commentId: t.dataset.editSave, myUserId: currentUserId });
            if (r.success) { YT.toast('已修改'); loadComments(); } else YT.toast(r.message || '修改失败');
            return;
        }
    });

    // 最后加载评论
    loadComments();
})();

// =========================================================
// --------- 2026/10/23 新增：AI 一键总结评论 ---------
// =========================================================
window.addEventListener('DOMContentLoaded', () => {
    const aiSummaryBtn = document.getElementById('btn-ai-summary');
    if (!aiSummaryBtn) return;

    aiSummaryBtn.onclick = async () => {
        // 重新获取一次 id，防止作用域问题
        const vid = new URLSearchParams(location.search).get('id');
        if (!vid) return;

        // 先检查有没有评论
        const countText = document.getElementById('c-head').innerText;
        if (countText.includes('评论 0')) {
            return YT.toast('当前视频还没有评论哦，AI 无从下手~');
        }

        // 创建一个 AI 总结展示框（插在评论区列表上方）
        let summaryBox = document.getElementById('ai-summary-box');
        if (!summaryBox) {
            summaryBox = document.createElement('div');
            summaryBox.id = 'ai-summary-box';
            summaryBox.className = 'w-desc';
            // 用 CSS 变量让它适配你的黑白主题
            summaryBox.style.marginTop = '10px';
            summaryBox.style.marginBottom = '20px';
            summaryBox.style.background = 'var(--surface-2)';
            summaryBox.style.border = '1px solid var(--link)';
            summaryBox.style.padding = '12px';
            summaryBox.style.borderRadius = '8px';

            const cList = document.getElementById('c-list');
            cList.parentNode.insertBefore(summaryBox, cList);
        }

        summaryBox.innerHTML = '<b>AI 正在阅读并总结评论，请稍候...</b>';
        aiSummaryBtn.disabled = true;
        aiSummaryBtn.innerText = 'AI 总结中...';

        try {
            const question = "请帮我用三句话总结一下大家对这个视频的看法，并提炼出3个核心关键词。";
            const response = await fetch(`/api/deepseek/analyze/video/comments?vid=${vid}&question=${encodeURIComponent(question)}`);

            if (!response.ok) throw new Error('网络请求失败，请检查后端控制台');

            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let isFirstChunk = true;
            let fullText = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                if (isFirstChunk) {
                    summaryBox.innerHTML = '<b>⭐️AI 总结：</b><br>';
                    isFirstChunk = false;
                }
                fullText += chunk;
                // 把换行符换成 <br>，让展示更好看
                summaryBox.innerHTML = '<b>AI 总结：</b><br>' + YT.esc(fullText).replace(/\n/g, '<br>');
                summaryBox.scrollTop = summaryBox.scrollHeight;
            }
        } catch (error) {
            summaryBox.innerHTML = 'AI 总结失败：' + error.message;
        } finally {
            aiSummaryBtn.disabled = false;
            aiSummaryBtn.innerText = '重新总结';
        }
    };
});
// -------------------------------------------
//2026/10/20/20:00->localtime 20:53解决了评论点赞后再次刷新页面导致赞样式变成空心的bug
//2026/10/23/7:25->添加了AI总结视频评论区功能

// =========================================================
// 视频提取文字 + DeepSeek 审核（流式读取 /api/video/words）
// =========================================================
window.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('btn-video-words');
    const panel = document.getElementById('words-panel');
    const statusEl = document.getElementById('words-status');
    const textEl = document.getElementById('words-text');
    const countEl = document.getElementById('words-count');
    const auditWrap = document.getElementById('words-audit-wrap');
    const auditEl = document.getElementById('words-audit');
    const copyBtn = document.getElementById('btn-words-copy');
    const toggleBtn = document.getElementById('btn-words-toggle');
    if (!btn || !panel) return;

    const MARK_HEAD = '【视频转写文字】';
    const MARK_AUDIT = '【DeepSeek 审核】';
    let lastPlain = '';

    const setStatus = (text, live) => {
        statusEl.innerHTML = '';
        if (live) {
            const dot = document.createElement('span');
            dot.className = 'wp-live';
            statusEl.appendChild(dot);
        }
        statusEl.appendChild(document.createTextNode(text));
    };

    // Whisper 输出的短句碎片合并为自然段落：按句末标点或累计字数断段
    const formatParagraphs = (raw) => {
        const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        const paragraphs = [];
        let cur = '';
        for (const line of lines) {
            const frag = line.replace(/^[\d\s:.\-\[\]]+/, '').trim();
            if (!frag) continue;
            cur += frag;
            if (/[。！？!?…]$/.test(frag) || cur.length >= 90) {
                paragraphs.push(cur);
                cur = '';
            }
        }
        if (cur) paragraphs.push(cur);
        return paragraphs;
    };

    const renderParagraphs = (paragraphs, emptyText) => {
        textEl.innerHTML = '';
        if (!paragraphs.length) {
            const span = document.createElement('span');
            span.className = 'wp-muted';
            span.textContent = emptyText;
            textEl.appendChild(span);
            return;
        }
        for (const p of paragraphs) {
            const el = document.createElement('p');
            el.textContent = p;
            textEl.appendChild(el);
        }
    };

    // 把 DeepSeek 结论渲染为「合规/违规」徽章 + 理由 + 备注
    const renderAudit = (text, finished) => {
        auditEl.innerHTML = '';
        if (!text.trim()) {
            const span = document.createElement('span');
            span.className = 'wp-muted';
            span.textContent = 'AI 正在审核转写内容…';
            auditEl.appendChild(span);
            return;
        }
        const verdict = text.match(/结论\s*[：:]\s*[\*\s]*(合规|违规)/);
        const noteMatch = text.match(/（判定违规：[^\n]*）/);
        const reasonMatch = text.match(/理由\s*[：:]\s*([\s\S]*)/);
        const plainReason = text.replace(/（判定违规：[^\n]*）/, '').trim();
        const reasonText = (reasonMatch ? reasonMatch[1] : '').trim() || (verdict ? '' : plainReason);

        if (verdict) {
            const badge = document.createElement('div');
            badge.className = 'wp-verdict ' + (verdict[1] === '违规' ? 'fail' : 'pass');
            badge.textContent = verdict[1] === '违规' ? '✕ 违规 · 视频已下架' : '✓ 合规 · 审核通过';
            auditEl.appendChild(badge);
        }
        if (reasonText) {
            const reason = document.createElement('div');
            reason.className = 'wp-reason';
            reason.textContent = reasonText.replace(/（判定违规：[^\n]*）/, '').trim();
            auditEl.appendChild(reason);
        }
        if (noteMatch) {
            const note = document.createElement('div');
            note.className = 'wp-note';
            note.textContent = noteMatch[1];
            auditEl.appendChild(note);
        }
        if (!verdict && finished && !auditEl.children.length) {
            const span = document.createElement('span');
            span.className = 'wp-muted';
            span.textContent = plainReason;
            auditEl.appendChild(span);
        }
    };

    toggleBtn.onclick = () => {
        const expanded = panel.classList.toggle('expanded');
        toggleBtn.textContent = expanded ? '收起全文' : '展开全文';
    };

    copyBtn.onclick = async () => {
        if (!lastPlain) return YT.toast('暂无可复制的内容');
        try {
            await navigator.clipboard.writeText(lastPlain);
            YT.toast('已复制到剪贴板');
        } catch (e) {
            YT.toast('复制失败，请手动选中复制');
        }
    };

    btn.onclick = async () => {
        const vid = new URLSearchParams(location.search).get('id');
        if (!vid) return YT.toast('缺少视频 ID');

        panel.hidden = false;
        panel.classList.remove('expanded');
        toggleBtn.textContent = '展开全文';
        btn.disabled = true;
        btn.innerHTML = '&#128221; 提取中…';
        setStatus('正在提取语音文字…', true);
        countEl.textContent = '';
        auditWrap.hidden = true;
        auditEl.innerHTML = '';
        renderParagraphs([], '正在提取文字…');

        let buf = '';
        let finished = false;
        const startedAt = Date.now();
        const renderStream = () => {
            const idx = buf.indexOf(MARK_AUDIT);
            const words = (idx >= 0 ? buf.slice(0, idx) : buf)
                .replace(MARK_HEAD, '').replace(/^\s+|\s+$/g, '');
            const audit = idx >= 0 ? buf.slice(idx + MARK_AUDIT.length).replace(/^\s+/, '') : '';
            const paragraphs = formatParagraphs(words);
            renderParagraphs(paragraphs, finished ? '（未识别出语音文字）' : '正在提取文字…');
            countEl.textContent = words ? '共 ' + words.replace(/\s/g, '').length + ' 字' : '';
            if (idx >= 0) {
                auditWrap.hidden = false;
                renderAudit(audit, finished);
                setStatus(finished ? '已完成' : '正在 DeepSeek 审核…', !finished);
            }
            lastPlain = words && audit
                ? paragraphs.join('\n') + '\n\n' + MARK_AUDIT + '\n' + audit
                : (paragraphs.join('\n') || audit);
        };

        try {
            const response = await fetch(`/api/video/words?videoId=${encodeURIComponent(vid)}`, {
                headers: { 'Accept': 'text/event-stream' }
            });
            if (!response.ok) throw new Error('HTTP ' + response.status);
            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let sseBuf = '';
            // Spring 按 SSE 输出时每个片段是 "data:xxx\n\n"，需按帧剥离 data: 前缀
            const consumeFrame = (frame) => {
                if (!frame.trim()) return;
                const dataLines = frame.split(/\r?\n/)
                    .filter(l => l.startsWith('data:'))
                    .map(l => l.slice(5).replace(/^ /, ''));
                buf += dataLines.length ? dataLines.join('\n') : frame;
            };
            const feed = (text) => {
                sseBuf += text;
                while (true) {
                    const m = sseBuf.match(/\r?\n\r?\n/);
                    if (!m) break;
                    consumeFrame(sseBuf.slice(0, m.index));
                    sseBuf = sseBuf.slice(m.index + m[0].length);
                }
            };
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                feed(decoder.decode(value, { stream: true }));
                renderStream();
            }
            feed(decoder.decode());
            if (sseBuf.trim()) consumeFrame(sseBuf);
            finished = true;
            renderStream();
            const sec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
            setStatus('已完成 · 用时 ' + sec + ' 秒', false);
        } catch (error) {
            setStatus('失败', false);
            countEl.textContent = '';
            renderParagraphs([], '提取失败：' + error.message + '（详情见后端 backend/logs/asr.log）');
        } finally {
            btn.disabled = false;
            btn.innerHTML = '&#128221; 重新提取 / 审核';
        }
    };
});

// =========================================================
// DeepSeek 视频内容总结（读缓存 /api/video/ai/summary；生成 /api/video/ai/summary/generate）
// =========================================================
window.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('btn-video-summary');
    const panel = document.getElementById('ai-summary-panel');
    const statusEl = document.getElementById('ai-summary-status');
    const textEl = document.getElementById('ai-summary-text');
    const copyBtn = document.getElementById('btn-ai-summary-copy');
    const toggleBtn = document.getElementById('btn-ai-summary-toggle');
    if (!btn || !panel) return;

    const vid = () => new URLSearchParams(location.search).get('id');
    let lastSummary = '';

    const setStatus = (text, live) => {
        statusEl.innerHTML = '';
        if (live) {
            const dot = document.createElement('span');
            dot.className = 'wp-live';
            statusEl.appendChild(dot);
        }
        statusEl.appendChild(document.createTextNode(text));
    };

    const renderSummary = (text) => {
        lastSummary = text || '';
        textEl.innerHTML = '';
        if (!lastSummary) {
            const span = document.createElement('span');
            span.className = 'wp-muted';
            span.textContent = '暂无总结内容';
            textEl.appendChild(span);
            return;
        }
        for (const raw of lastSummary.split(/\r?\n/)) {
            const line = raw.trim();
            if (!line) continue;
            const p = document.createElement('p');
            if (/^结论\s*[：:]/.test(line)) p.className = 'wp-note';
            p.textContent = line;
            textEl.appendChild(p);
        }
    };

    toggleBtn.onclick = () => {
        const expanded = panel.classList.toggle('expanded');
        toggleBtn.textContent = expanded ? '收起全文' : '展开全文';
    };

    copyBtn.onclick = async () => {
        if (!lastSummary) return YT.toast('暂无可复制的总结');
        try {
            await navigator.clipboard.writeText(lastSummary);
            YT.toast('已复制到剪贴板');
        } catch (e) {
            YT.toast('复制失败，请手动选中复制');
        }
    };

    btn.onclick = async () => {
        const id = vid();
        if (!id) return YT.toast('缺少视频 ID');

        panel.hidden = false;
        panel.classList.remove('expanded');
        toggleBtn.textContent = '展开全文';
        btn.disabled = true;
        btn.innerHTML = '&#128161; 总结生成中…';
        setStatus('正在读取转写并交给 DeepSeek 总结，首次可能需要几十秒…', true);
        textEl.innerHTML = '<span class="wp-muted">AI 正在总结视频内容，请稍候…</span>';
        const startedAt = Date.now();
        try {
            const r = await YT.api.get('/api/video/ai/summary/generate', { videoId: id });
            if (!r || !r.success) throw new Error((r && r.message) || '生成失败');
            const summary = String((r.data && r.data.summary) || '');
            if (!summary) throw new Error('AI 未返回总结内容');
            renderSummary(summary);
            const sec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
            setStatus('已完成 · 用时 ' + sec + ' 秒', false);
        } catch (e) {
            setStatus('失败', false);
            textEl.innerHTML = '';
            const span = document.createElement('span');
            span.className = 'wp-muted';
            span.textContent = '总结失败：' + e.message;
            textEl.appendChild(span);
        } finally {
            btn.disabled = false;
            btn.innerHTML = '&#128161; 重新总结';
        }
    };

    // 打开播放页时先读缓存，已有总结就直接展示，不重复调 AI
    const id = vid();
    if (!id) return;
    YT.api.get('/api/video/ai/summary', { videoId: id }).then(r => {
        const s = String((r && r.data && r.data.summary) || '');
        if (s) {
            panel.hidden = false;
            renderSummary(s);
            setStatus('已缓存的 AI 总结', false);
            btn.innerHTML = '&#128161; 重新总结';
        }
    }).catch(() => { });
});