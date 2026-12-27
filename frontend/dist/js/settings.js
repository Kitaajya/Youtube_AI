/* 设置页：本机偏好集中管理 */
(function () {
    const KEY_THEME = 'yt-theme';
    const KEY_PRIVACY = 'yt_upload_privacy_default';
    const KEY_HISTORY = 'yt_search_history';
    const KEY_PRIVATE = 'yt_private_videos';
    const FAB_KEYS = ['yt_ai_fab_pos', 'yt_cs_fab_pos'];

    function getJSON(key) {
        try {
            const v = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(v) ? v : [];
        } catch (e) { return []; }
    }
    function activate(wrap, value) {
        if (!wrap) return;
        wrap.querySelectorAll('button').forEach(b => {
            b.classList.toggle('active', b.dataset.value === value);
        });
    }
    function bindSeg(wrap, onPick) {
        if (!wrap) return;
        wrap.addEventListener('click', e => {
            const b = e.target.closest('button[data-value]');
            if (!b) return;
            onPick(b.dataset.value);
        });
    }

    function refreshCounts() {
        const h = document.getElementById('set-history-count');
        const p = document.getElementById('set-private-count');
        if (h) h.textContent = '本机已保存 ' + getJSON(KEY_HISTORY).length + ' 条搜索记录';
        if (p) p.textContent = '本机已标记 ' + getJSON(KEY_PRIVATE).length + ' 个仅自己可见的视频';
    }

    document.addEventListener('DOMContentLoaded', () => {
        const me = typeof YT !== 'undefined' && YT.user ? YT.user() : null;
        const name = document.getElementById('set-account-name');
        const id = document.getElementById('set-account-id');
        if (me) {
            if (name) name.textContent = me.nickname || me.userId || '已登录';
            if (id) id.textContent = 'ID: ' + (me.userId || '-') + ' · 个人偏好保存在当前浏览器';
        }

        // ---------- 改名：与频道页使用同一组接口 ----------
        const renameBtn = document.getElementById('set-rename');
        const modal = document.getElementById('set-rename-modal');
        const input = document.getElementById('set-rename-input');
        const tip = document.getElementById('set-rename-tip');
        const saveBtn = document.getElementById('set-rename-save');
        const nickIsOk = r => !!r && r.code === 200 && r.success !== false;

        function closeRename() {
            if (!modal) return;
            modal.style.display = 'none';
            if (tip) tip.style.display = 'none';
        }
        function openRename() {
            if (!modal || !me) return;
            if (input) input.value = String(me.nickname || '');
            if (tip) tip.style.display = 'none';
            modal.style.display = 'flex';
            input.focus();
            input.select();
        }
        if (me && renameBtn) {
            renameBtn.style.display = '';
            renameBtn.addEventListener('click', openRename);
            const cancelBtn = document.getElementById('set-rename-cancel');
            if (cancelBtn) cancelBtn.addEventListener('click', closeRename);
            if (modal) modal.addEventListener('click', e => { if (e.target === modal) closeRename(); });
            document.addEventListener('keydown', e => {
                if (e.key === 'Escape' && modal.style.display !== 'none') closeRename();
            });
            if (saveBtn) saveBtn.addEventListener('click', async () => {
                const nn = String(input.value || '').trim();
                if (!nn) return YT.toast('昵称不能为空');
                if (nn.length > 20) return YT.toast('昵称最多 20 个字符');
                if (nn === String(me.nickname || '')) return YT.toast('昵称没有变化');

                if (tip) tip.style.display = 'none';
                saveBtn.disabled = true;
                try {
                    // 违禁词预检：老后端没这个接口时降级跳过，别挡住改名
                    try {
                        const chk = await YT.api.get('/api/user/check/nickname', { nickname: nn, userId: me.userId });
                        if (chk && typeof chk.code !== 'undefined' && !nickIsOk(chk)) {
                            if (tip) { tip.textContent = chk.message || '昵称包含违禁词，换一个试试'; tip.style.display = ''; }
                            return;
                        }
                    } catch (e) { /* 接口不可用时跳过预检 */ }

                    const r = await YT.api.post('/api/user/edit/nickname', { newNickname: nn, userId: me.userId });
                    if (nickIsOk(r)) {
                        try { localStorage.setItem('nickname', nn); } catch (e) { }
                        YT.toast(r.message || '昵称修改成功');
                        closeRename();
                        setTimeout(() => { location.reload(); }, 500);
                    } else {
                        if (tip) { tip.textContent = (r && (r.message || r.error)) || '修改失败'; tip.style.display = ''; }
                    }
                } catch (e) {
                    YT.toast('修改失败：' + (e.message || '网络错误'));
                } finally {
                    saveBtn.disabled = false;
                }
            });
        }

        // ---------- 个人简介：写入 user_information.signature，播放页作者卡读取 ----------
        const signBtn = document.getElementById('set-sign');
        const signModal = document.getElementById('set-sign-modal');
        const signInput = document.getElementById('set-sign-input');
        const signTip = document.getElementById('set-sign-tip');
        const signDesc2 = document.getElementById('set-sign-desc');
        const signSave = document.getElementById('set-sign-save');
        let curSign = '';

        function paintSign() {
            if (signDesc2) signDesc2.textContent = curSign || '还没有简介，点右侧编辑';
        }
        function closeSign() {
            if (signModal) signModal.style.display = 'none';
            if (signTip) signTip.style.display = 'none';
        }

        if (me && signBtn) {
            signBtn.style.display = '';
            YT.api.get('/api/user/info', { userId: me.userId })
                .then(r => {
                    const info = (r && r.data) || {};
                    curSign = String(YT.pick(info, 'signature') || '');
                    paintSign();
                    const ipDesc = document.getElementById('set-ip-desc');
                    const loc = String(YT.pick(info, 'ip_location', 'ipLocation') || '').trim();
                    if (ipDesc) ipDesc.textContent = loc ? 'IP属地：' + loc : '暂无记录，登录后会显示';
                }).catch(() => { });

            signBtn.addEventListener('click', () => {
                if (!signModal) return;
                signInput.value = curSign;
                if (signTip) signTip.style.display = 'none';
                signModal.style.display = 'flex';
                signInput.focus();
            });
            const cancelSign = document.getElementById('set-sign-cancel');
            if (cancelSign) cancelSign.addEventListener('click', closeSign);
            if (signModal) signModal.addEventListener('click', e => { if (e.target === signModal) closeSign(); });
            document.addEventListener('keydown', e => {
                if (e.key === 'Escape' && signModal.style.display !== 'none') closeSign();
            });
            // 注意：不改旧值相同时不要提前 return，用户可能想把简介清空成 ""
            signSave.addEventListener('click', async () => {
                const v = String(signInput.value || '').trim();
                if (v.length > 150) return YT.toast('简介最多 150 个字符');
                signSave.disabled = true;
                if (signTip) signTip.style.display = 'none';
                try {
                    const r = await YT.api.post('/api/user/edit/signature', { userId: me.userId, signature: v });
                    if (r && r.code === 200 && r.success !== false) {
                        curSign = v;
                        paintSign();
                        closeSign();
                        YT.toast(r.message || '简介已更新');
                    } else if (signTip) {
                        signTip.textContent = (r && r.message) || '保存失败';
                        signTip.style.display = '';
                    }
                } catch (e) {
                    YT.toast('保存失败：' + (e.message || '网络错误'));
                } finally {
                    signSave.disabled = false;
                }
            });
        }

        // Cookie 与隐私偏好：和访客同意弹层共用 localStorage 的 yt_consent
        const consentBtn = document.getElementById('set-consent');
        const consentDesc = document.getElementById('set-consent-desc');
        function paintConsent() {
            if (!consentDesc) return;
            const c = YT.getConsent ? YT.getConsent() : null;
            if (!c) { consentDesc.textContent = '尚未作出选择，首次访问时会询问'; return; }
            if (c.mode === 'all') { consentDesc.textContent = '已接受全部：统计、个性化内容与广告'; return; }
            const on = [];
            if (c.improve) on.push('改进服务');
            if (c.ads) on.push('广告效果衡量');
            if (c.personalize) on.push('个性化内容');
            if (c.personalizeAds) on.push('个性化广告');
            consentDesc.textContent = on.length ? '已自定义：' + on.join('、') : '已拒绝非必要用途，仅保留必要 Cookie';
        }
        paintConsent();
        if (consentBtn) consentBtn.onclick = () => {
            if (YT.openPrivacySettings) YT.openPrivacySettings();
        };
        window.addEventListener('yt-consent-change', paintConsent);

        // 主题：null = 跟随系统
        let theme = 'system';
        try {
            const t = localStorage.getItem(KEY_THEME);
            if (t === 'light' || t === 'dark') theme = t;
        } catch (e) { }
        activate(document.getElementById('set-theme'), theme);
        bindSeg(document.getElementById('set-theme'), value => {
            try {
                if (value === 'system') localStorage.removeItem(KEY_THEME);
                else localStorage.setItem(KEY_THEME, value);
            } catch (e) { }
            // 重新加载以同步顶栏按钮与所有页面的主题
            location.reload();
        });

        // 上传默认可见范围
        let privacy = 'public';
        try { if (localStorage.getItem(KEY_PRIVACY) === 'private') privacy = 'private'; } catch (e) { }
        activate(document.getElementById('set-privacy'), privacy);
        bindSeg(document.getElementById('set-privacy'), value => {
            try { localStorage.setItem(KEY_PRIVACY, value); } catch (e) { }
            activate(document.getElementById('set-privacy'), value);
            YT.toast(value === 'private' ? '上传视频将默认设为仅自己可见' : '上传视频将默认公开');
        });

        refreshCounts();

        const clearHistory = document.getElementById('set-history-clear');
        if (clearHistory) clearHistory.onclick = () => {
            try { localStorage.removeItem(KEY_HISTORY); } catch (e) { }
            refreshCounts();
            YT.toast('搜索历史已清空');
        };

        const clearPrivate = document.getElementById('set-private-clear');
        if (clearPrivate) clearPrivate.onclick = () => {
            const n = getJSON(KEY_PRIVATE).length;
            if (!n) { YT.toast('没有本机私密标记'); return; }
            if (!confirm('清除本机对 ' + n + ' 个视频的私密标记？\n这不会改变服务器上的视频可见状态。')) return;
            try { localStorage.removeItem(KEY_PRIVATE); } catch (e) { }
            refreshCounts();
            YT.toast('本机私密标记已清除');
        };

        const resetFab = document.getElementById('set-fab-reset');
        if (resetFab) resetFab.onclick = () => {
            FAB_KEYS.forEach(k => { try { localStorage.removeItem(k); } catch (e) { } });
            YT.toast('已恢复默认位置，刷新页面后生效');
        };
    });
})();
