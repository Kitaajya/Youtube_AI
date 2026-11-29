/* 账号与小号管理页（accounts.html）
 *
 * 依赖后端（UserInformationController）：
 *   GET    /api/user/select/accounts?userId=   该账号所在手机号下的全部账号，大号在最前（只读，新增的接口）
 *   POST   /api/user/check/nickname            昵称违禁词校验（nickname + userId）
 *   POST   /api/user/add/account               添加小号（userId 由前端生成 13 位，phone 沿用当前账号）
 *   DELETE /api/user/delete/account            删除小号（userId + phone）
 *
 * 规则（与后端 SQL 保持一致，前端只做提示，最终以后端为准）：
 *   - 一个手机号最多 6 个账号 = 1 个大号 + 最多 5 个小号
 *   - 大号 = 同手机号下「最早创建」的账号，不能删除
 *   - 只能删同手机号下的非大号账号
 */
(async function () {
    const me = YT.user();
    if (!YT.requireLogin('登录后管理你的账号与小号')) return;

    const $ = s => document.querySelector(s);
    const listEl      = $('#acc-list');
    const phoneEl     = $('#acc-phone');
    const phoneInline = $('#acc-phone-inline');
    const countEl     = $('#acc-count');
    const barEl       = $('#acc-bar');
    const limitTipEl  = $('#acc-limit-tip');
    const formEl      = $('#acc-form');
    const formCard    = $('#acc-form-card');
    const submitBtn   = $('#acc-submit');
    const tipEl       = $('#acc-form-tip');
    const modal       = $('#acc-modal');
    const delOkBtn    = $('#del-ok');

    const state = {
        accounts: [],
        phone: '',
        max: 6,
        mainUserId: '',
        busy: false,
        // 列表没成功拉到之前不允许提交：否则用户填完表单才被「没拿到手机号」挡住，很挫败
        ready: false,
    };

    const str = v => (v === null || v === undefined) ? '' : String(v);
    // Result{code,success,message,data}：code=200 且 success 不为 false 才算成功
    const isOk = r => !!r && r.code === 200 && r.success !== false;

    // 手机号打码：138****8888。完整号码留在 state.phone 里给接口用，不写进 DOM
    function maskPhone(p) {
        const s = str(p);
        if (!s) return '—';
        return s.length >= 7 ? s.slice(0, 3) + '****' + s.slice(-4) : s;
    }

    function setTip(msg, good) {
        tipEl.textContent = msg || '';
        tipEl.className = 'tip' + (msg ? (good ? ' ok' : ' err') : '');
    }

    /* ---------------- 输入法（IME）保护 ----------------
     * 中文输入法还没「上屏」时，input.value 里只有已经确认的部分。
     * 用户敲完「贾奕嘉2」直接回车/点按钮，那个 2 常常还留在候选框里，
     * 提交上来的用户名只有「贾奕嘉」—— 于是被判成「这名字是你自己的」，
     * 而提示里的名字还少一位，看起来就像程序把字吞了。
     * 这里在组合输入期间直接拦住提交，等上屏后再提交。
     */
    let composing = false;
    formEl.addEventListener('compositionstart', () => { composing = true; }, true);
    formEl.addEventListener('compositionend', () => { composing = false; }, true);

    /* 给一个「一定没人用」的候选用户名：名字2、名字3…（最多试到 9） */
    async function suggestUsername(base) {
        const root = base.replace(/\d+$/, '') || base;   // 名字2 → 名字，避免变成 名字22
        for (let i = 2; i <= 9; i++) {
            const cand = root + i;
            if (cand.length > 20) break;
            try {
                const r = await YT.api.get('/api/user/check/username', { username: cand });
                if (isOk(r)) return cand;
            } catch (e) {
                return '';   // 老后端没有这个接口，就别多嘴了
            }
        }
        return '';
    }

    /* 在出错提示后面挂一个「改用「xxx」」链接，点一下直接填进输入框 */
    async function offerSuggestion(base) {
        const sug = await suggestUsername(base);
        if (!sug) return;
        // 等接口这段时间里用户可能又提交了，提示已被换掉就不要再动它
        if (!/就是你自己的|已经被占用/.test(tipEl.textContent)) return;
        tipEl.innerHTML = `${YT.esc(tipEl.textContent)} <a href="#" id="acc-use-sug">改用「${YT.esc(sug)}」</a>`;
        const a = document.getElementById('acc-use-sug');
        if (!a) return;
        a.addEventListener('click', ev => {
            ev.preventDefault();
            $('#f-username').value = sug;
            $('#f-username').focus();
            setTip(`已填入「${sug}」，确认密码后点「添加小号」即可`, true);
        });
    }

    /* ---------------- 渲染 ---------------- */

    function itemHtml(a, idx) {
        const userId   = str(YT.pick(a, 'userId', 'user_id'));
        const nickname = str(YT.pick(a, 'nickname')) || userId;
        const username = str(YT.pick(a, 'username'));
        const avatar   = str(YT.pick(a, 'avatar'));
        const created  = str(YT.pick(a, 'createTime', 'create_time'));

        const isMain = idx === 0;                 // 接口按「大号在前」排序
        const isMe   = userId === me.userId;

        // 不是当前登录的账号，就给一个「切换登录」：本项目没有服务端会话，
        // 登录态就是 localStorage 里的 userId / nickname，改这两个键就等于换人
        const switchBtn = isMe ? ''
            : `<button class="btn sm switch" type="button" data-switch="${YT.esc(userId)}">切换登录</button>`;

        let ops;
        if (isMain) {
            ops = '<span class="acc-lock" title="大号是手机号下最早创建的账号，不能删除">不可删除</span>';
        } else if (isMe) {
            ops = '<span class="acc-lock" title="这是你当前登录的账号，请先退出登录或换号后再删除">登录中</span>';
        } else {
            ops = `<button class="btn sm del" type="button"
                        data-del="${YT.esc(userId)}" data-name="${YT.esc(nickname)}">删除</button>`;
        }

        return `
        <div class="acc-item${isMain ? ' is-main' : ''}">
            <div class="acc-av">${YT.avatarHtml(nickname, avatar)}</div>
            <div class="acc-info">
                <div class="acc-name-line">
                    <span class="acc-name">${YT.esc(nickname)}</span>
                    <span class="acc-badge ${isMain ? 'main' : 'sub'}">${isMain ? '大号' : '小号'}</span>
                    ${isMe ? '<span class="acc-badge me">当前登录</span>' : ''}
                </div>
                <div class="acc-meta">
                    用户名 ${YT.esc(username || '—')} · ID ${YT.esc(userId)}${created ? ' · 创建于 ' + YT.esc(created) : ''}
                </div>
            </div>
            <div class="acc-ops">
                ${switchBtn}
                <a class="btn sm" href="profile.html?userId=${encodeURIComponent(userId)}">查看频道</a>
                ${ops}
            </div>
        </div>`;
    }

    function paint(accounts) {
        const max  = state.max || 6;
        const used = Math.min(accounts.length, max);
        const free = Math.max(0, max - used);

        phoneEl.textContent     = maskPhone(state.phone);
        phoneInline.textContent = maskPhone(state.phone);
        countEl.innerHTML = `${used}<span class="acc-count-max">/${max}</span>`;
        barEl.style.width = Math.round(used / max * 100) + '%';
        barEl.classList.toggle('full', used >= max);

        if (!accounts.length) {
            listEl.innerHTML = '<div class="acc-item acc-err">没有查到任何账号，请刷新重试</div>';
        } else {
            let html = accounts.map(itemHtml).join('');
            if (free > 0) {
                html += `<div class="acc-slot">＋ 还有 ${free} 个空位，可在下方添加小号</div>`;
            }
            listEl.innerHTML = html;
            listEl.querySelectorAll('[data-del]').forEach(btn => {
                btn.addEventListener('click', () => openModal(btn.dataset.del, btn.dataset.name));
            });
            listEl.querySelectorAll('[data-switch]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id  = btn.dataset.switch;
                    const acc = state.accounts.find(a => str(YT.pick(a, 'userId', 'user_id')) === id);
                    if (acc) switchTo(acc);
                });
            });
        }

        // 名额已满 / 列表没加载成功时锁住表单，避免用户填完才被后端拒绝
        syncForm();
    }

    /* 表单可用性统一由这里决定：只有「列表已就绪」且「名额未满」才能填 */
    function syncForm(reason) {
        const max  = state.max || 6;
        const used = state.accounts.length;
        const full = used >= max;
        const off  = !state.ready || full;

        formCard.classList.toggle('is-full', off);
        formEl.querySelectorAll('.acc-grid input').forEach(el => { el.disabled = off; });
        submitBtn.disabled = off;

        if (!state.ready) {
            limitTipEl.textContent = reason || '账号信息没加载成功，暂不能添加';
        } else if (full) {
            limitTipEl.textContent = `已达上限（${used}/${max}），删除一个小号后可再添加`;
        } else {
            limitTipEl.textContent = `还可添加 ${max - used} 个`;
        }
    }

    /* ---------------- 拉取列表 ---------------- */

    async function load() {
        listEl.innerHTML = '<div class="acc-skel"></div><div class="acc-skel"></div>';
        try {
            const r = await YT.api.get('/api/user/select/accounts', { userId: me.userId });
            if (!isOk(r)) throw new Error((r && r.message) || '账号信息加载失败');

            const d        = r.data || {};
            const accounts = Array.isArray(d.accounts) ? d.accounts : [];
            const first    = accounts[0] || {};

            state.accounts   = accounts;
            state.max        = Number(d.max) || 6;
            state.phone      = str(d.phone) || str(YT.pick(first, 'phone'));
            state.mainUserId = str(d.mainUserId) || str(YT.pick(first, 'userId', 'user_id'));
            state.ready      = !!state.phone;   // 没手机号就没法添加，视为未就绪

            paint(accounts);
        } catch (e) {
            state.ready = false;
            state.accounts = [];

            // 把最常见的几种「环境 / 登录态问题」翻译成人话，
            // 否则用户只会看到一句「列表加载失败」然后不知道下一步做什么
            let hint = e && e.message ? e.message : '未知错误';
            if (/账号不存在/.test(hint)) {
                hint = `当前登录的账号（${me.userId}）在数据库里查不到，登录状态可能已过期或数据库被重置。`
                     + '请点右上角头像 → 退出登录，重新登录后再进本页。';
            } else if (/404/.test(hint)) {
                hint = '后端还是旧代码：没有 /api/user/select/accounts 接口，请重启后端（Spring Boot）后刷新本页';
            } else if (/Failed to fetch|NetworkError|Load failed|Unexpected token|JSON/i.test(hint)) {
                hint = '连不上后端（默认 localhost:8080）：请先启动后端，或确认 Vite 代理指向的地址';
            }
            listEl.innerHTML = `<div class="acc-item acc-err">
                <span>列表加载失败：${YT.esc(hint)}</span>
                <button class="btn sm" type="button" id="acc-retry">重试</button>
            </div>`;
            const retry = document.getElementById('acc-retry');
            if (retry) retry.addEventListener('click', load);
            syncForm('账号信息没加载成功，填了也提交不了，请先点上方的「重试」');
        }
    }

    /* ---------------- 切换登录 ----------------
     * 本项目没有服务端会话：login.js 登录成功时只写 localStorage 的 userId / nickname，
     * 其余页面（顶栏头像、频道、私信…）全都从这两个键读当前用户。
     * 所以「切换账号」= 改写这两个键 + 清掉上一个账号的缓存 + 重载页面。
     * 这一步纯前端，不需要密码，也不会动数据库。
     */
    function switchTo(acc) {
        const userId   = str(YT.pick(acc, 'userId', 'user_id'));
        const nickname = str(YT.pick(acc, 'nickname')) || userId;
        if (!userId) return YT.toast('这个账号信息不完整，无法切换');

        try {
            localStorage.setItem('userId', userId);
            localStorage.setItem('nickname', nickname);
            // 头像和生日都是按人缓存的，不清会串号（登出时也是这个处理）
            localStorage.removeItem('avatar');
            localStorage.removeItem('yt-birthday');
        } catch (e) {
            YT.toast('浏览器禁用了本地存储，切换失败');
            return;
        }

        YT.toast(`已切换到「${nickname}」`);
        setTimeout(() => location.reload(), 500);
    }

    /* ---------------- 删除小号 ---------------- */

    let pendingDel = null;

    function openModal(userId, name) {
        pendingDel = userId;
        $('#del-name').textContent = name || userId;
        $('#del-confirm').checked = false;
        delOkBtn.disabled = true;
        delOkBtn.textContent = '确认删除';
        modal.style.display = 'flex';
    }

    function closeModal() {
        pendingDel = null;
        modal.style.display = 'none';
    }

    $('#del-cancel').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && modal.style.display !== 'none') closeModal();
    });
    $('#del-confirm').addEventListener('change', e => { delOkBtn.disabled = !e.target.checked; });

    delOkBtn.addEventListener('click', async () => {
        if (!pendingDel || state.busy) return;
        state.busy = true;
        delOkBtn.disabled = true;
        delOkBtn.textContent = '删除中…';
        try {
            const r = await YT.api.del('/api/user/delete/account', {
                userId: pendingDel,
                phone: state.phone,
            });
            if (isOk(r)) {
                closeModal();
                YT.toast(r.message || '删除成功');
                await load();
            } else {
                YT.toast((r && r.message) || '删除失败或账号不存在');
                delOkBtn.disabled = false;
            }
        } catch (e) {
            YT.toast('网络错误，请稍后重试');
            delOkBtn.disabled = false;
        } finally {
            state.busy = false;
            delOkBtn.textContent = '确认删除';
        }
    });

    /* ---------------- 添加小号 ---------------- */

    formEl.addEventListener('submit', async e => {
        e.preventDefault();
        if (state.busy) return;

        // 输入法还在候选框里：此时读到的 value 少最后一个字（比如「贾奕嘉2」只上屏了「贾奕嘉」）
        if (composing || e.isComposing) {
            return setTip('输入法还没上屏，请先把最后一个字确认（按空格或回车）再提交', false);
        }

        const username = $('#f-username').value.trim();
        const password = $('#f-password').value.trim();
        const nickname = $('#f-nickname').value.trim();
        const email    = $('#f-email').value.trim();

        // 前端只挡「明显不合法」的输入，字段规则要和注册页保持一致：
        // 注册页对用户名没有任何字符限制（本项目用户名可以是中文，库里就有「猎奇」「第五人格」），
        // 所以这里也不许把中文判死，最终能否用由后端 uk_username 唯一键说了算。
        if (!username) return setTip('请填写用户名', false);
        if (username.length > 20) return setTip('用户名最多 20 个字符', false);
        if (/\s/.test(username)) return setTip('用户名里不能有空格', false);
        if (password.length < 6) return setTip('密码至少 6 位', false);
        if (!nickname) return setTip('请填写昵称', false);
        if (nickname.length > 20) return setTip('昵称最多 20 个字符', false);
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setTip('邮箱格式不正确（也可以留空）', false);
        if (!state.phone) return setTip('没拿到当前账号的手机号，请刷新页面重试（后端需重启以启用 /api/user/select/accounts）', false);
        if (state.accounts.length >= state.max) return setTip(`已达上限（${state.max} 个账号）`, false);

        // 最常见的一种「总是加不上」：把自己的大号/小号用户名又填了一遍。
        // username 是全局唯一键，所以必然撞车；这里先在本地拦下并说清是哪一个账号占了。
        const dup = state.accounts.find(a =>
            str(YT.pick(a, 'username')).toLowerCase() === username.toLowerCase());
        if (dup) {
            const dupId = str(YT.pick(dup, 'userId', 'user_id'));
            const role  = dupId === state.mainUserId ? '大号' : '小号';
            setTip(`用户名「${username}」就是你自己的${role}（ID ${dupId}），`
                + '小号必须用一个全新的用户名，比如在名字后面加个数字', false);
            offerSuggestion(username);
            return;
        }

        state.busy = true;
        submitBtn.disabled = true;
        submitBtn.textContent = '提交中…';
        try {
            const newId = YT.randId(13);

            // 昵称违禁词预检：注意后端是 @GetMapping("/check/nickname")，必须用 GET（用 POST 会 405）
            // 这只是「锦上添花」的预检，后端 add/account 本身并不校验昵称，
            // 所以接口不可用时降级跳过，不要因为预检挂了就彻底挡住添加。
            try {
                const chk = await YT.api.get('/api/user/check/nickname', { nickname, userId: newId });
                if (chk && typeof chk.code !== 'undefined') {
                    if (!isOk(chk)) {
                        setTip((chk && chk.message) || '昵称包含违禁词，换一个试试', false);
                        return;
                    }
                } else {
                    console.warn('[accounts] 昵称预检接口不可用，已跳过', chk);
                }
            } catch (e) {
                console.warn('[accounts] 昵称预检请求失败，已跳过', e);
            }

            // 用户名全局唯一：提交前问一次后端，被占用就在这里说清，不必等插入失败
            try {
                const u = await YT.api.get('/api/user/check/username', { username });
                if (u && typeof u.code !== 'undefined' && !isOk(u)) {
                    setTip(str(u.message) || `用户名「${username}」已经被占用了，换一个试试`, false);
                    offerSuggestion(username);
                    return;
                }
            } catch (e) {
                console.warn('[accounts] 用户名预检接口不可用（老后端），已跳过', e);
            }

            const r = await YT.api.post('/api/user/add/account', {
                userId: newId, username, password, nickname, email, phone: state.phone,
            });
            if (!isOk(r)) {
                // 后端此时已是准确文案（如「同一个手机号最多绑定 6 个账号」），直接展示
                const msg = (r && r.message) || '添加失败';
                setTip(msg, false);
                YT.toast(msg);            // 提示在表单底部，容易看不到，再弹一次
                if (/占用/.test(msg)) offerSuggestion(username);
                await load();   // 顺手同步一次名额，避免页面数字和库里不一致
                return;
            }

            // 用户名撞唯一键时后端返回 400 + 明确文案（「用户名「x」已经被占用了…」），
            // 已经在上面的 !isOk 分支原样展示。这里只兜底一种情况：
            // 老后端返回 success + 「你已经添加过一次了！」，不能让这句笼统话误导成「随便换一个就行」。
            if (/一次/.test(str(r.message))) {
                setTip(`用户名「${username}」已经被别的账号占用了，必须换一个没被用过的用户名`, false);
                YT.toast('用户名已被占用');
                await load();
                return;
            }

            formEl.reset();
            setTip(`小号「${nickname}」添加成功，用用户名 ${username} + 你刚设置的密码就能登录`, true);
            YT.toast('小号添加成功');
            await load();
        } catch (err) {
            setTip('网络错误，请稍后重试', false);
        } finally {
            state.busy = false;
            submitBtn.textContent = '添加小号';
            syncForm();
        }
    });

    load();
})();
