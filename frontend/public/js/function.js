/* ===== 功能空间（游戏中心管理）=====
 * 对应后端 FunctionSpaceController（/api/function）：
 *   GET  /api/function/select/all/games            全部游戏（含未上架）
 *   POST /api/function/add/game                    添加游戏 (gameName, gameIntroduction, coverPath?, videoPath?, gameFilePath?, version?)
 *   POST /api/function/upload/cover                上传封面图（FormData: file）-> coverPath
 *   POST /api/function/upload/video                上传宣传视频（FormData: file）-> videoPath
 *   POST /api/function/upload/package              上传游戏包（FormData: file）-> gameFilePath / fileSize
 *   POST /api/function/edit/game/files             更新封面/视频/游戏包/版本 (gameId, coverPath?, videoPath?, gameFilePath?, version?)
 *   POST /api/function/success/is_public           上架 (gameId)
 *   POST /api/function/fail/is_public              下架 (gameId)
 *   POST /api/function/edit/game/name              改名 (newGameName, gameId)
 *   POST /api/function/edit/game/introduction      改简介 (gameId, gameIntroduction)
 */
(() => {
    const $ = id => document.getElementById(id);
    const pick = YT.pick, esc = YT.esc;
    const ok = r => !!(r && (r.success === true || r.code === 200));

    let games = [];
    let modalSave = null;   // 弹窗保存回调

    function stars(score) {
        const n = Math.max(0, Math.min(5, Number(score) || 0));
        return `<span class="fn-stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`;
    }
    function timeText(t) {
        return esc(YT.timeAgo(t) || YT.fmtFull(t) || '');
    }
    function toastMsg(r, fallback) {
        YT.toast((r && r.message) || fallback || '操作失败');
    }

    // ---------- 文件上传工具 ----------
    const FILE_RULES = {
        cover: { exts: ['jpg', 'jpeg', 'png', 'webp', 'gif'], max: 5 * 1024 * 1024, label: '封面图', tip: 'jpg/png/webp/gif，且不超过 5MB' },
        video: { exts: ['mp4', 'webm', 'mov', 'm4v', 'ogv', 'ogg'], max: 2048 * 1024 * 1024, label: '宣传视频', tip: 'mp4/webm/mov/m4v/ogv/ogg，且不超过 2GB' },
        pkg: { exts: ['zip', 'rar', '7z', 'exe', 'msi', 'apk', 'html'], max: 2048 * 1024 * 1024, label: '游戏包', tip: 'zip/rar/7z/exe/msi/apk/html，且不超过 2GB' },
    };
    function fmtSize(n) {
        n = Number(n) || 0;
        if (n >= 1024 ** 3) return (n / 1024 ** 3).toFixed(2) + ' GB';
        if (n >= 1024 ** 2) return (n / 1024 ** 2).toFixed(1) + ' MB';
        if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
        return n + ' B';
    }
    function fileExt(name) {
        const m = /\.([a-z0-9]+)$/i.exec(name || '');
        return m ? m[1].toLowerCase() : '';
    }
    function validateFile(file, kind) {
        if (!file) return '';
        const cfg = FILE_RULES[kind];
        if (!cfg.exts.includes(fileExt(file.name))) {
            return `${cfg.label}格式不支持，请上传 ${cfg.tip}`;
        }
        if (file.size > cfg.max) {
            return `${cfg.label}过大（当前 ${fmtSize(file.size)}），要求 ${cfg.tip}`;
        }
        return '';
    }
    // 用 XHR 上传以拿到进度；返回解析后的 Result JSON
    function uploadFile(url, file, onProgress) {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', url);
            xhr.upload.onprogress = e => {
                if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
            };
            xhr.onload = () => {
                let data = null;
                try { data = JSON.parse(xhr.responseText); } catch (e) { /* 非 JSON 响应 */ }
                if (xhr.status >= 200 && xhr.status < 300 && data) resolve(data);
                else reject(new Error((data && data.message) || ('上传失败（HTTP ' + xhr.status + '）')));
            };
            xhr.onerror = () => reject(new Error('网络错误，上传中断'));
            const fd = new FormData();
            fd.append('file', file);
            xhr.send(fd);
        });
    }
    // 按封面→视频→游戏包的顺序上传选中的文件，返回 { coverPath, videoPath, gameFilePath }
    async function uploadSelected(files, onStage) {
        const out = {};
        const stages = [
            ['cover', '/api/function/upload/cover', 'coverPath', '封面图'],
            ['video', '/api/function/upload/video', 'videoPath', '宣传视频'],
            ['pkg', '/api/function/upload/package', 'gameFilePath', '游戏包'],
        ];
        for (const [kind, url, key, label] of stages) {
            const file = files[kind];
            if (!file) continue;
            if (onStage) onStage(label, 0);
            const r = await uploadFile(url, file, pct => onStage && onStage(label, pct));
            if (!ok(r) || !r.data || !r.data[key]) {
                throw new Error((r && r.message) || (label + '上传失败'));
            }
            out[key] = r.data[key];
        }
        return out;
    }
    function showProgress(pct, text) {
        const box = $('fn-progress');
        box.hidden = false;
        $('fn-progress-fill').style.width = Math.max(0, Math.min(100, pct * 100)).toFixed(1) + '%';
        $('fn-progress-text').textContent = text;
    }
    function hideProgress() {
        $('fn-progress').hidden = true;
        $('fn-progress-fill').style.width = '0%';
        $('fn-progress-text').textContent = '';
    }
    let coverPreviewUrl = '';
    function updateCoverPreview() {
        const f = $('fn-cover').files[0];
        const box = $('fn-cover-preview');
        if (coverPreviewUrl) { URL.revokeObjectURL(coverPreviewUrl); coverPreviewUrl = ''; }
        if (!f) { box.hidden = true; box.innerHTML = ''; return; }
        coverPreviewUrl = URL.createObjectURL(f);
        box.innerHTML = `<img src="${esc(coverPreviewUrl)}" alt="封面预览"><span>${esc(f.name)} · ${esc(fmtSize(f.size))}</span>`;
        box.hidden = false;
    }

    // ---------- 列表 ----------
    function itemHtml(g) {
        const id = pick(g, 'game_id', 'gameId');
        const name = pick(g, 'game_name', 'gameName') || '';
        const intro = pick(g, 'game_introduction', 'gameIntroduction') || '';
        const isPublic = Number(pick(g, 'is_public', 'isPublic')) === 1;
        const score = pick(g, 'score');
        const ups = pick(g, 'upload_count', 'uploadCount') || 0;
        const time = pick(g, 'create_time', 'createTime') || '';
        const version = pick(g, 'version') || '1.0.0';
        const cover = pick(g, 'cover_path', 'coverPath');
        const video = pick(g, 'video_path', 'videoPath');
        const pkg = pick(g, 'game_file_path', 'gameFilePath');
        const size = pick(g, 'file_size', 'fileSize');
        return `<article class="fn-item" data-id="${esc(id)}" data-public="${isPublic ? 1 : 0}">
            <div class="fn-item-main">
                <div class="fn-item-top">
                    <span class="fn-badge ${isPublic ? 'on' : 'off'}">${isPublic ? '已上架' : '未上架'}</span>
                    <span class="fn-name">${esc(name)}</span>
                    <span class="fn-id">#${esc(id)}</span>
                </div>
                <div class="fn-item-sub">${stars(score)}<span>${Number(score) || 0} 分</span><span>${esc(ups)} 次下载</span><span>${timeText(time)}</span></div>
                <div class="fn-item-files">
                    <span class="fn-tag ${cover ? 'on' : ''}">封面${cover ? ' ✓' : ' —'}</span>
                    <span class="fn-tag ${video ? 'on' : ''}">宣传视频${video ? ' ✓' : ' —'}</span>
                    <span class="fn-tag ${pkg ? 'on' : ''}">游戏包${pkg ? ' ' + esc(fmtSize(size)) : ' —'}</span>
                    <span class="fn-tag">v${esc(version)}</span>
                </div>
                <div class="fn-item-intro">${esc(intro) || '暂无简介'}</div>
            </div>
            <div class="fn-item-ops">
                <button type="button" class="btn sm ${isPublic ? '' : 'primary'}" data-act="${isPublic ? 'fail' : 'success'}">${isPublic ? '下架' : '上架'}</button>
                <button type="button" class="btn sm" data-act="files">更新文件</button>
                <button type="button" class="btn sm" data-act="name">改名</button>
                <button type="button" class="btn sm" data-act="intro">改简介</button>
            </div>
        </article>`;
    }

    function paint() {
        $('fn-list').innerHTML = games.map(itemHtml).join('');
        $('fn-empty').style.display = games.length ? 'none' : 'block';
    }

    async function loadGames() {
        try {
            const r = await YT.api.get('/api/function/select/all/games');
            games = ok(r) && Array.isArray(r.data) ? r.data : [];
            paint();
        } catch (e) {
            $('fn-list').innerHTML = `<div class="empty">加载失败：${esc(e.message || e)}</div>`;
        }
    }

    function findGame(id) {
        return games.find(g => String(pick(g, 'game_id', 'gameId')) === String(id));
    }

    // ---------- 添加游戏 ----------
    function bindCounter(inputId, countId) {
        const inp = $(inputId), out = $(countId);
        const max = inp.getAttribute('maxlength') || '';
        const sync = () => { out.textContent = `${inp.value.length}/${max}`; };
        inp.addEventListener('input', sync);
        sync();
    }

    function resetAddForm() {
        $('fn-name').value = '';
        $('fn-intro').value = '';
        $('fn-cover').value = '';
        $('fn-video').value = '';
        $('fn-package').value = '';
        $('fn-version').value = '1.0.0';
        updateCoverPreview();
        $('fn-name').dispatchEvent(new Event('input'));
        $('fn-intro').dispatchEvent(new Event('input'));
    }

    async function addGame(e) {
        e.preventDefault();
        const name = $('fn-name').value.trim();
        const intro = $('fn-intro').value.trim();
        const version = $('fn-version').value.trim() || '1.0.0';
        if (!name) { YT.toast('游戏名不能为空'); $('fn-name').focus(); return; }
        if (!intro) { YT.toast('游戏简介不能为空'); $('fn-intro').focus(); return; }
        if (version.length > 30) { YT.toast('版本号不能超过 30 个字'); $('fn-version').focus(); return; }
        const files = {
            cover: $('fn-cover').files[0],
            video: $('fn-video').files[0],
            pkg: $('fn-package').files[0],
        };
        for (const kind of ['cover', 'video', 'pkg']) {
            const msg = validateFile(files[kind], kind);
            if (msg) { YT.toast(msg); return; }
        }
        const btn = $('fn-add-btn');
        const btnText = btn.textContent;
        btn.disabled = true;
        try {
            const paths = await uploadSelected(files, (label, pct) => {
                const p = Math.round(pct * 100);
                btn.textContent = `上传${label} ${p}%`;
                showProgress(pct, `正在上传${label}… ${p}%`);
            });
            btn.textContent = '保存中…';
            showProgress(1, '正在保存游戏信息…');
            const r = await YT.api.post('/api/function/add/game', {
                gameName: name,
                gameIntroduction: intro,
                version,
                coverPath: paths.coverPath,
                videoPath: paths.videoPath,
                gameFilePath: paths.gameFilePath,
            });
            if (!ok(r)) { toastMsg(r, '添加失败'); return; }
            resetAddForm();
            const gid = r.data && pick(r.data, 'gameId', 'game_id');
            YT.toast(gid ? `添加成功（游戏ID：${gid}），默认未上架，可在列表里点「上架」` : '添加成功');
            await loadGames();
        } catch (e2) {
            YT.toast('添加失败：' + (e2.message || e2));
        } finally {
            btn.disabled = false;
            btn.textContent = btnText;
            hideProgress();
        }
    }

    // ---------- 上架 / 下架 ----------
    async function togglePublic(el) {
        const row = el.closest('.fn-item');
        const id = row.dataset.id;
        const act = el.dataset.act; // success / fail
        el.disabled = true;
        try {
            const url = act === 'success' ? '/api/function/success/is_public' : '/api/function/fail/is_public';
            const r = await YT.api.post(url, { gameId: id });
            if (!ok(r)) { toastMsg(r, '操作失败'); return; }
            YT.toast(r.message || (act === 'success' ? '上架成功' : '下架成功'));
            await loadGames();
        } catch (e) {
            YT.toast('操作失败：' + (e.message || e));
        } finally { el.disabled = false; }
    }

    // ---------- 弹窗（改名 / 改简介） ----------
    function openModal(title, bodyHtml, onSave) {
        $('fn-modal-title').textContent = title;
        $('fn-modal-body').innerHTML = bodyHtml;
        modalSave = onSave;
        $('fn-modal').hidden = false;
        const first = $('fn-modal-body').querySelector('input,textarea');
        if (first) { first.focus(); first.select && first.select(); }
    }
    function closeModal() {
        $('fn-modal').hidden = true;
        $('fn-modal-body').innerHTML = '';
        modalSave = null;
    }

    function editName(row) {
        const id = row.dataset.id;
        const g = findGame(id) || {};
        const cur = pick(g, 'game_name', 'gameName') || '';
        openModal('修改游戏名', `
            <div class="fn-field">
                <label for="fn-modal-input">游戏名</label>
                <input id="fn-modal-input" maxlength="50" value="${esc(cur)}">
            </div>`, async () => {
            const v = $('fn-modal-input').value.trim();
            if (!v) { YT.toast('游戏名不能为空'); return false; }
            const r = await YT.api.post('/api/function/edit/game/name', { newGameName: v, gameId: id });
            if (!ok(r)) { toastMsg(r, '修改失败'); return false; }
            YT.toast(r.message || '修改成功');
            return true;
        });
    }

    function editIntro(row) {
        const id = row.dataset.id;
        const g = findGame(id) || {};
        const cur = pick(g, 'game_introduction', 'gameIntroduction') || '';
        openModal('修改游戏简介', `
            <div class="fn-field">
                <label for="fn-modal-input">游戏简介</label>
                <textarea id="fn-modal-input" rows="6" maxlength="10000">${esc(cur)}</textarea>
            </div>`, async () => {
            const v = $('fn-modal-input').value.trim();
            if (!v) { YT.toast('游戏简介不能为空'); return false; }
            const r = await YT.api.post('/api/function/edit/game/introduction', { gameId: id, gameIntroduction: v });
            if (!ok(r)) { toastMsg(r, '修改失败'); return false; }
            YT.toast(r.message || '修改成功');
            return true;
        });
    }

    function editFiles(row) {
        const id = row.dataset.id;
        const g = findGame(id) || {};
        const cover = pick(g, 'cover_path', 'coverPath');
        const video = pick(g, 'video_path', 'videoPath');
        const pkg = pick(g, 'game_file_path', 'gameFilePath');
        const size = pick(g, 'file_size', 'fileSize');
        const version = pick(g, 'version') || '1.0.0';
        openModal('更新游戏文件', `
            <div class="fn-current-files">
                <span>封面图：${cover ? '已上传' : '无'}</span>
                <span>宣传视频：${video ? '已上传' : '无'}</span>
                <span>游戏包：${pkg ? '已上传（' + esc(fmtSize(size)) + '）' : '无'}</span>
            </div>
            <div class="fn-field">
                <label for="fn-modal-cover">更换封面图（不选则保留）</label>
                <input id="fn-modal-cover" type="file" accept="image/jpeg,image/png,image/webp,image/gif">
                <div class="fn-file-hint">jpg / png / webp / gif，不超过 5MB</div>
            </div>
            <div class="fn-field">
                <label for="fn-modal-video">更换宣传视频（不选则保留）</label>
                <input id="fn-modal-video" type="file" accept="video/mp4,video/webm,video/ogg,video/quicktime,.m4v">
                <div class="fn-file-hint">mp4 / webm / mov / m4v / ogv / ogg，不超过 2GB</div>
            </div>
            <div class="fn-field">
                <label for="fn-modal-pkg">更换游戏包（不选则保留）</label>
                <input id="fn-modal-pkg" type="file" accept=".zip,.rar,.7z,.exe,.msi,.apk">
                <div class="fn-file-hint">zip / rar / 7z / exe / msi / apk，不超过 2GB；保存后旧包会被清理</div>
            </div>
            <div class="fn-field">
                <label for="fn-modal-version">版本号</label>
                <input id="fn-modal-version" maxlength="30" value="${esc(version)}" autocomplete="off">
            </div>`, async () => {
            const files = {
                cover: $('fn-modal-cover').files[0],
                video: $('fn-modal-video').files[0],
                pkg: $('fn-modal-pkg').files[0],
            };
            for (const kind of ['cover', 'video', 'pkg']) {
                const msg = validateFile(files[kind], kind);
                if (msg) { YT.toast(msg); return false; }
            }
            const newVersion = $('fn-modal-version').value.trim();
            if (!newVersion) { YT.toast('版本号不能为空'); return false; }
            if (newVersion.length > 30) { YT.toast('版本号不能超过 30 个字'); return false; }
            if (!files.cover && !files.video && !files.pkg && newVersion === version) {
                YT.toast('没有改动需要保存');
                return false;
            }
            const okBtn = $('fn-modal-ok');
            const paths = await uploadSelected(files, (label, pct) => {
                okBtn.textContent = `上传${label} ${Math.round(pct * 100)}%`;
            });
            okBtn.textContent = '保存中…';
            const r = await YT.api.post('/api/function/edit/game/files', {
                gameId: id,
                coverPath: paths.coverPath,
                videoPath: paths.videoPath,
                gameFilePath: paths.gameFilePath,
                version: newVersion,
            });
            if (!ok(r)) { toastMsg(r, '更新失败'); return false; }
            YT.toast(r.message || '更新成功');
            return true;
        });
    }

    $('fn-modal-cancel').addEventListener('click', closeModal);
    $('fn-modal').addEventListener('click', e => { if (e.target === $('fn-modal')) closeModal(); });
    $('fn-modal-ok').addEventListener('click', async () => {
        if (!modalSave) return;
        const btn = $('fn-modal-ok');
        btn.disabled = true;
        try {
            const done = await modalSave();
            if (done) { closeModal(); await loadGames(); }
        } catch (e) {
            YT.toast('保存失败：' + (e.message || e));
        } finally {
            btn.disabled = false;
            btn.textContent = '保存';
        }
    });

    // ---------- 事件 ----------
    $('fn-list').addEventListener('click', e => {
        const btn = e.target.closest('button[data-act]');
        if (!btn) return;
        const row = btn.closest('.fn-item');
        const act = btn.dataset.act;
        if (act === 'success' || act === 'fail') togglePublic(btn);
        else if (act === 'files') editFiles(row);
        else if (act === 'name') editName(row);
        else if (act === 'intro') editIntro(row);
    });
    $('fn-add-form').addEventListener('submit', addGame);
    $('fn-refresh').addEventListener('click', loadGames);
    $('fn-cover').addEventListener('change', updateCoverPreview);

    // Tab 切换
    $('fn-tabs').addEventListener('click', e => {
        const tab = e.target.closest('.fn-tab');
        if (!tab) return;
        $('fn-tabs').querySelectorAll('.fn-tab').forEach(t => t.classList.toggle('active', t === tab));
        document.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== tab.dataset.tab; });
    });

    bindCounter('fn-name', 'fn-name-count');
    bindCounter('fn-intro', 'fn-intro-count');

    loadGames();
})();
