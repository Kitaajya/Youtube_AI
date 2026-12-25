/* ===== 游戏工坊：在线编辑 + 实时预览 + 单文件 HTML 导出 =====
 * 纯前端平台：左侧 CodeMirror 编辑 HTML / CSS / JS，右侧 iframe 实时运行，
 * 底部控制台收集 console 与运行时报错；草稿存 localStorage（单机，不依赖后端）。
 */
(function () {
    'use strict';

    const $ = id => document.getElementById(id);
    const DRAFT_KEY = 'yt_studio_draft_v1';
    const SPLIT_KEY = 'yt_studio_split';
    const TEMPLATES = Array.isArray(window.STUDIO_TEMPLATES) ? window.STUDIO_TEMPLATES : [];

    let frame = $('st-frame');
    const main = $('st-main');
    const left = $('st-left');
    const split = $('st-split');
    const consoleBody = $('st-console-body');
    const consolePanel = $('st-console');

    const state = { name: '', template: '', html: '', css: '', js: '' };
    const editors = {};
    let currentLang = 'html';
    let autosaveTimer = null;
    let toastTimer = null;
    let dragging = false;

    // ---------- 小工具 ----------
    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    function clock() {
        const d = new Date();
        return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }
    function toast(msg) {
        const el = $('st-toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
    }
    function setStatus(txt) { $('st-status').textContent = txt; }
    function safeFileName(name) {
        const n = String(name || '').trim().replace(/[\\/:*?"<>|]/g, '_');
        return n || '我的小游戏';
    }
    function readStorage(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }
    function writeStorage(key, val) {
        try { localStorage.setItem(key, val); return true; } catch (e) { return false; }
    }

    // ---------- 拼装完整 HTML ----------
    // withShim=true 时注入控制台桥接脚本（仅预览用；导出文件保持干净）
    const CONSOLE_SHIM = `<script>
(function () {
  function stringify(a) {
    try { return typeof a === 'object' ? JSON.stringify(a) : String(a); } catch (e) { return String(a); }
  }
  function send(type, text) {
    try { parent.postMessage({ __studio: true, type: type, text: text }, '*'); } catch (e) {}
  }
  ['log', 'info', 'warn', 'error'].forEach(function (k) {
    var orig = console[k];
    console[k] = function () {
      send(k, Array.prototype.map.call(arguments, stringify).join(' '));
      if (orig) orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function (e) {
    send('error', (e.message || '脚本错误') + (e.lineno ? '（第 ' + e.lineno + ' 行）' : ''));
  });
  window.addEventListener('unhandledrejection', function (e) {
    send('error', '未处理的 Promise 错误：' + ((e.reason && e.reason.message) || e.reason));
  });
})();
<\/script>`;

    function buildDoc(withShim) {
        const safeJs = String(state.js || '').replace(/<\/script/gi, '<\\/script');
        return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(state.name || '我的小游戏')}</title>
${withShim ? CONSOLE_SHIM : ''}
<style>
${state.css || ''}
</style>
</head>
<body>
${state.html || ''}
<script>
${safeJs}
<\/script>
</body>
</html>`;
    }

    // ---------- 编辑器 ----------
    function cmOptions(mode) {
        return {
            mode: mode,
            theme: 'studio',
            lineNumbers: true,
            lineWrapping: true,
            indentUnit: 2,
            tabSize: 2,
            autoCloseBrackets: true,
            matchBrackets: true,
            styleActiveLine: false,
            extraKeys: {
                'Tab': function (cm) {
                    if (cm.somethingSelected()) cm.indentSelection('add');
                    else cm.replaceSelection('  ', 'end');
                },
                'Shift-Tab': function (cm) { cm.indentSelection('subtract'); },
                'Ctrl-S': function (e) { e.preventDefault(); saveDraft(); },
                'Cmd-S': function (e) { e.preventDefault(); saveDraft(); },
                'Ctrl-Enter': function (e) { e.preventDefault(); runPreview(); },
                'Cmd-Enter': function (e) { e.preventDefault(); runPreview(); }
            }
        };
    }

    function initEditors() {
        editors.html = CodeMirror.fromTextArea($('ed-html'), cmOptions({ name: 'htmlmixed' }));
        editors.css = CodeMirror.fromTextArea($('ed-css'), cmOptions('css'));
        editors.js = CodeMirror.fromTextArea($('ed-js'), cmOptions('javascript'));

        Object.keys(editors).forEach(function (lang) {
            editors[lang].on('change', function () {
                state[lang] = editors[lang].getValue();
                setStatus('编辑中…');
                scheduleAutosave();
            });
        });
    }

    function switchTab(lang) {
        currentLang = lang;
        document.querySelectorAll('.st-tab').forEach(function (b) {
            b.classList.toggle('active', b.dataset.lang === lang);
        });
        document.querySelectorAll('.st-editor').forEach(function (el) {
            el.classList.toggle('active', el.dataset.lang === lang);
        });
        if (editors[lang]) {
            setTimeout(function () {
                editors[lang].refresh();
                editors[lang].focus();
            }, 0);
        }
    }

    function setEditorValues(html, css, js) {
        editors.html.setValue(html || '');
        editors.css.setValue(css || '');
        editors.js.setValue(js || '');
        state.html = editors.html.getValue();
        state.css = editors.css.getValue();
        state.js = editors.js.getValue();
    }

    // ---------- 运行时预览 / 控制台 ----------
    function clearConsole() {
        consoleBody.innerHTML = '';
        consolePanel.classList.remove('has-error');
    }
    function appendConsole(type, text) {
        const row = document.createElement('div');
        row.className = 'st-console-line ' + (type || 'log');
        const mark = type === 'error' ? '✕' : (type === 'warn' ? '!' : '›');
        row.innerHTML = `<span class="st-console-mark">${mark}</span><span class="st-console-text">${esc(text)}</span>`;
        consoleBody.appendChild(row);
        while (consoleBody.children.length > 120) consoleBody.removeChild(consoleBody.firstChild);
        consoleBody.scrollTop = consoleBody.scrollHeight;
        if (type === 'error') {
            consolePanel.classList.add('has-error');
            consolePanel.classList.remove('collapsed');
        }
    }
    window.addEventListener('message', function (e) {
        const d = e.data;
        if (!d || d.__studio !== true) return;
        appendConsole(d.type, d.text);
    });

    // 每次运行都换一个全新的 iframe：彻底重置上一局的定时器/事件监听，
    // 也避免部分浏览器对「重复赋值 srcdoc」不重新导航的问题。
    function createFrame() {
        const old = $('st-frame');
        const nf = document.createElement('iframe');
        nf.id = 'st-frame';
        nf.title = '游戏实时预览';
        nf.setAttribute('sandbox', 'allow-scripts allow-pointer-lock allow-modals');
        nf.style.width = old && old.style.width ? old.style.width : '100%';
        nf.style.height = old && old.style.height ? old.style.height : '100%';
        if (old) old.replaceWith(nf);
        else $('st-prev-wrap').appendChild(nf);
        frame = nf;
        return nf;
    }

    function runPreview() {
        if (!editors.html) return;
        clearConsole();
        const nf = createFrame();
        nf.srcdoc = buildDoc(true);
        const dot = $('st-dot');
        dot.classList.remove('on');
        requestAnimationFrame(() => dot.classList.add('on'));
        setStatus('已运行 · ' + clock());
    }

    // ---------- 草稿 ----------
    function collectState() {
        state.name = $('st-name').value.trim() || '我的小游戏';
        state.template = $('st-tpl').value;
        state.html = editors.html ? editors.html.getValue() : state.html;
        state.css = editors.css ? editors.css.getValue() : state.css;
        state.js = editors.js ? editors.js.getValue() : state.js;
        return state;
    }
    function saveDraft(silent) {
        collectState();
        const payload = {
            name: state.name, template: state.template,
            html: state.html, css: state.css, js: state.js, savedAt: Date.now()
        };
        const ok = writeStorage(DRAFT_KEY, JSON.stringify(payload));
        if (ok) {
            setStatus('草稿已保存 · ' + clock());
            if (!silent) toast('草稿已保存到本地浏览器');
        } else if (!silent) {
            toast('保存失败：浏览器本地存储不可用');
        }
    }
    function scheduleAutosave() {
        clearTimeout(autosaveTimer);
        autosaveTimer = setTimeout(function () { saveDraft(true); }, 700);
    }
    function restoreDraft() {
        const raw = readStorage(DRAFT_KEY);
        if (!raw) return null;
        try {
            const d = JSON.parse(raw);
            if (!d || typeof d !== 'object') return null;
            if (typeof d.html !== 'string' && typeof d.css !== 'string' && typeof d.js !== 'string') return null;
            return d;
        } catch (e) { return null; }
    }

    // ---------- 模板 ----------
    function fillTemplateSelect() {
        const sel = $('st-tpl');
        sel.innerHTML = TEMPLATES.map(function (t) {
            return `<option value="${esc(t.id)}">${esc(t.name)}</option>`;
        }).join('');
    }
    function applyTemplate(tpl, opts) {
        if (!tpl) return;
        const o = opts || {};
        state.template = tpl.id;
        state.name = tpl.defaultName || tpl.name;
        $('st-name').value = state.name;
        $('st-tpl').value = tpl.id;
        clearTimeout(autosaveTimer);   // 模板批量 setValue 期间不触发逐次自动保存
        setEditorValues(tpl.html, tpl.css, tpl.js);
        saveDraft(true);
        runPreview();
        if (!o.silent) toast('已载入模板：' + tpl.name);
    }

    // ---------- 导出 / 新窗口 ----------
    function exportHtml() {
        collectState();
        const doc = buildDoc(false);
        const blob = new Blob([doc], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = safeFileName(state.name) + '.html';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        setStatus('已导出单文件 HTML · ' + clock());
        toast('已下载独立 HTML，双击即可离线运行');
    }
    function openInNewWindow() {
        collectState();
        const blob = new Blob([buildDoc(false)], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const w = window.open(url, '_blank');
        if (!w) toast('浏览器拦截了新窗口，请允许弹窗后重试');
        setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
    }

    // ---------- 发布到游戏中心 ----------
    // 流程：单文件 HTML 作为游戏包（/api/function/upload/package）→ 封面（/api/function/upload/cover）
    //      → 新增游戏（/api/function/add/game）→ 上架（/api/function/success/is_public）
    const PUB = { coverFile: null, coverUrl: '', busy: false };
    const PUB_COVER_MAX = 5 * 1024 * 1024;
    const PUB_COVER_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
    const PUB_PALETTES = [
        ['#3a2c8c', '#7c5cff', '#ff6fa5'],
        ['#0f3057', '#2a7fff', '#4fe0d0'],
        ['#3d1e4f', '#b44cff', '#ff7a59'],
        ['#123a2c', '#22a06b', '#ffd24a'],
        ['#4a1f2e', '#ff5c7a', '#ffb35c'],
        ['#1a2a52', '#4f6cff', '#a26bff'],
    ];

    function hashStr(s) {
        let h = 0;
        const str = String(s || '');
        for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
        return h;
    }
    function fileExtOf(name) {
        const m = /\.([a-z0-9]+)$/i.exec(String(name || ''));
        return m ? m[1].toLowerCase() : '';
    }
    function okRes(r) { return !!(r && r.success === true); }

    // 文字按像素宽度折行，最多 maxLines 行，超出部分用省略号
    function wrapCoverText(ctx, text, maxW, maxLines) {
        const chars = Array.from(String(text || ''));
        const lines = [];
        let cur = '';
        for (let i = 0; i < chars.length; i++) {
            const test = cur + chars[i];
            if (cur && ctx.measureText(test).width > maxW) {
                lines.push(cur);
                if (lines.length === maxLines) {
                    let last = lines[maxLines - 1];
                    while (last && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
                    lines[maxLines - 1] = last + '…';
                    return lines;
                }
                cur = chars[i];
            } else {
                cur = test;
            }
        }
        if (cur) lines.push(cur);
        return lines.length ? lines : ['我的小游戏'];
    }

    // 自动生成封面：渐变底色 + 光斑 + 斜纹 + 手柄 + 作品名
    function drawCover(name) {
        const cv = $('st-pub-cover-canvas');
        if (!cv || !cv.getContext) return;
        const ctx = cv.getContext('2d');
        const W = cv.width, H = cv.height;
        const title = String(name || '').trim() || '我的小游戏';
        const pal = PUB_PALETTES[hashStr(title) % PUB_PALETTES.length];

        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, pal[0]);
        g.addColorStop(0.55, pal[1]);
        g.addColorStop(1, pal[2]);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(W - 70, 40, 150, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(50, H + 20, 130, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = 0.07;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        for (let x = -H; x < W; x += 34) {
            ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + H, 0); ctx.stroke();
        }
        ctx.restore();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        (function () {
            var gp = new Path2D('M21.58 16.09l-1.09-7.66C20.21 6.46 18.52 5 16.53 5H7.47C5.48 5 3.79 6.46 3.51 8.43l-1.09 7.66C2.2 17.63 3.39 19 4.94 19c.68 0 1.32-.27 1.8-.75L9 16h6l2.25 2.25c.48.48 1.13.75 1.8.75 1.56 0 2.75-1.37 2.53-2.91zM11 11H9v2H8v-2H6v-1h2V8h1v2h2v1zm4.5 1c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm2.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z');
            ctx.save();
            ctx.translate(W / 2 - 42, 122 - 42);
            ctx.scale(3.5, 3.5);
            ctx.fillStyle = 'rgba(255,255,255,.92)';
            ctx.fill(gp, 'evenodd');
            ctx.restore();
        })();

        ctx.font = '700 40px "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif';
        const lines = wrapCoverText(ctx, title, W - 96, 2);
        const startY = lines.length === 1 ? 222 : 206;
        lines.forEach(function (ln, i) {
            ctx.fillStyle = 'rgba(0,0,0,.28)';
            ctx.fillText(ln, W / 2 + 2, startY + i * 48 + 2);
            ctx.fillStyle = '#fff';
            ctx.fillText(ln, W / 2, startY + i * 48);
        });

        ctx.font = '500 20px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(255,255,255,.78)';
        ctx.fillText('游戏工坊 · 在线创作', 36, H - 34);
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        ctx.fillText('PLAY', W - 36, H - 34);
    }

    function resetCoverPick() {
        const input = $('st-pub-cover-file');
        const img = $('st-pub-cover-img');
        const cv = $('st-pub-cover-canvas');
        if (PUB.coverUrl) { try { URL.revokeObjectURL(PUB.coverUrl); } catch (e) {} }
        PUB.coverFile = null;
        PUB.coverUrl = '';
        if (input) input.value = '';
        if (img) { img.hidden = true; img.removeAttribute('src'); }
        if (cv) cv.hidden = false;
        $('st-pub-cover-reset').hidden = true;
    }

    function onCoverPick() {
        const input = $('st-pub-cover-file');
        const file = input.files && input.files[0];
        if (!file) return;
        if (!PUB_COVER_EXT.includes(fileExtOf(file.name))) {
            toast('封面图只支持 jpg/png/webp/gif');
            input.value = '';
            return;
        }
        if (file.size > PUB_COVER_MAX) {
            toast('封面图不能超过 5MB');
            input.value = '';
            return;
        }
        if (PUB.coverUrl) { try { URL.revokeObjectURL(PUB.coverUrl); } catch (e) {} }
        PUB.coverFile = file;
        PUB.coverUrl = URL.createObjectURL(file);
        const img = $('st-pub-cover-img');
        img.src = PUB.coverUrl;
        img.hidden = false;
        $('st-pub-cover-canvas').hidden = true;
        $('st-pub-cover-reset').hidden = false;
    }

    function setPubProgress(pct, text) {
        const box = $('st-pub-progress');
        if (pct <= 0) { box.hidden = true; return; }
        box.hidden = false;
        $('st-pub-progress-fill').style.width = Math.max(0, Math.min(100, pct * 100)).toFixed(1) + '%';
        $('st-pub-progress-text').textContent = text || '';
    }

    function openPublish() {
        if (PUB.busy) return;
        let uid = '';
        try { uid = localStorage.getItem('userId') || ''; } catch (e) { /* 隐私模式 */ }
        if (!uid) {
            toast('请先登录再发布作品');
            try { sessionStorage.setItem('yt_from', 'studio.html'); } catch (e) { /* 忽略 */ }
            setTimeout(function () { location.href = 'login.html'; }, 800);
            return;
        }
        collectState();
        $('st-pub-name').value = state.name || '我的小游戏';
        if (!$('st-pub-version').value.trim()) $('st-pub-version').value = '1.0.0';
        resetCoverPick();
        drawCover($('st-pub-name').value);
        $('st-pub-form').hidden = false;
        $('st-pub-done').hidden = true;
        $('st-pub-foot').hidden = false;
        setPubProgress(0);
        $('st-pub-submit').disabled = false;
        $('st-pub-submit').textContent = '确认发布';
        $('st-pub-modal').hidden = false;
        setTimeout(function () { $('st-pub-intro').focus(); }, 30);
    }

    function closePublish() {
        if (PUB.busy) return;
        $('st-pub-modal').hidden = true;
    }

    function uploadWithProgress(url, file, onProgress) {
        return new Promise(function (resolve, reject) {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', url);
            xhr.upload.onprogress = function (e) {
                if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
            };
            xhr.onload = function () {
                let data = null;
                try { data = JSON.parse(xhr.responseText); } catch (e) { /* 非 JSON */ }
                if (xhr.status >= 200 && xhr.status < 300 && data) resolve(data);
                else reject(new Error((data && data.message) || ('上传失败（HTTP ' + xhr.status + '）')));
            };
            xhr.onerror = function () { reject(new Error('网络错误，上传中断')); };
            const fd = new FormData();
            fd.append('file', file);
            xhr.send(fd);
        });
    }

    async function postForm(url, params) {
        const q = new URLSearchParams();
        Object.keys(params).forEach(function (k) {
            if (params[k] !== undefined && params[k] !== null) q.append(k, String(params[k]));
        });
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
            body: q.toString()
        });
        if (!res.ok && res.status === 404) throw new Error('接口不存在(404)：' + url);
        return res.json();
    }

    async function submitPublish() {
        if (PUB.busy) return;
        const name = $('st-pub-name').value.trim();
        const intro = $('st-pub-intro').value.trim();
        const version = $('st-pub-version').value.trim() || '1.0.0';
        if (!name) { toast('请填写游戏名称'); $('st-pub-name').focus(); return; }
        if (name.length > 50) { toast('游戏名称不能超过 50 个字'); $('st-pub-name').focus(); return; }
        if (!intro) { toast('请填写游戏简介，方便玩家了解玩法'); $('st-pub-intro').focus(); return; }
        if (version.length > 30) { toast('版本号不能超过 30 个字符'); $('st-pub-version').focus(); return; }

        PUB.busy = true;
        const btn = $('st-pub-submit');
        btn.disabled = true;
        btn.textContent = '发布中…';
        try {
            collectState();
            const html = buildDoc(false);
            const file = new File([html], safeFileName(name) + '.html', { type: 'text/html' });
            setPubProgress(0.04, '正在打包作品（' + (file.size / 1024).toFixed(1) + ' KB）…');
            const pkgRes = await uploadWithProgress('/api/function/upload/package', file, function (p) {
                setPubProgress(0.04 + p * 0.56, '正在上传游戏包 ' + Math.round(p * 100) + '%');
            });
            if (!okRes(pkgRes) || !pkgRes.data || !pkgRes.data.gameFilePath) {
                throw new Error((pkgRes && pkgRes.message) || '游戏包上传失败');
            }
            const gameFilePath = pkgRes.data.gameFilePath;

            // 封面：用户选的图，或自动生成的 PNG；封面失败不阻塞发布
            let coverPath = '';
            let coverBlob = PUB.coverFile;
            if (!coverBlob) {
                coverBlob = await new Promise(function (resolve) {
                    $('st-pub-cover-canvas').toBlob(resolve, 'image/png');
                });
            }
            if (coverBlob) {
                try {
                    const ext = PUB.coverFile ? fileExtOf(PUB.coverFile.name) : 'png';
                    const coverFile = new File([coverBlob], 'cover.' + ext, { type: coverBlob.type || 'image/png' });
                    setPubProgress(0.65, '正在上传封面…');
                    const cRes = await uploadWithProgress('/api/function/upload/cover', coverFile, function (p) {
                        setPubProgress(0.65 + p * 0.15, '正在上传封面 ' + Math.round(p * 100) + '%');
                    });
                    if (okRes(cRes) && cRes.data && cRes.data.coverPath) coverPath = cRes.data.coverPath;
                } catch (e) { /* 封面失败继续发布 */ }
            }

            setPubProgress(0.85, '正在创建游戏…');
            const params = { gameName: name, gameIntroduction: intro, gameFilePath: gameFilePath, version: version };
            if (coverPath) params.coverPath = coverPath;
            const addRes = await postForm('/api/function/add/game', params);
            if (!okRes(addRes) || !addRes.data || !addRes.data.gameId) {
                throw new Error((addRes && addRes.message) || '创建游戏失败');
            }
            const gameId = addRes.data.gameId;

            setPubProgress(0.95, '正在上架到游戏中心…');
            let onShelf = false;
            try {
                const pubRes = await postForm('/api/function/success/is_public', { gameId: gameId });
                onShelf = okRes(pubRes);
            } catch (e) { /* 上架失败仍算创建成功，可去功能空间手动上架 */ }

            $('st-pub-form').hidden = true;
            $('st-pub-foot').hidden = true;
            $('st-pub-progress').hidden = true;
            $('st-pub-done').hidden = false;
            $('st-pub-done-text').textContent = '《' + name + '》 v' + version + (onShelf
                ? ' 已上架到游戏中心，游客可以立即在线试玩或下载离线运行。'
                : ' 已创建成功，请到「功能空间」手动上架。');
            $('st-pub-link-game').href = 'game.html?gameId=' + encodeURIComponent(gameId);
            setStatus('已发布到游戏中心 · ' + clock());
            toast('🎉 发布成功！');
        } catch (e) {
            toast('发布失败：' + (e && e.message ? e.message : e));
            setPubProgress(0);
        } finally {
            PUB.busy = false;
            btn.disabled = false;
            btn.textContent = '确认发布';
        }
    }

    function initPublish() {
        $('st-publish').addEventListener('click', openPublish);
        $('st-pub-submit').addEventListener('click', submitPublish);
        $('st-pub-cover-file').addEventListener('change', onCoverPick);
        $('st-pub-cover-reset').addEventListener('click', function () {
            resetCoverPick();
            drawCover($('st-pub-name').value);
        });
        $('st-pub-name').addEventListener('input', function () {
            if (!PUB.coverFile) drawCover($('st-pub-name').value);
        });
        $('st-pub-modal').querySelectorAll('[data-close]').forEach(function (el) {
            el.addEventListener('click', closePublish);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !$('st-pub-modal').hidden) closePublish();
        });
    }

    // ---------- 设备尺寸 ----------
    function setPreviewSize(size) {
        document.querySelectorAll('.st-size').forEach(function (b) {
            b.classList.toggle('active', b.dataset.size === size);
        });
        const wrap = $('st-prev-wrap');
        if (size === 'auto') {
            frame.style.width = '100%';
            frame.style.height = '100%';
            wrap.classList.remove('fixed-size');
        } else {
            const parts = size.split('x');
            frame.style.width = parts[0] + 'px';
            frame.style.height = parts[1] + 'px';
            wrap.classList.add('fixed-size');
        }
    }

    // ---------- 分栏拖拽 ----------
    function initSplitter() {
        const saved = parseFloat(readStorage(SPLIT_KEY));
        if (saved >= 28 && saved <= 72) left.style.width = saved + '%';

        split.addEventListener('pointerdown', function (e) {
            dragging = true;
            try { split.setPointerCapture(e.pointerId); } catch (err) {}
            document.body.classList.add('st-resizing');
            e.preventDefault();
        });
        split.addEventListener('pointermove', function (e) {
            if (!dragging) return;
            const rect = main.getBoundingClientRect();
            if (!rect.width) return;
            let pct = (e.clientX - rect.left) / rect.width * 100;
            pct = Math.max(28, Math.min(72, pct));
            left.style.width = pct + '%';
            writeStorage(SPLIT_KEY, String(pct));
        });
        const end = function () {
            if (!dragging) return;
            dragging = false;
            document.body.classList.remove('st-resizing');
            Object.keys(editors).forEach(function (k) { editors[k].refresh(); });
        };
        split.addEventListener('pointerup', end);
        split.addEventListener('pointercancel', end);
        split.addEventListener('dblclick', function () {
            left.style.width = '48%';
            writeStorage(SPLIT_KEY, '48');
            Object.keys(editors).forEach(function (k) { editors[k].refresh(); });
        });
    }

    // ---------- 启动 ----------
    function init() {
        fillTemplateSelect();
        initEditors();
        initSplitter();
        initPublish();

        // 按钮与标签事件
        document.querySelectorAll('.st-tab').forEach(function (b) {
            b.addEventListener('click', function () { switchTab(b.dataset.lang); });
        });
        $('st-run').addEventListener('click', runPreview);
        $('st-reload').addEventListener('click', runPreview);
        $('st-save').addEventListener('click', function () { saveDraft(false); });
        $('st-export').addEventListener('click', exportHtml);
        $('st-open').addEventListener('click', openInNewWindow);
        $('st-console-clear').addEventListener('click', clearConsole);
        $('st-console-toggle').addEventListener('click', function () {
            const collapsed = consolePanel.classList.toggle('collapsed');
            $('st-console-toggle').textContent = collapsed ? '展开' : '收起';
        });
        document.querySelectorAll('.st-size').forEach(function (b) {
            b.addEventListener('click', function () { setPreviewSize(b.dataset.size); });
        });
        $('st-tpl').addEventListener('change', function () {
            const tpl = TEMPLATES.find(function (t) { return t.id === $('st-tpl').value; });
            if (!tpl) return;
            if (!confirm('切换模板会用「' + tpl.name + '」的示例代码替换当前代码，确定继续吗？')) {
                $('st-tpl').value = state.template;
                return;
            }
            applyTemplate(tpl);
        });
        $('st-name').addEventListener('input', scheduleAutosave);

        // 快捷键：Ctrl/Cmd+S 保存，Ctrl/Cmd+Enter 运行（在编辑区外同样生效）
        document.addEventListener('keydown', function (e) {
            const mod = e.ctrlKey || e.metaKey;
            if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); saveDraft(false); }
            else if (mod && e.key === 'Enter') { e.preventDefault(); runPreview(); }
        });

        // 恢复草稿或加载默认模板（贪吃蛇，打开即可玩）
        const draft = restoreDraft();
        const defaultTpl = TEMPLATES.find(function (t) { return t.id === 'snake'; }) || TEMPLATES[0];
        if (draft) {
            state.template = draft.template || (defaultTpl ? defaultTpl.id : '');
            state.name = draft.name || '我的小游戏';
            $('st-name').value = state.name;
            if (TEMPLATES.some(function (t) { return t.id === state.template; })) $('st-tpl').value = state.template;
            else if (defaultTpl) $('st-tpl').value = defaultTpl.id;
            setEditorValues(draft.html || '', draft.css || '', draft.js || '');
            runPreview();
            setStatus('已恢复上次草稿 · ' + clock());
        } else if (defaultTpl) {
            applyTemplate(defaultTpl, { silent: true });
            setStatus('已载入模板：' + defaultTpl.name);
        }

        // 让隐藏标签页的编辑器在首次切入时尺寸正确
        switchTab('html');
        window.addEventListener('resize', function () {
            if (editors.html) editors.html.refresh();
            if (currentLang && editors[currentLang]) editors[currentLang].refresh();
        });
        window.addEventListener('beforeunload', function () { saveDraft(true); });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
