/* 私信页 + 群聊（可直接覆盖版本） */
(async function () {
    const me = YT.user();
    if (!me) {
        try { sessionStorage.setItem('yt_from', 'message.html'); } catch (e) {}
        YT.toast('登录后即可使用私信');
        setTimeout(() => { location.href = 'login.html'; }, 600);
        return;
    }

    const $ = s => document.querySelector(s);
    const peersBox = $('#pm-peers'), msgs = $('#pm-msgs'), head = $('#pm-chat-head'), sideHead = $('#pm-side-head');
    const ta = $('#pm-content'), sendBtn = $('#pm-send');
    const picBtn = $('#pm-pic-btn'), videoBtn = $('#pm-video-btn');
    const picInput = $('#pm-pic-input'), videoInput = $('#pm-video-input');
    const wordBtn = $('#pm-word-btn'), wordInput = $('#pm-word-input');
    const emojiBtn = $('#pm-emoji-btn'), emojiPanel = $('#pm-emoji-panel');
    const bdayBar = $('#pm-bday-bar'), bdayBtn = $('#pm-bday-btn');
    const groupsBox = $('#pm-groups');

    // ---------- 本地镜像 ----------
    const peerKey = 'yt_pm_peers_' + me.userId;
    const hiddenKey = 'yt_pm_hidden_' + me.userId;
    //const groupKey = 'yt_my_groups_' + me.userId;
    //const groupIdsKey = 'yt_my_group_ids_' + me.userId;
//
    const getPeers = () => {
        try { return JSON.parse(localStorage.getItem(peerKey) || '[]'); } catch { return []; }
    };
    const setPeers = arr => localStorage.setItem(peerKey, JSON.stringify(arr.slice(0, 100)));
    const getHidden = () => {
        try { return JSON.parse(localStorage.getItem(hiddenKey) || '[]'); } catch { return []; }
    };
    const setHidden = arr => localStorage.setItem(hiddenKey, JSON.stringify(arr));
    // 只保留这几个缓存键
    const groupKey = 'yt_my_groups_' + me.userId;
    const groupIdsKey = 'yt_my_group_ids_' + me.userId;

    const getMyGroups = () => {
        try { return JSON.parse(localStorage.getItem(groupKey) || '[]'); } catch { return []; }
    };
    const setMyGroups = arr => localStorage.setItem(groupKey, JSON.stringify(arr));
    const getStoredGroupIds = () => {
        try { return JSON.parse(localStorage.getItem(groupIdsKey) || '[]'); } catch { return []; }
    };
    const setStoredGroupIds = ids => localStorage.setItem(groupIdsKey, JSON.stringify(ids));
    // ---------- 群聊辅助函数 ----------
    const getGroupReadTime = (groupId) => Number(localStorage.getItem('yt_group_read_' + me.userId + '_' + groupId) || 0);
    const setGroupReadTime = (groupId) => {
        localStorage.setItem('yt_group_read_' + me.userId + '_' + groupId, Date.now());
        localStorage.removeItem('yt_group_unread_' + me.userId + '_' + groupId);
    };
    const getGroupUnread = (groupId) => Number(localStorage.getItem('yt_group_unread_' + me.userId + '_' + groupId) || 0);
    const setGroupUnread = (groupId, count) => {
        localStorage.setItem('yt_group_unread_' + me.userId + '_' + groupId, count);
    };

    // ---------- 聊天状态 ----------
    let current = null;
    let currentGroup = null;
    let loading = false;
    // AI 任务快照：按群号隔离，不同群可同时 @DeepSeek；同一群内防止重复触发
    // key: String(groupId) -> { groupId, thinkingMsgId, text, done }
    const aiSessions = new Map();
    const WITHDRAW_LIMIT_S = 120;
    let curList = [];

    function localNow() {
        const d = new Date(), p = x => String(x).padStart(2, '0');
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
    }

    function touchPeer(userId, name, lastMsg, lastTime, unread) {
        const arr = getPeers();
        const i = arr.findIndex(p => p.userId === userId);
        const old = i >= 0 ? arr[i] : null;
        if (i >= 0) arr.splice(i, 1);
        arr.unshift({
            userId,
            name: name || (old && old.name) || '',
            lastMsg: lastMsg !== undefined ? String(lastMsg || '') : (old && old.lastMsg) || '',
            lastTime: lastTime || (old && old.lastTime) || '',
            unread: unread !== undefined ? Number(unread) || 0 : (old && old.unread) || 0,
        });
        setPeers(arr);
        setHidden(getHidden().filter(x => x !== userId));
        renderPeers();
    }

    let withdrawRefreshTimer = null;
    function scheduleWithdrawRefresh(list) {
        if (withdrawRefreshTimer) { clearTimeout(withdrawRefreshTimer); withdrawRefreshTimer = null; }
        let next = Infinity;
        const now = Date.now();
        for (const m of list) {
            if (String(m.fromUser) !== me.userId || Number(m.isWithdrawn || 0) === 1) continue;
            const created = new Date(String(m.createTime).replace(' ', 'T')).getTime();
            if (isNaN(created)) continue;
            const end = created + WITHDRAW_LIMIT_S * 1000;
            if (end > now && end < next) next = end;
        }
        if (next === Infinity) return;
        withdrawRefreshTimer = setTimeout(() => {
            withdrawRefreshTimer = null;
            const atBottom = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 40;
            const keepTop = msgs.scrollTop;
            renderMsgs(curList, false);
            if (!atBottom) msgs.scrollTop = keepTop;
        }, next - now + 500);
    }

    // ---------- 渲染 UI ----------
    function renderPeers() {
        const hidden = getHidden();
        const arr = getPeers().filter(p => !hidden.includes(p.userId));
        if (!arr.length) {
            peersBox.innerHTML = '<div class="pm-empty-peers">暂无私信会话<br>收到私信后会显示在这里</div>';
            return;
        }
        peersBox.innerHTML = arr.map(p => `
            <div class="pm-peer ${current && current.userId === p.userId ? 'active' : ''}" data-peer="${YT.esc(p.userId)}">
                ${YT.avatarHtml(p.name || p.userId, p.avatar)}
                <div class="p-txt">
                    <div class="p-name">${YT.esc(p.name || p.userId)}</div>
                    <div class="p-sub">${YT.esc(p.lastMsg || '（无消息）')} · ${YT.timeAgo(p.lastTime)}</div>
                </div>
                ${p.unread > 0 ? `<span class="p-badge">${p.unread > 99 ? '99+' : p.unread}</span>` : ''}
                <button class="p-del" title="从列表隐藏" data-remove="${YT.esc(p.userId)}">&#10005;</button>
            </div>`).join('');
    }

    function renderMyGroups() {
        if (!groupsBox) return;
        const arr = getMyGroups();
        if (!arr.length) {
            groupsBox.innerHTML = '';
            return;
        }
        groupsBox.innerHTML = arr.map(g => {
            const unreadCount = getGroupUnread(g.groupId);
            return `
            <div class="pm-peer ${currentGroup && currentGroup.groupId === g.groupId ? 'active' : ''}" 
                 data-group="${YT.esc(g.groupId)}" data-gname="${YT.esc(g.groupName)}" style="border-left: 3px solid var(--link);">
                <span class="avatar" style="background:var(--link);color:#fff;border-radius:8px;">群</span>
                <div class="p-txt">
                    <div class="p-name">${YT.esc(g.groupName)}</div>
                    <div class="p-sub">群号: ${YT.esc(g.groupId)}</div>
                </div>
                ${unreadCount > 0 ? `<span class="p-badge">${unreadCount > 99 ? '99+' : unreadCount}</span>` : ''}
            </div>`;
        }).join('');
    }

    function emojiSrc(fileName) {
        const f = String(fileName || '');
        // 官方表情走 /emoji/**；用户上传的以 emoji_ 开头，落在 /videos/**
        return f.startsWith('emoji_')
            ? '/videos/' + encodeURIComponent(f)
            : 'emoji/' + encodeURIComponent(f);
    }

    // ---------- 生日祝福消息 ----------
    const BDAY_CAKE_SVG = `<svg class="bday-cake" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 2.2c1.3 1.2 1.8 2.1 1.8 2.8a1.8 1.8 0 0 1-3.6 0c0-.7.5-1.6 1.8-2.8z" fill="currentColor" stroke="none"/>
        <path d="M12 6.7v4.5"/>
        <path d="M4 11.2a2 2 0 0 1 4 0 2 2 0 0 1 4 0 2 2 0 0 1 4 0 2 2 0 0 1 4 0"/>
        <path d="M4 11.2v5.6c0 1 .8 1.8 1.8 1.8h12.4c1 0 1.8-.8 1.8-1.8v-5.6"/>
        <path d="M2.6 20.4h18.8"/>
    </svg>`;

    function bdayBubbleHtml() {
        return `<div class="bubble bday-bubble">${BDAY_CAKE_SVG}
            <div class="bday-title">生日快乐</div>
            <div class="bday-sub">祝你今天开心一整天</div>
        </div>`;
    }

    function confettiBurst() {
        const colors = ['#ff4d4f', '#ffd666', '#52c41a', '#40a9ff', '#b37feb', '#ff85c0'];
        const box = document.createElement('div');
        box.className = 'pm-confetti';
        for (let i = 0; i < 26; i++) {
            const s = document.createElement('i');
            s.style.left = (3 + Math.random() * 94).toFixed(2) + '%';
            s.style.background = colors[i % colors.length];
            s.style.animationDelay = (Math.random() * 0.25).toFixed(2) + 's';
            box.appendChild(s);
        }
        document.body.appendChild(box);
        setTimeout(() => box.remove(), 2400);
    }

    // ---------- 生日祝福：互关 + 对方今天生日才显示按钮 ----------
    function followedIds(r) {
        const rows = r && Array.isArray(r.data) ? r.data : [];
        return rows.map(x => String(YT.pick(x, 'userId', 'user_id') || '')).filter(Boolean);
    }

    async function isMutualFollow(a, b) {
        try {
            const [following, fans] = await Promise.all([
                YT.api.get('/api/user/select/me/follow', { me: a }),
                YT.api.get('/api/user/select/me/fans', { me: a })
            ]);
            return followedIds(following).includes(b) && followedIds(fans).includes(b);
        } catch (e) {
            return false;
        }
    }

    async function refreshBdayBtn() {
        if (!bdayBar) return;
        bdayBar.style.display = 'none';
        if (!current || !current.userId) return;

        const uid = current.userId;
        const sentKey = 'yt-bday-sent-' + me.userId + '-' + uid + '-' + YT.todayMD();
        try { if (localStorage.getItem(sentKey)) return; } catch (e) { }
        try {
            const [bday, mutual] = await Promise.all([YT.birthdayOf(uid), isMutualFollow(me.userId, uid)]);
            if (!current || current.userId !== uid) return;   // 期间切换了会话
            if (mutual && YT.isBirthdayToday(bday)) bdayBar.style.display = '';
        } catch (e) { /* 查询失败就不显示按钮 */ }
    }

    async function sendBirthday() {
        if (!current || loading) return;
        const toUser = current.userId;
        const peerName = current.name || '';

        loading = true;
        if (bdayBtn) bdayBtn.disabled = true;
        if (sendBtn) sendBtn.disabled = true;
        try {
            const r = await YT.api.post('/api/private_message/send', {
                fromUser: me.userId,
                toUser,
                contents: '生日快乐！',
                msgType: 'birthday'
            });
            if (!r || !r.success) { YT.toast((r && r.message) || '发送失败'); return; }

            const nowMsg = {
                msgId: String((r.data && r.data.msgId) || ''),
                fromUser: me.userId,
                toUser,
                contents: '生日快乐！',
                msgType: 'birthday',
                createTime: localNow()
            };
            curList.push(nowMsg);
            appendMsgs([nowMsg], false);
            lastChatSig = chatSig(curList);
            touchPeer(toUser, peerName, '[生日祝福]', nowMsg.createTime);
            confettiBurst();
            try { localStorage.setItem('yt-bday-sent-' + me.userId + '-' + toUser + '-' + YT.todayMD(), '1'); } catch (e) { }
            if (bdayBar) bdayBar.style.display = 'none';   // 已经送过，收起来
            loadInbox();
        } catch (e) {
            YT.toast('发送失败：' + (e.message || '网络错误'));
        } finally {
            loading = false;
            if (bdayBtn) bdayBtn.disabled = false;
            if (sendBtn) sendBtn.disabled = false;
            ta.focus();
        }
    }

    function msgHtml(m, isGroup = false) {
        if (String(m.contents || '').includes('正在阅读群聊并思考')) return '';

        const mine = String(m.fromUser) === me.userId;
        const withdrawn = Number(m.isWithdrawn || 0) === 1;
        const msgId = String(m.msgId || '');
        const time = YT.fmtFull(m.createTime);
        const who = isGroup ? (m.senderName || '群友') : (mine ? '我' : (current ? (current.name || current.userId) : ''));

        let bodyHtml;
        const mtype = String(m.msgType || 'text').toLowerCase();
        const mediaFile = String(m.mediaPath || '');
        if (withdrawn) {
            bodyHtml = `<div class="bubble withdrawn-tip">${mine ? '你撤回了一条消息' : '对方撤回了一条消息'}</div>`;
        } else if (mtype === 'emoji' && mediaFile) {
            bodyHtml = `<div class="bubble emoji" data-emoji-file="${YT.esc(mediaFile)}"><img src="${emojiSrc(mediaFile)}" alt="" loading="lazy"></div>`;
        } else if (mtype === 'image' && mediaFile) {
            bodyHtml = `<div class="bubble media"><img src="${YT.mediaUrl(mediaFile)}" alt="" loading="lazy"></div>`;
        } else if (mtype === 'video' && mediaFile) {
            bodyHtml = `<div class="bubble media"><video controls preload="metadata" playsinline src="${YT.mediaUrl(mediaFile)}"></video></div>`;
        } else if ((mtype === 'word' || mtype === 'doc') && mediaFile) {
            // Word 附件：微信风格文件卡片。contents 格式 "文件名||大小"，拆分后展示
            const raw = String(m.contents || 'Word 文档');
            const bar = raw.lastIndexOf('||');
            const fileName = bar >= 0 ? raw.slice(0, bar) : raw;
            const fileSize = bar >= 0 ? raw.slice(bar + 2) : '';
            const metaHtml = fileSize ? `<div class="pm-file-card-meta">${YT.esc(fileSize)}</div>` : '';
            const fileUrl = YT.mediaUrl(mediaFile);
            bodyHtml = `<div class="bubble file">
                <div class="pm-file-card" role="button" tabindex="0"
                     data-doc-preview="${YT.esc(fileUrl)}" data-doc-name="${YT.esc(fileName)}"
                     title="点击在线浏览 ${YT.esc(fileName)}">
                    <div class="pm-file-card-main">
                        <div class="pm-file-card-name">${YT.esc(fileName)}</div>
                        ${metaHtml}
                        <div class="pm-file-card-src">在线浏览</div>
                    </div>
                    <span class="pm-file-card-icon">
                        <svg viewBox="0 0 44 52" width="40" height="48" aria-hidden="true">
                            <path d="M4 2h24l12 12v34a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#2b579a"/>
                            <path d="M28 2v12h12z" fill="#183f74"/>
                            <text x="22" y="41" text-anchor="middle" font-family="Arial,sans-serif" font-size="26" font-weight="700" fill="#fff">W</text>
                        </svg>
                    </span>
                </div>
                <a class="pm-file-dl" href="${YT.esc(fileUrl)}" download="${YT.esc(fileName)}"
                   title="下载 ${YT.esc(fileName)}" aria-label="下载">↓</a>
            </div>`;
        } else if (mtype === 'birthday') {
            bodyHtml = bdayBubbleHtml();
        } else {
            // bodyHtml = `<div class="bubble">${YT.esc(String(m.contents || ''))}</div>`;
            const rawText = String(m.contents || '');
            // 把文本用 marked 解析成 HTML
            const parsedHtml = window.marked ? window.marked.parse(rawText) : YT.esc(rawText);
            bodyHtml = `<div class="bubble markdown-body">${parsedHtml}</div>`;
        }

        // 撤回 / 删除 / 问 AI 统一收进右键菜单，气泡上不再显示常驻按钮

        if (isGroup) {
            // 头像：优先用群成员真实头像（后端 selectGroupMessage 已带出 senderAvatar），没有才退回首字母
            const avatarHtml = `<div class="pm-group-avatar" onclick="location.href='profile.html?userId=${YT.esc(m.fromUser)}&name=${encodeURIComponent(who)}'" title="查看 ${YT.esc(who)} 的资料">
                ${YT.avatarHtml(who, m.senderAvatar)}
            </div>`;
            return `
            <div class="pm-group-msg-wrap ${mine ? 'me' : ''}" data-msg-id="${YT.esc(msgId)}">
                ${avatarHtml}
                <div class="pm-group-msg-body">
                    <span class="pm-group-name">${YT.esc(who)}</span>
                    <div class="pm-msg ${mine ? 'me' : ''} ${withdrawn ? 'withdrawn' : ''}">
                        ${bodyHtml}
                    </div>
                </div>
            </div>`;
        }

        // 私信也显示双方头像：发送者的头像由后端 selectOurMessage 带出，自己刚发的用本地缓存
        const avatarName = mine ? (me.nickname || me.userId) : (current ? (current.name || m.fromUser) : m.fromUser);
        const avatarSrc = m.senderAvatar || (mine && YT.myAvatar ? YT.myAvatar() : '') || '';
        const avatarHtml = `<div class="pm-chat-avatar" onclick="location.href='profile.html?userId=${YT.esc(m.fromUser)}&name=${encodeURIComponent(avatarName)}'" title="查看 ${YT.esc(avatarName)} 的资料">
            ${YT.avatarHtml(avatarName, avatarSrc)}
        </div>`;

        return `
            <div class="pm-chat-row ${mine ? 'me' : ''}">
                ${avatarHtml}
                <div class="pm-chat-body">
                    <div class="pm-msg ${mine ? 'me' : ''}" data-msg-id="${YT.esc(msgId)}">
                        ${bodyHtml}
                        <span class="m-time">${YT.esc(who)} · ${YT.esc(time)}</span>
                    </div>
                </div>
            </div>`;
    }

    function renderMsgs(list, isGroup = false) {
        curList = list;
        if (!list.length) {
            msgs.innerHTML = '<div class="empty">还没有消息，发第一条吧</div>';
            return;
        }
        let html = '', lastMsgTime = 0;
        for (const m of list) {
            let currentMsgTime = new Date(String(m.createTime || '').replace(' ', 'T')).getTime();
            if (isNaN(currentMsgTime)) currentMsgTime = Date.now();

            if (lastMsgTime === 0 || (currentMsgTime - lastMsgTime) > 5 * 60 * 1000) {
                const d = new Date(currentMsgTime);
                const timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
                html += `<div class="pm-day">${timeStr}</div>`;
            }
            html += msgHtml(m, isGroup);
            lastMsgTime = currentMsgTime;
        }
        msgs.innerHTML = html;
        msgs.scrollTop = msgs.scrollHeight;
        if (!isGroup) scheduleWithdrawRefresh(list);

        // 加上这 3 行
        if (window.MathJax && window.MathJax.typesetPromise) {
            MathJax.typesetPromise([msgs]).catch(err => console.log('MathJax渲染失败', err));
        }
    }
    function appendMsgs(newMsgs, isGroup = false) {
        if (!newMsgs || !newMsgs.length) return;
        let html = '';
        for (const m of newMsgs) {
            html += msgHtml(m, isGroup);
        }
        msgs.insertAdjacentHTML('beforeend', html);
        msgs.scrollTop = msgs.scrollHeight;

        //核心新增：通知 MathJax 渲染新插入的消息（比如历史记录、最终落定在屏幕上的 AI 回复）
        if (window.MathJax && window.MathJax.typesetPromise) {
            MathJax.typesetPromise([msgs]).catch(err => console.log('MathJax渲染失败', err));
        }
    }

    function renderHead() {
        const titleSpan = document.getElementById('pm-chat-title');
        const exitBtn = document.getElementById('btn-exit-group');
        const viewBtn = document.getElementById('btn-view-members'); // 新增按钮

        if (currentGroup) {
            titleSpan.innerHTML = `
                <span class="avatar" style="background:var(--link);color:#fff;border-radius:8px;margin-right:8px;">群</span>
                <b>${YT.esc(currentGroup.groupName)}</b>
                <span class="w-stats">群号: ${YT.esc(currentGroup.groupId)}</span>`;
            exitBtn.style.display = 'block';
            viewBtn.style.display = 'block'; // 显示成员按钮
            return;
        }

        if (!current) {
            titleSpan.textContent = '选择左侧会话开始聊天';
            exitBtn.style.display = 'none';
            viewBtn.style.display = 'none';
            return;
        }

        titleSpan.innerHTML = `
            <span class="avatar" style="margin-right:8px;">${YT.esc((current.name || current.userId).slice(0, 1).toUpperCase())}</span>
            <b>${YT.esc(current.name || '对方')}</b>
            <span class="w-stats">ID: ${YT.esc(current.userId)}</span>`;
        exitBtn.style.display = 'none';
        viewBtn.style.display = 'none'; // 私信时隐藏成员按钮
    }    function previewOf(m) {
        if (Number(m.isWithdrawn || 0) === 1) return '[已撤回]';
        const t = String(m.msgType || 'text').toLowerCase();
        if (t === 'image') return '[图片]';
        if (t === 'video') return '[视频]';
        if (t === 'word' || t === 'doc') return '[Word文档] ' + String(m.contents || '').slice(0, 20);
        if (t === 'emoji') return '[表情]';
        if (t === 'birthday') return '[生日祝福]';
        return String(m.contents || '').slice(0, 30);
    }

    // ---------- 服务器通信与轮询 ----------
    const POLL_MS = 1000;
    let pollTimer = null, pollBusy = false;
    let lastInboxSig = '', lastChatSig = '', lastUnread = -1;
    let lastGroupChatSig = '';

    function inboxSig(rows) {
        return rows.map(r => [
            YT.pick(r, 'peerId', 'peer_id'), YT.pick(r, 'unread'),
            YT.pick(r, 'lastTime', 'last_time'), YT.pick(r, 'lastMsg', 'last_msg'),
            YT.pick(r, 'peerAvatar', 'peer_avatar'),
        ].join('|')).join(';');
    }

    function chatSig(list) {
        const last = list[list.length - 1];
        return list.length + '|' + (last ? (last.msgId || last.createTime) : '');
    }

    function applyInboxRows(rows) {
        const server = rows.map(row => ({
            userId: String(YT.pick(row, 'peerId', 'peer_id') || ''),
            name: String(YT.pick(row, 'peerName', 'peer_name') || ''),
            avatar: String(YT.pick(row, 'peerAvatar', 'peer_avatar') || ''),
            lastMsg: String(YT.pick(row, 'lastMsg', 'last_msg') || '').slice(0, 30),
            lastTime: String(YT.pick(row, 'lastTime', 'last_time') || ''),
            unread: Number(YT.pick(row, 'unread') || 0),
        })).filter(p => p.userId);

        const local = getPeers();
        const merged = server.map(p => {
            const old = local.find(x => x.userId === p.userId);
            const note = old && old.name ? old.name : '';
            return { ...p, name: note || p.name };
        });
        const extra = local.filter(x => !server.some(p => p.userId === x.userId));
        setPeers([...extra, ...merged]);
        setHidden(getHidden().filter(id => {
            const p = merged.find(x => x.userId === id);
            return !(p && p.unread > 0);
        }));
        renderPeers();
    }

    async function loadInbox() {
        try {
            const r = await YT.api.get('/api/private_message/select/inbox', { me: me.userId });
            const rows = Array.isArray(r.data) ? r.data : [];
            lastInboxSig = inboxSig(rows);
            applyInboxRows(rows);
        } catch (e) { renderPeers(); }
    }

    async function syncMyGroups() {
        try {
            const r = await YT.api.get('/api/private_message/select/my/groups', { me: me.userId });
            if (!r || !r.data) return;

            const serverGroups = Array.isArray(r.data) ? r.data : [];
            const myGroups = serverGroups.map(g => ({
                groupId: String(YT.pick(g, 'groupId', 'group_id')),
                groupName: String(YT.pick(g, 'groupName', 'group_name')),
                ownerId: String(YT.pick(g, 'ownerId', 'owner_id')),
                createTime: String(YT.pick(g, 'createTime', 'create_time'))
            }));

            const oldIds = new Set(getStoredGroupIds());
            const newIds = myGroups.map(g => g.groupId);
            const addedIds = newIds.filter(id => !oldIds.has(id));

            if (addedIds.length > 0) {
                console.log('发现新群：', addedIds);
                for (const gid of addedIds) {
                    const g = myGroups.find(x => x.groupId === gid);
                    YT.toast('🔔 你已被拉入新的群聊：' + (g ? g.groupName : '群聊'));
                }
            }

            setStoredGroupIds(newIds);
            setMyGroups(myGroups);
            renderMyGroups();

            if (addedIds.length > 0 && !currentGroup) {
                const firstNew = myGroups.find(g => addedIds.includes(g.groupId));
                if (firstNew) {
                    openGroupChat(firstNew.groupId, firstNew.groupName);
                }
            }

        } catch (e) {
            console.error("同步群列表失败", e);
            YT.toast('同步群列表失败：' + (e && e.message ? e.message : '未知错误'));
        }
    }
    async function refreshUnread() {
        if (!sideHead) return;
        try {
            const r = await YT.api.get('/api/private_message/count/unread', { me: me.userId });
            const n = Number((r.data && r.data.count) || 0);
            if (n === lastUnread) return;
            lastUnread = n;
            let titleSpan = sideHead.querySelector('span');
            if (titleSpan) { titleSpan.textContent = n > 0 ? `私信 · 未读 ${n}` : '私信'; }
        } catch (e) { }
    }

    async function openChat(userId, name) {
        //if (!userId || userId.length !== 13) { YT.toast('用户ID应为13位'); return; }
        if (userId === me.userId) { YT.toast('不能和自己聊天'); return; }

        hideCtxMenu(); removeAskAiBubble();
        currentGroup = null;
        msgs.classList.remove('group-mode'); /* 私信模式：还原默认样式 */
        ta.disabled = false;
        ta.placeholder = '写私信…（Enter 发送，Shift+Enter 换行）';
        sendBtn.disabled = false;
        emojiBtn.disabled = false;
        picBtn.disabled = false;
        videoBtn.disabled = false;
        if (wordBtn) wordBtn.disabled = false;

        current = { userId, name: name || '' };
        if (bdayBar) bdayBar.style.display = 'none';
        renderHead(); renderPeers(); renderMyGroups();

        msgs.innerHTML = '<div class="empty">加载对话…</div>';
        loading = true;
        try {
            const r = await YT.api.get('/api/private_message/select/message', { a: me.userId, b: userId });
            const list = Array.isArray(r.data) ? r.data : [];
            curList = list;
            lastChatSig = chatSig(list);

            const last = list[list.length - 1];
            touchPeer(userId, name, last ? previewOf(last) : undefined, last ? last.createTime : '', 0);

            msgs.innerHTML = '';
            if (!list.length) msgs.innerHTML = '<div class="empty">还没有消息，发第一条吧</div>';
            else appendMsgs(list, false);

            try { await YT.api.post('/api/private_message/read', { me: me.userId, other: userId }); } catch (e) { }
            refreshUnread();
        } catch (e) { msgs.innerHTML = `<div class="empty">加载失败：${YT.esc(e.message)}</div>`; } finally { loading = false; refreshBdayBtn(); }
    }

    async function openGroupChat(groupId, groupName) {
        hideCtxMenu(); removeAskAiBubble();
        current = null;
        currentGroup = { groupId, groupName };
        msgs.classList.add('group-mode'); /* 群聊模式：启用微信样式 */
        if (bdayBar) bdayBar.style.display = 'none';
        ta.disabled = false;
        ta.placeholder = '发送群消息…（Enter 发送）';
        sendBtn.disabled = false;
        emojiBtn.disabled = false;
        picBtn.disabled = false;
        videoBtn.disabled = false;
        // 群聊同样支持 Word 文档附件：group_message 表有 msg_type/media_path 字段，
        // 上传接口放行 doc/docx，入库走 add/group/message，与私信完全一致
        if (wordBtn) wordBtn.disabled = false;
        toggleEmojiPanel(true);
        renderHead(); renderPeers(); renderMyGroups();

        msgs.innerHTML = '<div class="empty">加载群聊消息…</div>';
        try {
            const r = await YT.api.get('/api/private_message/select/group/message', { groupId, me: me.userId });
            const list = Array.isArray(r.data) ? r.data : [];
            const normList = list.map(m => ({
                msgId: YT.pick(m, 'msg_id'),
                fromUser: YT.pick(m, 'from_user'),
                toUser: groupId,
                contents: YT.pick(m, 'contents'),
                msgType: YT.pick(m, 'msg_type') || 'text',
                mediaPath: YT.pick(m, 'media_path'),
                createTime: YT.pick(m, 'create_time'),
                isWithdrawn: Number(YT.pick(m, 'isWithdrawn', 'is_withdrawn') || 0),
                senderAvatar: YT.pick(m, 'senderAvatar', 'sender_avatar'),
                senderName: YT.pick(m, 'senderName', 'sender_name') || (YT.pick(m, 'from_user') === 'AI_BOT' ? 'DeepSeek 助手' : '群友')
            }));

            curList = normList;
            setGroupReadTime(groupId);
            renderMyGroups();

            msgs.innerHTML = '';
            if (!normList.length) msgs.innerHTML = '';
            else appendMsgs(normList, true);

            // 若该群有正在生成的 AI 回复，切回来时用已收集的流式文本恢复思考气泡
            const sess = aiSessions.get(String(groupId));
            if (sess && !sess.done) {
                showThinkingBubble(sess.text || '正在思考...');
            }

            lastGroupChatSig = chatSig(normList);
        } catch (e) {
            msgs.innerHTML = `<div class="empty">群聊加载失败：${YT.esc(e.message)}</div>`;
        }
    }

    // ---------- 表情包（官方库 + 我上传/收藏的） ----------
    const ICO_UPLOAD = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>';
    const ICO_DEL = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

    let emojiCache = null, emojiLoading = false;
    function emojiToolbarHtml() {
        return `<div class="pm-emoji-toolbar">
            <span class="pm-emoji-title">表情包</span>
            <button type="button" class="pm-emoji-upload" id="pm-emoji-upload-btn" title="上传自己的表情（png/jpg/gif/webp，≤2MB）">${ICO_UPLOAD}<span>上传表情</span></button>
        </div>`;
    }
    async function loadEmojiPanel(forceReload) {
        if (emojiLoading) return;
        if (forceReload || !emojiCache) {
            emojiLoading = true;
            try {
                const r = await YT.api.get('/api/private_message/emoji/list', { me: me.userId });
                emojiCache = Array.isArray(r.data) ? r.data : [];
            } catch (e) {
                emojiPanel.innerHTML = emojiToolbarHtml() + '<div class="pm-empty-emoji">表情加载失败，点击重试</div>';
                emojiLoading = false;
                return;
            }
            emojiLoading = false;
        }
        const cells = emojiCache.map(e => {
            const file = String(YT.pick(e, 'fileName', 'file_name') || '');
            const name = String(YT.pick(e, 'name') || '');
            const id = String(YT.pick(e, 'emojiId', 'emoji_id') || '');
            const mine = '1' === String(YT.pick(e, 'mine') ?? '');
            return { file, name, id, mine };
        }).filter(it => it.file).map(it => `
            <div class="pm-emoji-cell">
                <button type="button" class="pm-emoji" data-emoji="${YT.esc(it.file)}" title="${YT.esc(it.name || it.file)}">
                    <img src="${emojiSrc(it.file)}" alt="${YT.esc(it.name || it.file)}" loading="lazy">
                </button>
                ${it.mine && it.id ? `<button type="button" class="pm-emoji-del" data-del-emoji="${YT.esc(it.id)}" title="从我的表情中删除" aria-label="删除我的表情">${ICO_DEL}</button>` : ''}
            </div>`).join('');
        emojiPanel.innerHTML = emojiToolbarHtml() + (cells
            ? `<div class="pm-emoji-cells">${cells}</div>`
            : '<div class="pm-empty-emoji">暂无可用表情，点右上角上传</div>');
    }

    async function uploadMyEmoji(file) {
        if (!file) return;
        if (!/\.(png|jpe?g|gif|webp)$/i.test(file.name)) { YT.toast('表情仅支持 png / jpg / gif / webp'); return; }
        if (file.size > 2 * 1024 * 1024) { YT.toast('表情不能超过 2MB'); return; }
        const form = new FormData();
        form.append('file', file);
        form.append('ownerId', me.userId);
        form.append('rawName', file.name.replace(/\.[^.]+$/, ''));
        try {
            const r = await YT.api.post('/api/private_message/upload/user/emoji', form);
            if (!r || !r.success) { YT.toast((r && r.message) || '上传失败'); return; }
            YT.toast('已添加到「我的表情」');
            await loadEmojiPanel(true);
        } catch (e) { YT.toast('上传失败：' + (e.message || e)); }
    }

    async function deleteMyEmoji(emojiId) {
        if (!emojiId) return;
        if (!confirm('从「我的表情」中删除这张？已发送的历史消息不受影响。')) return;
        try {
            const r = await YT.api.post('/api/private_message/emoji/delete', { emojiId, ownerId: me.userId });
            if (!r || !r.success) { YT.toast((r && r.message) || '删除失败'); return; }
            YT.toast('已删除');
            await loadEmojiPanel(true);
        } catch (e) { YT.toast('删除失败：' + (e.message || e)); }
    }

    async function favoriteEmoji(fileName) {
        if (!fileName) return;
        try {
            const r = await YT.api.post('/api/private_message/emoji/add/from/message', {
                ownerId: me.userId,
                fileName,
                rawName: fileName.replace(/\.[^.]+$/, '')
            });
            if (!r || !r.success) { YT.toast((r && r.message) || '收藏失败'); return; }
            YT.toast('已添加到「我的表情」');
            emojiCache = null;
            if (!emojiPanel.hidden) loadEmojiPanel(true);
        } catch (e) { YT.toast('收藏失败：' + (e.message || e)); }
    }

    function toggleEmojiPanel(forceHide) {
        const show = !forceHide && emojiPanel.hidden;
        emojiPanel.hidden = !show;
        emojiBtn.classList.toggle('on', show);
        if (show) loadEmojiPanel();
    }

    // 文件大小格式化（微信风格：539.5K / 1.2M / 3.0G）
    function fmtFileSize(bytes) {
        const n = Number(bytes) || 0;
        if (n < 1024) return n > 0 ? n + 'B' : '';
        if (n < 1024 * 1024) return (n / 1024).toFixed(1) + 'K';
        if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + 'M';
        return (n / (1024 * 1024 * 1024)).toFixed(1) + 'G';
    }
    function wordContents(file) {
        return file.name + '||' + fmtFileSize(file.size);
    }

    // ---------- 媒体发送 ----------
    async function sendMedia(file) {
        if (!file) return;
        if (loading) return;

        loading = true;
        try {
            const form = new FormData();
            form.append('file', file);

            // 🟢 修改这里：直接传 form，不要加第三个参数
            const r = await YT.api.post('/api/private_message/upload/media', form);

            if (!r || !r.success || !r.data || !r.data.mediaPath) {
                YT.toast(r && r.message ? r.message : '上传失败');
                return;
            }

            const mediaPath = r.data.mediaPath;

            // 根据扩展名区分图片 / 视频 / Word 附件
            const ext = file.name.split('.').pop().toLowerCase();
            const isVideo = ['mp4', 'webm', 'mov', 'm4v'].includes(ext);
            const isWord = ['doc', 'docx'].includes(ext);
            const msgType = isWord ? 'word' : (isVideo ? 'video' : 'image');

            // 这里发送入库的请求，也可以用 FormData 直接发给后端 @ModelAttribute
            const targetForm = new FormData();
            targetForm.append('fromUser', me.userId);
            if (currentGroup) {
                targetForm.append('groupId', currentGroup.groupId);
                targetForm.append('msgType', msgType);
                targetForm.append('mediaPath', mediaPath);
                // Word 文档把原始文件名交给后端存进 contents，用于气泡展示和下载（与私信一致）
                targetForm.append('contents', isWord ? wordContents(file) : '');
            } else {
                targetForm.append('toUser', current.userId);
                targetForm.append('mediaPath', mediaPath);
                targetForm.append('msgType', msgType);
                // Word 文档把「文件名||大小」交给后端存进 contents，用于卡片展示和下载
                targetForm.append('contents', isWord ? wordContents(file) : '');
            }

            // 🟢 入库接口：群聊用 add/group/message，私聊用 send/picture/video
            const res = currentGroup
                ? await YT.api.post('/api/private_message/add/group/message', targetForm)
                : await YT.api.post('/api/private_message/send/picture/video', targetForm);

            if (!res.success) {
                YT.toast(res.message || '发送失败');
                return;
            }

            const nowMsg = {
                msgId: String((res.data && res.data.msgId) || YT.randId()),
                fromUser: me.userId,
                toUser: currentGroup ? currentGroup.groupId : current.userId,
                contents: isWord ? wordContents(file) : '',
                msgType: msgType,
                mediaPath,
                createTime: localNow(),
                senderAvatar: YT.myAvatar ? YT.myAvatar() : '',
                senderName: me.nickname || me.userId
            };

            curList.push(nowMsg);
            appendMsgs([nowMsg], !!currentGroup);

            if (currentGroup) {
                setGroupReadTime(currentGroup.groupId);
                renderMyGroups();
            } else {
                touchPeer(current.userId, current.name, previewOf(nowMsg), nowMsg.createTime);
                loadInbox();
            }

        } catch (e) {
            YT.toast('发送失败：' + e.message);
        } finally {
            loading = false;
            ta.focus();
        }
    }
    async function doSendEmoji(fileName) {
        if (!current && !currentGroup) { YT.toast('请先选择聊天对象或群聊'); return; }
        if (loading) return;
        loading = true; emojiBtn.disabled = true;
        try {
            let r;
            if (currentGroup) {
                r = await YT.api.post('/api/private_message/add/group/message', {
                    groupId: currentGroup.groupId,
                    fromUser: me.userId,
                    contents: '',
                    msgType: 'emoji',
                    mediaPath: fileName
                });
            } else {
                r = await YT.api.post('/api/private_message/send/emoji', {
                    fromUser: me.userId,
                    toUser: current.userId,
                    mediaPath: fileName
                });
            }
            if (!r.success) { YT.toast(r.message || '发送失败'); return; }

            toggleEmojiPanel(true);

            const nowMsg = {
                msgId: String((r.data && r.data.msgId) || ''),
                fromUser: me.userId,
                toUser: currentGroup ? currentGroup.groupId : current.userId,
                contents: '',
                msgType: 'emoji',
                mediaPath: fileName,
                createTime: localNow(),
                senderAvatar: YT.myAvatar ? YT.myAvatar() : '',
                senderName: me.nickname || me.userId
            };

            curList.push(nowMsg);
            appendMsgs([nowMsg], !!currentGroup);

            if (currentGroup) {
                setGroupReadTime(currentGroup.groupId);
                renderMyGroups();
            } else {
                scheduleWithdrawRefresh(curList);
                touchPeer(current.userId, current.name, previewOf(nowMsg), nowMsg.createTime);
                loadInbox();
            }
        } catch (e) {
            YT.toast('发送失败：' + e.message);
        } finally {
            loading = false;
            emojiBtn.disabled = false;
            ta.focus();
        }
    }

    async function doSend() {
        if (currentGroup) {
            const content = ta.value.trim();
            if (!content) { YT.toast('消息不能为空'); return; }
            if (loading) return;

            sendBtn.disabled = true; loading = true;
            try {
                const r = await YT.api.post('/api/private_message/add/group/message', {
                    groupId: currentGroup.groupId,
                    fromUser: me.userId,
                    contents: content,
                    msgType: 'text'
                });
                if (!r.success) { YT.toast(r.message || '发送失败'); return; }

                ta.value = '';
                const nowMsg = {
                    msgId: String((r.data && r.data.msgId) || ''),
                    fromUser: me.userId,
                    toUser: currentGroup.groupId,
                    contents: content,
                    msgType: 'text',
                    createTime: localNow(),
                    senderAvatar: YT.myAvatar ? YT.myAvatar() : '',
                    senderName: me.nickname || me.userId
                };

                curList.push(nowMsg);
                appendMsgs([nowMsg], true);
                setGroupReadTime(currentGroup.groupId);
                renderMyGroups();

                // =========================================================
                // 核心修改：判断是否触发 AI，并根据关键词进行接口分流
                // =========================================================
                const isAiTrigger = content.includes('问问DeepSeek') || content.includes('问问AI') ||
                    content.includes('问问人工智能') || content.includes('DeepSeek') || content.includes('deepseek') ||
                    content.includes('群里都有谁') || content.includes('群成员') || content.includes('所有人');

                if (isAiTrigger) {
                    // 快照发起时的群号：AI 属于这个群，之后用户切到别的会话也不能改变归属
                    const askGroupId = currentGroup.groupId;
                    // 只拦截「同一个群」仍在进行的 AI；不同群互不影响，可并行
                    const running = aiSessions.get(String(askGroupId));
                    if (!running || running.done) {
                        const thinkingMsgId = YT.randId();
                        aiSessions.set(String(askGroupId), { groupId: askGroupId, thinkingMsgId, text: '', done: false });

                        // 插入 UI 思考气泡
                        showThinkingBubble('正在思考...');

                        // 将思考状态写入数据库
                        YT.api.post('/api/private_message/add/group/message', {
                            msgId: thinkingMsgId,
                            groupId: askGroupId,
                            fromUser: 'AI_BOT',
                            contents: '正在阅读群聊并思考...',
                            msgType: 'text'
                        }).then(() => {
                            // 👇 在这里进行路由分流（带上群号快照）
                            if (content.includes('群里都有谁') || content.includes('群成员') || content.includes('所有人')) {
                                triggerGroupMemberAi(nowMsg, thinkingMsgId, askGroupId);
                            } else {
                                triggerGroupAi(nowMsg, thinkingMsgId, askGroupId);
                            }
                        }).catch(e => {
                            console.error('思考状态写入失败', e);
                            aiSessions.delete(String(askGroupId));
                            if (isAiGroupVisible(askGroupId)) removeThinkingBubble();
                            YT.toast('AI 请求提交失败：' + (e.message || ''));
                        });
                    }
                }
            } catch (e) {
                YT.toast('发送失败：' + e.message);
            } finally {
                loading = false; sendBtn.disabled = false; ta.focus();
            }
            return;
        }

        // ---------------- 以下是私信（非群聊）的发送逻辑 ----------------
        if (!current) { YT.toast('请先选择聊天对象'); return; }
        const content = ta.value.trim();
        if (!content) { YT.toast('消息不能为空'); return; }
        if (loading) return;

        sendBtn.disabled = true; loading = true;
        try {
            const r = await YT.api.post('/api/private_message/send', { fromUser: me.userId, toUser: current.userId, contents: content });
            if (!r.success) { YT.toast(r.message || '发送失败'); return; }
            ta.value = '';
            const sentMsgId = String((r.data && r.data.msgId) || '');
            const nowMsg = { msgId: sentMsgId, fromUser: me.userId, toUser: current.userId, contents: content, createTime: localNow() };
            curList.push(nowMsg);
            appendMsgs([nowMsg], false);
            touchPeer(current.userId, current.name, content.slice(0, 30), nowMsg.createTime);
            loadInbox();
        } catch (e) {
            YT.toast('发送失败：' + e.message);
        } finally {
            loading = false; sendBtn.disabled = false; ta.focus();
        }
    }
    // ---------- 撤回 / 删除 ----------
    async function doWithdraw(msgId, node) {
        const inGroup = !!currentGroup;
        try {
            const r = await YT.api.post(inGroup
                ? '/api/private_message/withdraw/private/group/message'
                : '/api/private_message/withdraw/private/message', {
                msgId,
                userId: me.userId,
                timeWithdraw: WITHDRAW_LIMIT_S
            });
            if (!r.success) { YT.toast(r.message || '撤回失败'); return; }

            const idx = curList.findIndex(x => String(x.msgId) === String(msgId));
            if (idx >= 0) curList[idx].isWithdrawn = 1;
            if (node) {
                const bubble = node.querySelector('.bubble');
                if (bubble) {
                    bubble.className = 'bubble withdrawn-tip';
                    bubble.textContent = '消息已撤回';
                }
            }
            renderMsgs(curList, inGroup);
        } catch (e) {
            YT.toast('撤回失败：' + e.message);
        }
    }

    async function doDeleteFromMySide(msgId, node) {
        const inGroup = !!currentGroup;
        try {
            const r = await YT.api.post(inGroup
                ? '/api/private_message/delete/group/message'
                : '/api/private_message/delete/private/message', {
                msgId,
                userId: me.userId
            });
            if (!r.success) { YT.toast(r.message || '删除失败'); return; }

            const idx = curList.findIndex(x => String(x.msgId) === String(msgId));
            if (idx >= 0) curList.splice(idx, 1);
            if (node) node.remove();
            if (!curList.length) {
                msgs.innerHTML = '<div class="empty">还没有消息，发第一条吧</div>';
            }
        } catch (e) {
            YT.toast('删除失败：' + e.message);
        }
    }

    // ---------- 右键菜单：问 AI / 撤回 / 删除 / 收藏表情 ----------
    const ctxMenu = document.createElement('div');
    ctxMenu.id = 'pm-ctx-menu';
    ctxMenu.className = 'pm-ctx-menu';
    ctxMenu.hidden = true;
    document.body.appendChild(ctxMenu);

    let ctxTarget = null;
    let askAbort = null;

    function hideCtxMenu() {
        ctxMenu.hidden = true;
        ctxMenu.innerHTML = '';
        ctxTarget = null;
    }

    // 后端限制：只面向群聊；表情、图片、视频、语音不能问 AI，文本和 doc 文档可以
    function canAskAi(m, isGroup) {
        if (!isGroup) return false;
        if (Number(m.isWithdrawn || 0) === 1) return false;
        const t = String(m.msgType || 'text').toLowerCase();
        return ['', 'text', 'word', 'doc'].includes(t);
    }

    // ---------- 问 AI 悬浮窗（与主页 DeepSeek 助手同款） ----------
    const aiFab = document.getElementById('ai-toggle-btn');
    const aiPanel = document.getElementById('ai-chat-panel');
    const aiContainer = document.getElementById('ai-chat-container');
    const aiHeader = document.getElementById('ai-header');
    const aiCloseBtn = document.getElementById('ai-close-btn');

    const AI_EMPTY = '<div class="ai-message ai-msg"><div class="role">AI</div><div class="content">右键群聊消息，选择「问 AI」</div></div>';
    const AI_ANSWER = '<div class="ai-message ai-msg"><div class="role">AI</div><div class="content" id="pm-ask-ai-content"></div></div>';

    function showAiPanel() {
        if (!aiPanel) return;
        if (aiContainer && !aiContainer.innerHTML.trim()) aiContainer.innerHTML = AI_EMPTY;
        aiPanel.classList.remove('hidden');
    }
    function hideAiPanel() {
        if (aiPanel) aiPanel.classList.add('hidden');
    }

    if (aiFab && aiPanel) {
        if (typeof YT !== 'undefined' && YT.makeDraggable) {
            YT.makeDraggable(aiFab, { storageKey: 'yt_ai_fab_pos', panel: aiPanel });

            const SIZE_KEY = 'yt_ai_panel_size';
            const DEF = { w: 380, h: 600 };
            const clampW = w => Math.max(320, Math.min(Math.round(window.innerWidth * 0.94), w));
            const clampH = h => Math.max(300, Math.min(Math.round(window.innerHeight * 0.9), h));
            const bigSize = () => ({
                w: Math.round(Math.min(window.innerWidth * 0.72, 760)),
                h: Math.round(window.innerHeight * 0.82)
            });
            function applySize(w, h) {
                aiPanel.style.width = clampW(w) + 'px';
                aiPanel.style.height = clampH(h) + 'px';
            }
            function isBig() {
                if (aiPanel.classList.contains('ai-max')) return true;
                const b = bigSize();
                return Math.abs(aiPanel.offsetWidth - clampW(b.w)) < 24 && Math.abs(aiPanel.offsetHeight - clampH(b.h)) < 24;
            }
            function setBig(on) {
                aiPanel.classList.toggle('ai-max', on);
                const s = on ? bigSize() : DEF;
                applySize(s.w, s.h);
                try { localStorage.setItem(SIZE_KEY, JSON.stringify({ w: aiPanel.offsetWidth, h: aiPanel.offsetHeight })); } catch (e) {}
            }
            try {
                const s = JSON.parse(localStorage.getItem(SIZE_KEY) || 'null');
                if (s && s.w && s.h) applySize(s.w, s.h);
            } catch (e) {}
            if (aiHeader) aiHeader.addEventListener('dblclick', e => {
                if (e.target.closest('#ai-close-btn')) return;
                setBig(!isBig());
            });
        }
        aiFab.addEventListener('click', () => {
            if (aiPanel.classList.contains('hidden')) showAiPanel(); else hideAiPanel();
        });
        if (aiCloseBtn) aiCloseBtn.addEventListener('click', hideAiPanel);
    }

    function renderAskAi(text, status) {
        const box = document.getElementById('pm-ask-ai-content');
        if (!box) return;
        if (window.marked) box.innerHTML = window.marked.parse(text || '正在思考...');
        else box.innerHTML = YT.esc(text || '正在思考...').replace(/\n/g, '<br>');
        const st = document.querySelector('#ai-chat-panel .pm-ask-ai-status');
        if (st) st.textContent = status || '';
        if (window.MathJax && window.MathJax.typesetPromise) {
            MathJax.typesetPromise([box]).catch(() => {});
        }
        if (aiContainer) aiContainer.scrollTop = aiContainer.scrollHeight;
    }

    function removeAskAiBubble() {
        if (askAbort) { try { askAbort.abort(); } catch (e) {} askAbort = null; }
        if (aiContainer) aiContainer.innerHTML = '';
        const st = document.querySelector('#ai-chat-panel .pm-ask-ai-status');
        if (st) st.textContent = '';
        hideAiPanel();
    }

    // 兼容纯文本流与 SSE（data: 前缀）
    function sseToText(raw) {
        if (!raw || !raw.trimStart().startsWith('data:')) return raw || '';
        return raw.split(/\r?\n/)
            .filter(l => l.startsWith('data:'))
            .map(l => l.slice(5).replace(/^ /, ''))
            .join('');
    }

    async function askMessage2DeepSeek(groupId, messageId, userId) {
        removeAskAiBubble();
        const abort = new AbortController();
        askAbort = abort;
        if (aiContainer) aiContainer.innerHTML = AI_ANSWER;
        showAiPanel();
        renderAskAi('正在思考...', '正在生成 · 仅你可见');

        let raw = '', full = '';
        try {
            const body = new URLSearchParams({ groupId, messageId, userId });
            const resp = await fetch('/api/private_message/asd/message/to/deepseek', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
                body: body.toString(),
                signal: abort.signal
            });
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const reader = resp.body.getReader();
            const decoder = new TextDecoder('utf-8');
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                raw += decoder.decode(value, { stream: true });
                full = sseToText(raw);
                renderAskAi(full, '正在生成 · 仅你可见');
            }
            raw += decoder.decode();
            full = sseToText(raw);
            renderAskAi(full || '（无回答）', '已完成 · 仅你可见');
        } catch (e) {
            if (e.name === 'AbortError') {
                renderAskAi(full || '（已停止）', '已停止');
            } else {
                renderAskAi('问 AI 失败：' + (e.message || '未知错误'), '请求失败');
            }
        } finally {
            if (askAbort === abort) askAbort = null;
            const stopBtn = document.querySelector('#ai-chat-panel [data-ask-stop]');
            if (stopBtn) stopBtn.style.display = 'none';
        }
    }

    function showCtxMenu(e, node, msgId, m, isGroup) {
        const emojiEl = node.querySelector('.bubble.emoji[data-emoji-file]');
        const emojiFile = emojiEl ? emojiEl.dataset.emojiFile : '';
        const items = [];
        if (canAskAi(m, isGroup)) items.push({ key: 'ai', label: '问 AI' });
        if (emojiFile) items.push({ key: 'fav', label: '收藏到我的表情' });

        const withdrawn = Number(m.isWithdrawn || 0) === 1;
        if (!withdrawn) {
            const created = new Date(String(m.createTime).replace(' ', 'T')).getTime();
            const fresh = !isNaN(created) && (Date.now() - created) / 1000 <= WITHDRAW_LIMIT_S;
            if (String(m.fromUser) === me.userId && fresh) items.push({ key: 'withdraw', label: '撤回' });
            items.push({ key: 'delete', label: '删除', danger: true });
        }
        if (!items.length) { hideCtxMenu(); return; }

        e.preventDefault();
        ctxTarget = { msgId, msg: m, node, isGroup, emojiFile };
        ctxMenu.innerHTML = items.map(it =>
            `<button type="button" class="pm-ctx-item ${it.danger ? 'danger' : ''}" data-ctx="${it.key}">${it.label}</button>`
        ).join('');
        ctxMenu.hidden = false;
        const w = ctxMenu.offsetWidth, h = ctxMenu.offsetHeight;
        ctxMenu.style.left = Math.max(8, Math.min(e.clientX, window.innerWidth - w - 8)) + 'px';
        ctxMenu.style.top = Math.max(8, Math.min(e.clientY, window.innerHeight - h - 8)) + 'px';
    }

    ctxMenu.addEventListener('click', e => {
        const item = e.target.closest('[data-ctx]');
        if (!item || !ctxTarget) return;
        const t = ctxTarget;
        const key = item.dataset.ctx;
        hideCtxMenu();
        if (key === 'ai') askMessage2DeepSeek(currentGroup && currentGroup.groupId, t.msgId, me.userId);
        else if (key === 'fav') favoriteEmoji(t.emojiFile);
        else if (key === 'withdraw') doWithdraw(t.msgId, t.node);
        else if (key === 'delete') doDeleteFromMySide(t.msgId, t.node);
    });
    document.addEventListener('click', e => {
        if (!ctxMenu.hidden && !ctxMenu.contains(e.target)) hideCtxMenu();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') hideCtxMenu(); });
    window.addEventListener('scroll', hideCtxMenu, true);

    // ---------- AI 自动回复 ----------
    const processedAiMsgIds = new Set();

    // 思考气泡的 HTML（DOM 临时节点，不属于 curList 数据）
    function thinkingBubbleHtml(text) {
        const raw = text || '正在思考...';
        const content = window.marked ? window.marked.parse(raw) : YT.esc(raw).replace(/\n/g, '<br>');
        return `<div class="pm-group-msg-wrap" id="typing-ai-bubble">
            <div class="pm-group-avatar"><span class="avatar" style="background:#3ea6ff; color:#fff;">AI</span></div>
            <div class="pm-group-msg-body">
                <span class="pm-group-name">DeepSeek 助手</span>
                <div class="pm-msg"><div class="bubble" style="background:var(--surface-2); border: 1px dashed var(--link); color:var(--text-primary);" id="typing-ai-bubble-content">${content}</div></div>
            </div>
        </div>`;
    }
    function showThinkingBubble(text) {
        if (document.getElementById('typing-ai-bubble')) return;
        msgs.insertAdjacentHTML('beforeend', thinkingBubbleHtml(text));
        msgs.scrollTop = msgs.scrollHeight;
    }
    function removeThinkingBubble() {
        const ghost = document.getElementById('typing-ai-bubble');
        if (ghost) ghost.remove();
    }
    // 当前打开的会话是否就是发起这次 AI 请求的群（切走后不再往界面写流）
    function isAiGroupVisible(groupId) {
        return !!(currentGroup && String(currentGroup.groupId) === String(groupId));
    }

    // ---------- AI 自动回复（普通聊天总结） ----------
    async function triggerGroupAi(triggerMsg, thinkingMsgId, groupId) {
        if (processedAiMsgIds.has(triggerMsg.msgId)) return;
        processedAiMsgIds.add(triggerMsg.msgId);

        const question = `${triggerMsg.senderName} 说：“${triggerMsg.contents}”。请给出你的回答。`;
        let fullText = '';

        try {
            const response = await fetch(`/api/private_message/select/group/message/deepseek?groupId=${encodeURIComponent(groupId)}&question=${encodeURIComponent(question)}`);
            if (!response.ok) throw new Error('网络请求失败');

            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                fullText += chunk;
                const sess = aiSessions.get(String(groupId));
                if (sess) sess.text = fullText;

                // 只有当前仍停留在该群时才更新气泡；切走后 DOM 已销毁，不再写游离节点
                if (isAiGroupVisible(groupId)) {
                    const bubble = document.getElementById('typing-ai-bubble-content');
                    if (bubble) {
                        // 流式输出时用 Marked 解析 Markdown，用 MathJax 渲染公式
                        if (window.marked) {
                            bubble.innerHTML = window.marked.parse(fullText);
                        } else {
                            bubble.innerHTML = YT.esc(fullText).replace(/\n/g, '<br>');
                        }
                        if (window.MathJax && window.MathJax.typesetPromise) {
                            MathJax.typesetPromise([bubble]).catch(err => console.log('MathJax渲染失败', err));
                        }
                        msgs.scrollTop = msgs.scrollHeight;
                    }
                }
            }

            if (fullText.trim()) {
                const aiReplyMsgId = YT.randId();

                // 入库用快照群号，绝不用 currentGroup（用户可能已经切走）
                const r = await YT.api.post('/api/private_message/add/group/message', {
                    msgId: aiReplyMsgId,
                    groupId: groupId,
                    fromUser: 'AI_BOT',
                    contents: fullText.trim(),
                    msgType: 'text'
                });

                if (r.success) {
                    if (thinkingMsgId) {
                        // 思考消息写入的是群聊表，删除必须走群聊接口
                        YT.api.post('/api/private_message/delete/group/message', { msgId: thinkingMsgId, userId: me.userId }).catch(() => {});
                    }

                    // 仍在该群：就地用最终回复替换气泡；已切走则由轮询在切回时显示
                    if (isAiGroupVisible(groupId)) {
                        removeThinkingBubble();
                        const aiMsg = {
                            msgId: aiReplyMsgId,
                            fromUser: 'AI_BOT',
                            toUser: groupId,
                            contents: fullText.trim(),
                            msgType: 'text',
                            createTime: localNow(),
                            senderName: 'DeepSeek 助手'
                        };

                        curList = curList.filter(m => String(m.msgId) !== String(thinkingMsgId));
                        curList = curList.filter(m => String(m.msgId) !== String(aiReplyMsgId));
                        curList.push(aiMsg);

                        appendMsgs([aiMsg], true);
                        lastGroupChatSig = chatSig(curList);
                    }
                } else {
                    YT.toast('AI 消息入库失败: ' + (r.message || '未知错误'));
                }
            }
        } catch (e) {
            console.error('AI 回复出错', e);
            if (isAiGroupVisible(groupId)) {
                const bubble = document.getElementById('typing-ai-bubble-content');
                if (bubble) bubble.innerText = 'AI 出错了：' + e.message;
            }
        } finally {
            const sess = aiSessions.get(String(groupId));
            if (sess) sess.done = true;
            // 稍后删除，让切回群聊时能读到最终的完整文本；轮询发现回复后也会清理
            setTimeout(() => aiSessions.delete(String(groupId)), 30000);
            if (isAiGroupVisible(groupId)) removeThinkingBubble();
        }
    }    // ---------- AI 查询群成员 ----------
    // ---------- AI 查询群成员 ----------
    async function triggerGroupMemberAi(triggerMsg, thinkingMsgId, groupId) {
        const question = `${triggerMsg.senderName} 说：“${triggerMsg.contents}”。请回答。`;
        let fullText = '';

        try {
            const response = await fetch(`/api/private_message/analyze/private/message/member?groupId=${encodeURIComponent(groupId)}&question=${encodeURIComponent(question)}`);
            if (!response.ok) throw new Error('网络请求失败');

            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                fullText += chunk;
                const sess = aiSessions.get(String(groupId));
                if (sess) sess.text = fullText;

                if (isAiGroupVisible(groupId)) {
                    const bubble = document.getElementById('typing-ai-bubble-content');
                    if (bubble) {
                        // 流式输出时用 Marked 解析 Markdown，用 MathJax 渲染公式
                        if (window.marked) {
                            bubble.innerHTML = window.marked.parse(fullText);
                        } else {
                            bubble.innerHTML = YT.esc(fullText).replace(/\n/g, '<br>');
                        }
                        if (window.MathJax && window.MathJax.typesetPromise) {
                            MathJax.typesetPromise([bubble]).catch(err => console.log('MathJax渲染失败', err));
                        }
                        msgs.scrollTop = msgs.scrollHeight;
                    }
                }
            }

            if (fullText.trim()) {
                const aiReplyMsgId = YT.randId();

                const r = await YT.api.post('/api/private_message/add/group/message', {
                    msgId: aiReplyMsgId,
                    groupId: groupId,
                    fromUser: 'AI_BOT',
                    contents: fullText.trim(),
                    msgType: 'text'
                });

                if (r.success) {
                    if (thinkingMsgId) {
                        // 思考消息写入的是群聊表，删除必须走群聊接口
                        YT.api.post('/api/private_message/delete/group/message', { msgId: thinkingMsgId, userId: me.userId }).catch(() => {});
                    }

                    if (isAiGroupVisible(groupId)) {
                        removeThinkingBubble();
                        const aiMsg = {
                            msgId: aiReplyMsgId,
                            fromUser: 'AI_BOT',
                            toUser: groupId,
                            contents: fullText.trim(),
                            msgType: 'text',
                            createTime: localNow(),
                            senderName: 'DeepSeek 助手'
                        };

                        curList = curList.filter(m => String(m.msgId) !== String(thinkingMsgId));
                        curList = curList.filter(m => String(m.msgId) !== String(aiReplyMsgId));
                        curList.push(aiMsg);

                        appendMsgs([aiMsg], true);
                        lastGroupChatSig = chatSig(curList);
                    }
                }
            }
        } catch (e) {
            console.error('AI 查询群成员出错', e);
            if (isAiGroupVisible(groupId)) {
                const bubble = document.getElementById('typing-ai-bubble-content');
                if (bubble) bubble.innerText = 'AI 出错了：' + e.message;
            }
        } finally {
            const sess = aiSessions.get(String(groupId));
            if (sess) sess.done = true;
            // 稍后删除，让切回群聊时能读到最终的完整文本；轮询发现回复后也会清理
            setTimeout(() => aiSessions.delete(String(groupId)), 30000);
            if (isAiGroupVisible(groupId)) removeThinkingBubble();
        }
    }    // ---------- 轮询 ----------
    async function pollOnce() {
        // AI 生成期间不再阻塞轮询：用户可能切到别的会话，仍需正常收发消息；
        // AI 回复最终会入库，切回原群时靠签名变化自然显示出来。
        if (loading) return;

        syncMyGroups();

        if (currentGroup) {
            try {
                const peerId = currentGroup.groupId;
                const r = await YT.api.get('/api/private_message/select/group/message', { groupId: peerId, me: me.userId });
                const list = Array.isArray(r.data) ? r.data : [];
                const normList = list.map(m => ({
                    msgId: YT.pick(m, 'msg_id'), fromUser: YT.pick(m, 'from_user'), toUser: peerId,
                    contents: YT.pick(m, 'contents'), msgType: YT.pick(m, 'msg_type') || 'text',
                    mediaPath: YT.pick(m, 'media_path'), createTime: YT.pick(m, 'create_time'),
                    isWithdrawn: Number(YT.pick(m, 'isWithdrawn', 'is_withdrawn') || 0),
                    senderAvatar: YT.pick(m, 'senderAvatar', 'sender_avatar'),
                    senderName: YT.pick(m, 'senderName', 'sender_name') || (YT.pick(m, 'from_user') === 'AI_BOT' ? 'DeepSeek 助手' : '群友')
                }));

                const sig = normList.length + '|' + (normList.length ? normList[normList.length - 1].msgId : '')
                    + '|' + normList.filter(m => m.isWithdrawn).length;

                if (sig !== lastGroupChatSig) {
                    const existingIds = new Set(curList.map(x => x.msgId));
                    const newMsgs = normList.filter(m => !existingIds.has(m.msgId));

                    if (newMsgs.length > 0) {
                        newMsgs.forEach(m => {
                            if (String(m.fromUser) === 'AI_BOT' && String(m.contents).includes('正在阅读群聊并思考')) {
                                // 别人/其它设备的思考中消息：重建气泡，内容用本地 session 的流式文本（若有）
                                const sess = aiSessions.get(String(peerId));
                                const liveText = (sess && !sess.done && sess.text)
                                    ? sess.text : '正在阅读群聊并思考...';
                                showThinkingBubble(liveText);
                            } else {
                                appendMsgs([m], true);
                            }
                        });

                        curList.push(...newMsgs);
                    } else {
                        // 没有新消息，但别人撤回了消息：把受影响的气泡就地重绘成"已撤回"
                        for (const m of normList) {
                            const old = curList.find(x => String(x.msgId) === String(m.msgId));
                            if (!old || !!old.isWithdrawn === !!m.isWithdrawn) continue;
                            Object.assign(old, m);
                            const node = msgs.querySelector('[data-msg-id="' + String(m.msgId).replace(/"/g, '\\"') + '"]');
                            if (node) node.outerHTML = msgHtml(m, true);
                        }
                    }

                    lastGroupChatSig = sig;
                    setGroupReadTime(peerId);
                    renderMyGroups();

                    const lastMsg = normList[normList.length - 1];
                    if (lastMsg && String(lastMsg.fromUser) === 'AI_BOT' && !String(lastMsg.contents).includes('正在阅读群聊并思考')) {
                        removeThinkingBubble();
                        // 轮询先于 AI 函数结束发现最终回复（例如曾切走过）：收尾该群 session
                        const sess = aiSessions.get(String(peerId));
                        if (sess) sess.done = true;
                    }
                }
            } catch (e) { console.error("群聊轮询失败", e); }
            return;
        }

        const peerId = current ? current.userId : null;
        if (!peerId) return;

        const [inboxR, unreadR, chatR] = await Promise.all([
            YT.api.get('/api/private_message/select/inbox', { me: me.userId }).catch(() => null),
            YT.api.get('/api/private_message/count/unread', { me: me.userId }).catch(() => null),
            YT.api.get('/api/private_message/select/message', { a: me.userId, b: peerId }).catch(() => null),
        ]);

        if (chatR) {
            const list = Array.isArray(chatR.data) ? chatR.data : [];
            const sig = list.length + '|' + (list.length ? (list[list.length - 1].msg_id || list[list.length - 1].msgId) : '');
            if (sig !== lastChatSig) {
                const existingIds = new Set(curList.map(x => String(x.msgId)));
                const newMsgs = list.filter(m => !existingIds.has(String(YT.pick(m, 'msg_id', 'msgId'))));
                // 修改
                if (newMsgs.length > 0) {
                    appendMsgs(newMsgs, false);
                    curList.push(...newMsgs);

                    // 检查是否有 AI_BOT 发来的生日祝福
                    const hasAiBday = newMsgs.some(m =>
                        String(m.fromUser) === 'AI_BOT' &&
                        (String(m.contents).includes('生日') || String(m.contents).includes('快乐'))
                    );
                    if (hasAiBday) {
                        confettiBurst(); // 撒彩带
                    }
                }
                lastChatSig = sig;
                try { await YT.api.post('/api/private_message/read', { me: me.userId, other: peerId }); } catch (e) { }
            }
        }

        if (inboxR) {
            const rows = Array.isArray(inboxR.data) ? inboxR.data : [];
            const sig = inboxSig(rows);
            if (sig !== lastInboxSig) {
                lastInboxSig = sig;
                applyInboxRows(rows);
            }
        }

        if (unreadR) {
            const n = Number((unreadR.data && unreadR.data.count) || 0);
            if (n !== lastUnread) {
                lastUnread = n;
                if (sideHead) {
                    const titleSpan = sideHead.querySelector('span');
                    if (titleSpan) titleSpan.textContent = n > 0 ? `私信 · 未读 ${n}` : '私信';
                }
            }
        }
    }

    function schedulePoll() {
        if (document.hidden) { pollTimer = null; return; }
        pollTimer = setTimeout(async () => {
            if (!pollBusy && !document.hidden) {
                pollBusy = true; try { await pollOnce(); } catch (e) {} finally { pollBusy = false; }
            }
            schedulePoll();
        }, POLL_MS);
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
        } else if (!pollTimer) {
            pollOnce().catch(() => {});
            schedulePoll();
        }
    });

    // ---------- 事件绑定 ----------
    // 悬浮窗底部按钮
    document.addEventListener('click', e => {
        const stop = e.target.closest('[data-ask-stop]');
        if (stop) { if (askAbort) askAbort.abort(); return; }
        const close = e.target.closest('[data-ask-close]');
        if (close) { hideAiPanel(); return; }
        const copy = e.target.closest('[data-ask-copy]');
        if (copy) {
            const text = document.getElementById('pm-ask-ai-content')?.innerText || '';
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(() => YT.toast('已复制')).catch(() => YT.toast('复制失败'));
            } else YT.toast('当前浏览器不支持复制');
        }
    });

    ta.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); }
    });
    sendBtn.addEventListener('click', doSend);
    if (bdayBtn) bdayBtn.addEventListener('click', sendBirthday);

    picBtn.addEventListener('click', () => { picInput.value = ''; picInput.click(); });
    videoBtn.addEventListener('click', () => { videoInput.value = ''; videoInput.click(); });

    picInput.addEventListener('change', () => {
        const f = picInput.files[0];
        picInput.value = '';
        if (f) sendMedia(f);
    });
    videoInput.addEventListener('change', () => {
        const f = videoInput.files[0];
        videoInput.value = '';
        if (f) sendMedia(f);
    });

    // Word 文档附件（仅私信；群聊里按钮置灰）
    if (wordBtn && wordInput) {
        wordBtn.addEventListener('click', () => { wordInput.value = ''; wordInput.click(); });
        wordInput.addEventListener('change', () => {
            const f = wordInput.files[0];
            wordInput.value = '';
            if (!f) return;
            if (!/\.(doc|docx)$/i.test(f.name)) { YT.toast('只支持 doc / docx 文档'); return; }
            if (f.size > 100 * 1024 * 1024) { YT.toast('文档不能超过 100MB'); return; }
            sendMedia(f);
        });
    }

    emojiBtn.addEventListener('click', () => { toggleEmojiPanel(); });
    emojiPanel.addEventListener('click', e => {
        if (e.target.closest('.pm-empty-emoji')) { loadEmojiPanel(true); return; }
        if (e.target.closest('#pm-emoji-upload-btn')) { const f = $('#pm-emoji-input'); if (f) f.click(); return; }
        const delBtn = e.target.closest('[data-del-emoji]');
        if (delBtn) { e.stopPropagation(); deleteMyEmoji(delBtn.dataset.delEmoji); return; }
        const cell = e.target.closest('[data-emoji]');
        if (cell) doSendEmoji(cell.dataset.emoji);
    });
    const emojiInput = $('#pm-emoji-input');
    if (emojiInput) {
        emojiInput.addEventListener('change', () => {
            const f = emojiInput.files && emojiInput.files[0];
            emojiInput.value = '';
            if (f) uploadMyEmoji(f);
        });
    }
    // 右键消息 -> 问 AI / 收藏表情 / 撤回 / 删除
    if (msgs) {
        msgs.addEventListener('contextmenu', e => {
            if (e.target.closest('#ai-chat-panel') || e.target.closest('#ai-toggle-btn')) return;
            const node = e.target.closest('[data-msg-id]');
            if (!node) { hideCtxMenu(); return; }
            const msgId = node.dataset.msgId;
            const m = curList.find(x => String(x.msgId) === String(msgId));
            if (!m) { hideCtxMenu(); return; }
            showCtxMenu(e, node, msgId, m, !!currentGroup);
        });
    }

    document.addEventListener('click', e => {
        if (emojiPanel.hidden) return;
        if (!emojiPanel.contains(e.target) && !emojiBtn.contains(e.target)) toggleEmojiPanel(true);
    });

    // ---------- Word 在线预览（Mammoth：docx -> HTML）----------
    const docModal = document.getElementById('doc-viewer-modal');
    const docBody = document.getElementById('doc-viewer-body');
    const docTitle = document.getElementById('doc-viewer-title');
    const docDownload = document.getElementById('doc-viewer-download');
    const docClose = document.getElementById('doc-viewer-close');

    function closeDocViewer() {
        if (!docModal) return;
        docModal.style.display = 'none';
        if (docBody) docBody.innerHTML = '<div class="doc-viewer-loading">正在加载文档…</div>';
    }
    async function openDocViewer(url, name) {
        if (!docModal || !url) return;
        docModal.style.display = 'flex';
        if (docTitle) docTitle.textContent = name || '文档预览';
        if (docDownload) { docDownload.href = url; docDownload.setAttribute('download', name || 'document.docx'); }
        if (docBody) docBody.innerHTML = '<div class="doc-viewer-loading">正在加载文档…</div>';

        // .doc（老二进制格式）Mammoth 不支持，给出明确提示并引导下载
        if (/\.doc$/i.test(name || '') && !/\.docx$/i.test(name || '')) {
            docBody.innerHTML = '<div class="doc-viewer-loading">旧版 .doc 格式无法在线预览，请点击右上角「下载」后用本地软件打开。</div>';
            return;
        }
        if (!window.mammoth || !window.mammoth.convertToHtml) {
            docBody.innerHTML = '<div class="doc-viewer-loading">预览组件加载失败（请检查网络），你仍可点击右上角「下载」查看文档。</div>';
            return;
        }
        try {
            const resp = await fetch(url);
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const buf = await resp.arrayBuffer();
            const result = await window.mammoth.convertToHtml({ arrayBuffer: buf });
            docBody.innerHTML = '<div class="doc-viewer-page">' + (result.value || '<p style="color:#888;">（文档无内容）</p>') + '</div>';
            // 文档内图片可能带相对路径，转成绝对地址（若同源则无需处理）
            docBody.querySelectorAll('img').forEach(img => {
                const src = img.getAttribute('src') || '';
                if (src && !/^(https?:|data:|blob:|\/)/i.test(src)) {
                    img.src = new URL(src, location.href).href;
                }
            });
        } catch (e) {
            docBody.innerHTML = '<div class="doc-viewer-loading">预览失败：' + YT.esc(e.message || '未知错误')
                + '<br>请点击右上角「下载」查看文档。</div>';
        }
    }
    if (docClose) docClose.addEventListener('click', closeDocViewer);
    if (docModal) docModal.addEventListener('click', e => { if (e.target === docModal) closeDocViewer(); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && docModal && docModal.style.display !== 'none') closeDocViewer();
    });
    // 卡片主体点击/回车 -> 在线预览；下载按钮是独立 <a>，不会触发这里
    msgs.addEventListener('click', e => {
        const card = e.target.closest('[data-doc-preview]');
        if (card) openDocViewer(card.dataset.docPreview, card.dataset.docName);
    });
    msgs.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const card = e.target.closest('[data-doc-preview]');
        if (card) { e.preventDefault(); openDocViewer(card.dataset.docPreview, card.dataset.docName); }
    });

    peersBox.addEventListener('click', e => {
        const rm = e.target.closest('[data-remove]');
        if (rm) {
            e.stopPropagation();
            const id = rm.dataset.remove;
            const arr = getHidden();
            if (!arr.includes(id)) { arr.push(id); setHidden(arr); }
            if (current && current.userId === id) {
                current = null;
                renderHead();
                msgs.innerHTML = '<div class="empty">还没有打开任何对话</div>';
            }
            renderPeers();
            return;
        }

        const row = e.target.closest('[data-peer]');
        if (row) {
            const p = getPeers().find(x => x.userId === row.dataset.peer);
            openChat(row.dataset.peer, p ? p.name : '');
        }
    });

    if (groupsBox) {
        groupsBox.addEventListener('click', e => {
            const row = e.target.closest('[data-group]');
            if (row) openGroupChat(row.dataset.group, row.dataset.gname);
        });
    }
    // ---------- 查看群成员逻辑 ----------
    const btnViewMembers = document.getElementById('btn-view-members');
    const membersModal = document.getElementById('members-modal');
    const membersListBox = document.getElementById('members-list-box');
    const btnCloseMembers = document.getElementById('close-members-modal');

    if (btnCloseMembers) {
        btnCloseMembers.onclick = () => membersModal.style.display = 'none';
    }
    // 点击遮罩层也可以关闭
    if (membersModal) {
        membersModal.onclick = (e) => {
            if (e.target === membersModal) membersModal.style.display = 'none';
        };
    }

    if (btnViewMembers) {
        btnViewMembers.onclick = async function () {
            if (!currentGroup) return;

            membersModal.style.display = 'flex';
            membersListBox.innerHTML = '<div class="empty" style="padding:10px;">加载中…</div>';

            try {
                // 调用你刚刚写好的后端接口
                const r = await YT.api.get('/api/private_message/select/group/member', {
                    groupId: currentGroup.groupId
                });

                if (r.success && Array.isArray(r.data)) {
                    const members = r.data;
                    if (!members.length) {
                        membersListBox.innerHTML = '<div class="empty" style="padding:10px;">群里空无一人</div>';
                        return;
                    }

                    // 渲染列表（这里用复用的 user-card 样式）
                    membersListBox.innerHTML = members.map(m => {
                        const uid = String(YT.pick(m, 'userId', 'user_id'));
                        const name = String(YT.pick(m, 'nickname', 'nick_name') || uid);
                        const avatar = String(YT.pick(m, 'avatar') || '');
                        const isAI = uid === 'AI_BOT';

                        // AI_BOT 给它一个特殊颜色
                        const avatarStyle = isAI ? 'background:#3ea6ff; color:#fff;' : '';
                        const aiTag = isAI ? ' <span style="font-size:10px; background:var(--link); color:#fff; padding:1px 4px; border-radius:4px; margin-left:4px;">AI</span>' : '';

                        return `
                        <div class="user-card" style="cursor:default;">
                            <span class="avatar" style="${avatarStyle}">
                                ${avatar ? `<img src="${YT.mediaUrl(avatar)}" alt="">` : YT.esc(name.slice(0, 1).toUpperCase())}
                            </span>
                            <div class="uc-txt">
                                <div class="uc-name">${YT.esc(name)}${aiTag}</div>
                                <div class="w-stats">ID: ${YT.esc(uid)}</div>
                            </div>
                        </div>`;
                    }).join('');
                } else {
                    membersListBox.innerHTML = '<div class="empty" style="padding:10px;">获取成员失败</div>';
                }
            } catch (e) {
                membersListBox.innerHTML = `<div class="empty" style="padding:10px;">网络错误：${YT.esc(e.message)}</div>`;
            }
        };
    }
    // ---------- 退出群聊逻辑 ----------
    const btnExitGroup = document.getElementById('btn-exit-group');
    if (btnExitGroup) {
        btnExitGroup.onclick = async function () {
            if (!currentGroup) return;

            if (!confirm(`确定要退出群聊「${currentGroup.groupName}」吗？`)) {
                return;
            }

            btnExitGroup.disabled = true;
            btnExitGroup.textContent = '处理中...';

            try {
                // 调用你刚刚写好的后端退群接口
                const r = await YT.api.post('/api/private_message/exit/group', {
                    groupId: currentGroup.groupId,
                    userId: me.userId
                });

                if (r.success) {
                    YT.toast(r.message || '已退出群聊');

                    // 1. 清理本地缓存中的群信息
                    const newGroups = getMyGroups().filter(g => g.groupId !== currentGroup.groupId);
                    setMyGroups(newGroups);

                    // 2. 清理已读/未读记录
                    localStorage.removeItem('yt_group_read_' + me.userId + '_' + currentGroup.groupId);
                    localStorage.removeItem('yt_group_unread_' + me.userId + '_' + currentGroup.groupId);

                    // 3. 重置当前聊天状态
                    currentGroup = null;
                    renderHead();
                    renderMyGroups();
                    renderPeers();

                    // 4. 清空右侧聊天框
                    msgs.innerHTML = '<div class="empty">你已退出该群聊</div>';
                    sendBtn.disabled = true;
                    ta.disabled = true;
                    ta.placeholder = '已退出群聊';
                } else {
                    YT.toast(r.message || '退群失败');
                }
            } catch (e) {
                YT.toast('网络错误：' + e.message);
            } finally {
                btnExitGroup.disabled = false;
                btnExitGroup.textContent = '退出群聊';
            }
        };
    }
    // ---------- 建群逻辑 ----------
    const btnCreateGroup = document.getElementById('btn-create-group');
    if (btnCreateGroup) {
        btnCreateGroup.onclick = function (e) {
            e.preventDefault();
            const modal = document.getElementById('group-modal');
            if (modal) {
                modal.style.display = 'flex';
                document.getElementById('new-group-name').value = '';
                document.getElementById('new-group-members').value = '';
            }
        };
    }

    const btnCancelGroup = document.getElementById('cancel-group');
    if (btnCancelGroup) {
        btnCancelGroup.onclick = function (e) {
            e.preventDefault();
            const modal = document.getElementById('group-modal');
            if (modal) modal.style.display = 'none';
        };
    }

    const btnSubmitGroup = document.getElementById('submit-group');
    if (btnSubmitGroup) {
        btnSubmitGroup.onclick = async function (e) {
            e.preventDefault();
            const groupName = document.getElementById('new-group-name').value.trim();
            const membersStr = document.getElementById('new-group-members').value.trim();

            if (!groupName) {
                return YT.toast('请输入群名称');
            }

            btnSubmitGroup.disabled = true;
            btnSubmitGroup.textContent = '创建中...';

            try {
                const r = await YT.api.post('/api/private_message/establish/group', {
                    groupName: groupName,
                    ownerId: me.userId
                });

                if (r.success && r.data && r.data.groupId) {
                    const newGroupId = r.data.groupId;

                    if (membersStr) {
                        const memberIds = membersStr.split(',').map(s => s.trim()).filter(s => s);
                        for (const uid of memberIds) {
                            try {
                                const addRes = await YT.api.post('/api/private_message/add/member', {
                                    groupId: newGroupId,
                                    userId: uid,
                                    fromUser: me.userId
                                });
                                if (!addRes.success) {
                                    alert("拉 " + uid + " 失败: " + (addRes.message || "未知错误"));
                                } else {
                                    console.log("拉人成功: " + uid);
                                }
                            } catch (err) {
                                alert("网络错误，拉 " + uid + " 失败");
                            }
                        }
                    }

                    YT.toast('群聊创建成功！');
                    document.getElementById('group-modal').style.display = 'none';

                    await syncMyGroups();
                    openGroupChat(newGroupId, groupName);
                } else {
                    YT.toast(r.message || '创建群聊失败');
                }
            } catch (err) {
                YT.toast('请求失败：' + err.message);
            } finally {
                btnSubmitGroup.disabled = false;
                btnSubmitGroup.textContent = '创建';
            }
        };
    }


    //这两行用于测试清理缓存
    //localStorage.removeItem('yt_my_groups_' + me.userId);
    //localStorage.removeItem('yt_my_group_ids_' + me.userId);
    //强制重新刷新前端
    //async function forceSyncGroups() {
    //    try {
    //        const r = await YT.api.get('/api/private_message/select/my/groups', { me: me.userId });
    //        console.log('真实群列表', r);
    //        const serverGroups = Array.isArray(r.data) ? r.data : [];
    //        const myGroups = serverGroups.map(g => ({
    //            groupId: String(YT.pick(g, 'groupId', 'group_id')),
    //            groupName: String(YT.pick(g, 'groupName', 'group_name')),
    //            ownerId: String(YT.pick(g, 'ownerId', 'owner_id')),
    //            createTime: String(YT.pick(g, 'createTime', 'create_time'))
    //        }));
    //        localStorage.setItem('yt_my_groups_' + me.userId, JSON.stringify(myGroups));
    //        localStorage.setItem('yt_my_group_ids_' + me.userId, JSON.stringify(myGroups.map(g => g.groupId)));
    //        renderMyGroups();
    //    } catch (e) {
    //        console.error('强制同步群失败', e);
    //    }
    //}













    renderPeers();
    renderMyGroups();

    renderPeers();
    renderMyGroups();

    (async () => {
        await Promise.all([loadInbox(), refreshUnread(), syncMyGroups()]);

        //新增：检查 URL 里是否带有 peer 参数（从主页或播放页跳转过来）
        const qs = new URLSearchParams(location.search);
        const peerId = qs.get('peer');
        const peerName = qs.get('name');

        if (peerId) {
            // 清空 URL 参数，防止刷新一直弹
            window.history.replaceState({}, '', 'message.html');
            // 自动打开与对方的聊天窗口
            openChat(peerId, peerName || '');
        }

        schedulePoll();
    })();
})();