/* YouTube Kids 儿童模式：家长解锁 + 时长限制 + 儿童视频列表 */
(function () {
    'use strict';

    const $ = s => document.querySelector(s);
    const esc = YT.esc, pick = YT.pick;
    const gate = $('#kids-gate'), wrap = $('#kids-wrap');
    const pwd = $('#gate-pwd'), pwd2 = $('#gate-pwd2'), nameInput = $('#gate-name');
    const confirmWrap = $('#gate-confirm-wrap'), gateErr = $('#gate-err');
    const timerEl = $('#kids-timer'), timerVal = $('#kids-timer-val');
    const settings = $('#kids-settings');

    const LIMIT_KEY = 'yt-kids-limit';        // 分钟，0=不限
    const UNLOCK_KEY = 'yt-kids-unlocked';    // sessionStorage，值为 owner
    const DEADLINE_KEY = 'yt-kids-deadline';  // sessionStorage，毫秒时间戳
    const OWNER_KEY = 'yt-kids-owner';

    let owner = (YT.user() && YT.user().userId) || localStorage.getItem(OWNER_KEY) || 'kids';
    let hasPassword = false;
    let videos = [];
    let ticker = null;

    function getLimit() {
        const n = Number(localStorage.getItem(LIMIT_KEY));
        return Number.isFinite(n) && n >= 0 ? n : 30;
    }
    function isUnlocked() {
        try { return sessionStorage.getItem(UNLOCK_KEY) === owner; } catch (e) { return false; }
    }
    function setUnlocked(v) {
        try {
            if (v) sessionStorage.setItem(UNLOCK_KEY, owner);
            else { sessionStorage.removeItem(UNLOCK_KEY); sessionStorage.removeItem(DEADLINE_KEY); }
        } catch (e) { /* 隐私模式忽略 */ }
    }
    function showGate(title, desc, firstTime) {
        gate.hidden = false;
        wrap.hidden = true;
        timerEl.hidden = true;
        $('#gate-title').textContent = title;
        $('#gate-desc').textContent = desc;
        confirmWrap.hidden = !firstTime;
        pwd.value = ''; if (pwd2) pwd2.value = '';
        gateErr.textContent = '';
        $('#gate-submit').textContent = firstTime ? '设置密码并进入' : '解锁';
        setTimeout(() => pwd.focus(), 60);
    }
    function enterKids() {
        gate.hidden = true;
        wrap.hidden = false;
        const limit = getLimit();
        if (limit > 0) {
            if (!isUnlocked() || !sessionStorage.getItem(DEADLINE_KEY)) {
                try { sessionStorage.setItem(DEADLINE_KEY, String(Date.now() + limit * 60000)); } catch (e) {}
            }
            timerEl.hidden = false;
            startTicker();
        } else {
            timerEl.hidden = true;
            stopTicker();
        }
        loadVideos();
    }
    function stopTicker() { if (ticker) { clearInterval(ticker); ticker = null; } }
    function startTicker() {
        stopTicker();
        function update() {
            const deadline = Number(sessionStorage.getItem(DEADLINE_KEY) || 0);
            const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
            const m = String(Math.floor(left / 60)).padStart(2, '0');
            const s = String(left % 60).padStart(2, '0');
            timerVal.textContent = m + ':' + s;
            if (left <= 0) {
                stopTicker();
                setUnlocked(false);
                showGate('观看时间已到', '本次观看时长已用完，请家长解锁后继续', false);
                YT.toast('观看时间已到，请家长解锁');
            }
        }
        update();
        ticker = setInterval(update, 1000);
    }

    function cardHtml(v) {
        const id = pick(v, 'id');
        const title = pick(v, 'title') || '未命名视频';
        const up = pick(v, 'uploader', 'up_name', 'user_id') || 'UP主';
        const upAv = pick(v, 'uploader_avatar', 'uploaderAvatar');
        const views = pick(v, 'view_count');
        const time = pick(v, 'create_time');
        const me = YT.user();
        const mine = me && String(pick(v, 'user_id')) === String(me.userId);
        return `<div class="kids-card" data-id="${esc(id)}">
            ${mine ? `<button type="button" class="kids-card-del" data-del="${esc(id)}" title="删除我投稿的儿童视频" aria-label="删除">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>
            </button>` : ''}
            ${YT.thumb(v)}
            <div class="kids-card-body">
                <div class="kids-card-title">${esc(title)}</div>
                <div class="kids-card-sub">${YT.avatarHtml(up, upAv, 'xs')}<span>${esc(up)}</span></div>
                <div class="kids-card-sub">${YT.fmtNum(views)} 次观看 · ${esc(YT.timeAgo(time))}</div>
            </div>
        </div>`;
    }

    async function loadVideos() {
        const grid = $('#kids-grid'), empty = $('#kids-empty');
        grid.innerHTML = '<div class="empty" style="grid-column:1/-1;">加载儿童视频中…</div>';
        empty.style.display = 'none';
        try {
            const r = await YT.api.get('/api/kids/video/list', {
                viewerId: (YT.user() && YT.user().userId) || ''
            });
            videos = r.success && Array.isArray(r.data) ? r.data : [];
            paintVideos();
        } catch (e) {
            grid.innerHTML = '';
            empty.style.display = 'block';
            empty.textContent = '加载失败：' + (e.message || e);
        }
    }
    function paintVideos() {
        const kw = ($('#kids-filter').value || '').trim().toLowerCase();
        const list = kw ? videos.filter(v => String(pick(v, 'title') || '').toLowerCase().includes(kw)) : videos;
        $('#kids-count').textContent = '共 ' + list.length + ' 个儿童视频';
        const grid = $('#kids-grid'), empty = $('#kids-empty');
        if (!list.length) {
            grid.innerHTML = '';
            empty.style.display = 'block';
            empty.textContent = videos.length ? '没有匹配的儿童视频' : '还没有儿童视频。UP 主可在视频下方「⋮」菜单里把视频设为儿童视频。';
            return;
        }
        empty.style.display = 'none';
        grid.innerHTML = list.map(cardHtml).join('');
    }

    async function checkAccess() {
        try {
            const r = await YT.api.get('/api/kids/access', { userId: owner });
            hasPassword = !!(r.success && r.data && r.data.hasPassword);
        } catch (e) {
            hasPassword = false;
        }
        if (!hasPassword) {
            showGate('首次进入 · 设置家长密码', '请设置 4~8 位数字密码，以后进入 Kids 需输入此密码', true);
        } else if (isUnlocked()) {
            enterKids();
        } else {
            showGate('家长解锁', '请输入 4~8 位数字家长密码进入儿童模式', false);
        }
    }

    $('#gate-submit').addEventListener('click', async () => {
        const val = String(pwd.value || '').trim();
        if (!/^\d{4,8}$/.test(val)) { gateErr.textContent = '请输入 4~8 位数字密码'; return; }
        const btn = $('#gate-submit');
        btn.disabled = true; gateErr.textContent = '';
        try {
            if (!hasPassword) {
                const val2 = String(pwd2.value || '').trim();
                if (val !== val2) { gateErr.textContent = '两次输入的密码不一致'; return; }
                const r = await YT.api.post('/api/kids/access/set', {
                    userId: owner, username: nameInput.value.trim() || '家长', password: val
                });
                if (!r.success) { gateErr.textContent = r.message || '设置失败'; return; }
                hasPassword = true;
                setUnlocked(true);
                try { sessionStorage.removeItem(DEADLINE_KEY); } catch (e) {}
                YT.toast('家长密码已设置');
                enterKids();
            } else {
                const r = await YT.api.post('/api/kids/access/unlock', { userId: owner, password: val });
                if (!r.success) { gateErr.textContent = r.message || '密码错误'; return; }
                setUnlocked(true);
                try { sessionStorage.removeItem(DEADLINE_KEY); } catch (e) {}
                enterKids();
            }
        } catch (e) {
            gateErr.textContent = '请求失败：' + (e.message || e);
        } finally {
            btn.disabled = false;
        }
    });
    pwd.addEventListener('keydown', e => { if (e.key === 'Enter') $('#gate-submit').click(); });
    pwd2.addEventListener('keydown', e => { if (e.key === 'Enter') $('#gate-submit').click(); });

    $('#kids-filter').addEventListener('input', paintVideos);

    $('#kids-grid').addEventListener('click', async e => {
        const delBtn = e.target.closest('[data-del]');
        if (delBtn) {
            e.stopPropagation();
            const id = delBtn.dataset.del;
            if (!confirm('确定删除这个自己投稿的儿童视频吗？')) return;
            try {
                const r = await YT.api.post('/api/kids/video/delete', {
                    userId: (YT.user() || {}).userId || '', id: id
                });
                if (r.success) { YT.toast('已删除'); loadVideos(); }
                else YT.toast(r.message || '删除失败');
            } catch (err) { YT.toast('删除失败：' + err.message); }
            return;
        }
        const card = e.target.closest('.kids-card');
        if (card) location.href = 'watch.html?id=' + encodeURIComponent(card.dataset.id);
    });

    $('#kids-exit').addEventListener('click', () => {
        stopTicker();
        setUnlocked(false);
        location.href = 'index.html';
    });
    $('#kids-parent').addEventListener('click', () => {
        if (!hasPassword) { YT.toast('请先解锁儿童模式'); return; }
        $('#set-limit').value = String(getLimit());
        $('#set-pwd').value = '';
        settings.hidden = false;
    });
    $('#settings-close').addEventListener('click', () => { settings.hidden = true; });
    settings.addEventListener('click', e => { if (e.target === settings) settings.hidden = true; });
    $('#settings-lock').addEventListener('click', () => {
        settings.hidden = true;
        stopTicker();
        setUnlocked(false);
        showGate('已锁定', '请输入家长密码重新进入儿童模式', false);
    });
    $('#settings-save').addEventListener('click', async () => {
        const limit = Number($('#set-limit').value);
        localStorage.setItem(LIMIT_KEY, String(limit));
        const newPwd = String($('#set-pwd').value || '').trim();
        if (newPwd) {
            if (!/^\d{4,8}$/.test(newPwd)) { YT.toast('新密码需为 4~8 位数字'); return; }
            try {
                const r = await YT.api.post('/api/kids/access/set', {
                    userId: owner, username: '家长', password: newPwd
                });
                if (!r.success) { YT.toast(r.message || '修改密码失败'); return; }
            } catch (err) { YT.toast('修改密码失败：' + err.message); return; }
        }
        settings.hidden = true;
        try { sessionStorage.removeItem(DEADLINE_KEY); } catch (e) {}
        stopTicker();
        setUnlocked(false);
        // 用新密码重新解锁一次，时长限制立即生效
        showGate('设置已保存', '请重新输入家长密码以应用新的时长限制', false);
        YT.toast('家长设置已保存');
    });

    checkAccess();
})();
