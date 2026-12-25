/* ===== 在线算法刷题平台（题库练习 + 模拟考试 + 代码判题 + LeetCode 风格工作台）=====
 * 依赖：YT（common.js 的 api / toast / esc / user / requireLogin）、CodeMirror 5（本地 vendor）
 * 页面：algorithm.html
 */
(function () {
    'use strict';

    const $ = id => document.getElementById(id);
    const toast = msg => YT.toast(msg);

    const DIFF_NAME = { 1: '简单', 2: '中等', 3: '困难' };
    const VERDICT = {
        AC: ['通过', 'ok'],
        OK: ['运行完成', 'ok'],
        WA: ['答案错误', 'bad'],
        TLE: ['运行超时', 'warn'],
        RE: ['运行时错误', 'bad'],
        CE: ['编译错误', 'bad']
    };
    const LANG_MODE = {
        'Python': 'text/x-python',
        'C++': 'text/x-c++src',
        'C': 'text/x-csrc',
        'Java': 'text/x-java',
        'C#': 'text/x-csharp'
    };
    const LANG_HINT = {
        'Python': 'python -X utf8 · 独立进程',
        'C++': 'g++ -O2 · 独立进程',
        'C': 'gcc -O2 · 独立进程',
        'Java': '类名必须为 Main',
        'C#': 'dotnet · class Program'
    };
    const TPL = {
        'Python': `import sys

def main():
    data = sys.stdin.read().split()
    # 在这里编写你的代码：从 stdin 读入数据，向 stdout 输出答案


if __name__ == '__main__':
    main()
`,
        'C++': `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    // 在这里编写你的代码：从 cin 读入数据，向 cout 输出答案

    return 0;
}
`,
        'C': `#include <stdio.h>

int main() {
    // 在这里编写你的代码：从 stdin 读入数据，向 stdout 输出答案

    return 0;
}
`,
        'Java': `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // 在这里编写你的代码：从标准输入读入数据，向标准输出打印答案

    }
}
`,
        'C#': `using System;

class Program {
    static void Main() {
        // 在这里编写你的代码：从控制台读入数据，向控制台输出答案

    }
}
`
    };
    const DRAFT_KEY = 'yt_algo_draft_v1';

    let drafts = {};
    try { drafts = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}') || {}; } catch (e) { drafts = {}; }

    const S = {
        view: 'home',
        tab: 'practice',
        difficulty: 0,
        keyword: '',
        problems: [],
        overview: null,
        problem: null,
        currentQid: null,
        exam: null,
        examId: null,
        examQ: null,
        lastExamResult: null,
        lang: 'Python',
        remain: 0,
        timer: null,
        running: false,
        editor: null,
        dtab: 'desc',
        descFont: 14,
        consoleOpen: true,
        aiMsgs: [],
        aiBusy: false,
        aiAbort: null
    };

    let loadingCode = false;
    let draftTimer = null;
    let kwTimer = null;

    function uid() { const u = YT.user(); return u ? u.userId : ''; }

    function ensureLogin() {
        if (YT.user()) return true;
        YT.requireLogin('请先登录后再操作');
        return false;
    }

    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    function fmtRemain(sec) {
        sec = Math.max(0, Math.floor(Number(sec) || 0));
        return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
    }
    function fmtTime(t) {
        if (!t) return '—';
        return String(t).replace('T', ' ').slice(0, 16);
    }
    function resultBadge(status) {
        const v = VERDICT[status] || [status || '未知', 'bad'];
        return `<span class="algo-badge ${v[0] === '运行完成' ? 'ok' : v[1] === 'ok' ? 'ok' : v[1] === 'warn' ? 'diff-2' : 'bad'}">${YT.esc(v[0])}</span>`;
    }
    function verdictPill(status) {
        const v = VERDICT[status] || [status || '未知', 'bad'];
        return `<span class="algo-verdict ${v[1]}">${YT.esc(v[0])}</span>`;
    }
    function block(label, text) {
        return `<div class="algo-block"><div class="algo-block-label">${YT.esc(label)}</div><pre>${YT.esc(text == null ? '' : text)}</pre></div>`;
    }
    function showError(msg) {
        $('algo-result').innerHTML = `<div class="algo-fail-note">⚠ ${YT.esc(msg)}</div>`;
    }

    // ===================== AI 答疑（艾米丽·黛儿） =====================
    function aiTextHtml(text) {
        let s = text == null ? '' : String(text);
        // 流式输出时围栏可能还没闭合，临时补齐，代码块可以边生成边成型
        if ((s.match(/```/g) || []).length % 2 === 1) s += '\n```';
        // 与主页 DeepSeek 助手共用同一套渲染：代码块 / 行内代码 / KaTeX 公式 / 标题 / 加粗
        return YT.renderRich(s);
    }

    function resetAiChat() {
        if (S.aiAbort) { S.aiAbort.abort(); S.aiAbort = null; }
        S.aiMsgs = [];
        S.aiBusy = false;
    }

    function renderAiChat() {
        const box = $('algo-dtab-ai');
        if (!box) return;
        const intro = `
            <div class="lc-ai-intro">
                <div class="lc-ai-intro-head"><img class="lc-ai-avatar" src="images/cs-avatar.png" alt=""><h3>艾米丽·黛儿 · 本题答疑</h3></div>
                <p>只解答当前这道题。讲思路、解释样例、给参考代码都可以；无关问题会被拒绝。</p>
                <div class="lc-ai-quick">
                    <button type="button" data-ai-q="讲讲解题思路">讲讲解题思路</button>
                    <button type="button" data-ai-q="样例输入输出为什么是这个？">解释样例</button>
                    <button type="button" data-ai-q="给我一份带注释的参考代码">给参考代码</button>
                    <button type="button" data-ai-q="这个解法的时间和空间复杂度是多少？">分析复杂度</button>
                </div>
            </div>`;
        const msgs = S.aiMsgs.map((m, i) => `
            <div class="lc-ai-msg ${m.role === 'user' ? 'user' : 'ai'}" id="algo-ai-msg-${i}">
                <div class="lc-ai-role">${m.role === 'user' ? '我' : '<img class="lc-ai-avatar" src="images/cs-avatar.png" alt="">艾米丽·黛儿'}</div>
                <div class="lc-ai-bubble">${aiTextHtml(m.content)}${m.streaming ? '<span class="lc-ai-caret"></span>' : ''}</div>
            </div>`).join('');
        box.innerHTML = `
            <div class="lc-ai-msgs" id="algo-ai-msgs">${intro}${msgs}</div>
            <div class="lc-ai-compose">
                <div class="lc-ai-input-row">
                    <textarea id="algo-ai-text" rows="2" maxlength="1000" placeholder="针对本题提问，例如：我这一步为什么错了？"></textarea>
                    <button type="button" id="algo-ai-send" ${S.aiBusy ? 'disabled' : ''}>${S.aiBusy ? '回答中…' : '发送'}</button>
                </div>
                <div class="lc-ai-hint">
                    <span>仅回答本题相关内容 · Ctrl + Enter 发送</span>
                    <button type="button" id="algo-ai-clear">清空对话</button>
                </div>
            </div>`;
        const scroll = $('algo-ai-msgs');
        if (scroll) scroll.scrollTop = scroll.scrollHeight;
    }

    function updateAiBubble(idx, content, streaming) {
        const el = document.querySelector('#algo-ai-msg-' + idx + ' .lc-ai-bubble');
        if (!el) return;
        el.innerHTML = aiTextHtml(content) + (streaming ? '<span class="lc-ai-caret"></span>' : '');
        const scroll = $('algo-ai-msgs');
        if (scroll) scroll.scrollTop = scroll.scrollHeight;
    }

    async function sendAiQuestion(text) {
        const q = String(text == null ? '' : text).trim();
        if (!q) return;
        if (!S.currentQid) { toast('请先打开一道题目'); return; }
        if (S.aiBusy) { toast('AI 正在回答，请稍候'); return; }

        S.aiMsgs.push({ role: 'user', content: q, streaming: false });
        const idx = S.aiMsgs.push({ role: 'ai', content: '', streaming: true }) - 1;
        S.aiBusy = true;
        renderAiChat();

        const controller = new AbortController();
        S.aiAbort = controller;
        let answer = '';
        try {
            const params = new URLSearchParams();
            params.append('questionId', String(S.currentQid));
            params.append('userQuestion', q);
            const res = await fetch('/api/algorithm/practice/ai', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
                body: params.toString(),
                signal: controller.signal
            });
            if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
            const reader = res.body.getReader();
            const decoder = new TextDecoder('utf-8');
            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                answer += decoder.decode(value, { stream: true });
                updateAiBubble(idx, answer, true);
            }
            answer += decoder.decode();
            if (!answer.trim()) answer = '（没有收到回答，请再试一次）';
        } catch (e) {
            answer = controller.signal.aborted ? '（已取消）' : '答疑暂时不可用：' + (e && e.message ? e.message : '网络错误');
        } finally {
            if (S.aiMsgs[idx]) {
                S.aiMsgs[idx].content = answer;
                S.aiMsgs[idx].streaming = false;
            }
            if (S.aiAbort === controller) S.aiAbort = null;
            S.aiBusy = false;
            renderAiChat();
        }
    }

    function setBusy(busy, text) {
        S.running = busy;
        const runBtn = $('algo-run'), subBtn = $('algo-submit');
        if (runBtn) runBtn.disabled = busy;
        if (subBtn) subBtn.disabled = busy;
        if (busy) {
            setConsoleOpen(true);
            $('algo-result').innerHTML = `<div class="lc-res-loading">⏳ ${YT.esc(text || '正在处理…')}</div>`;
        }
    }

    // ===================== 草稿 =====================
    function setSaveState(text) {
        const el = $('algo-save-state');
        if (el) el.textContent = text;
    }
    function saveDraftNow() {
        if (!S.currentQid || !S.editor) return;
        const key = String(S.currentQid);
        if (!drafts[key]) drafts[key] = {};
        drafts[key][S.lang] = S.editor.getValue();
        try { localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts)); } catch (e) { /* 存储满 / 隐私模式忽略 */ }
        setSaveState('已存储');
    }
    function scheduleSaveDraft() {
        setSaveState('保存中…');
        clearTimeout(draftTimer);
        draftTimer = setTimeout(saveDraftNow, 250);
    }

    // ===================== 视图切换 =====================
    function showView(v) {
        S.view = v;
        $('algo-home').hidden = v !== 'home';
        $('algo-solve').hidden = v !== 'solve';
        document.body.classList.toggle('algo-solving', v === 'solve');
        window.scrollTo(0, 0);
    }

    function switchTab(tab) {
        S.tab = tab;
        document.querySelectorAll('.algo-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
        $('algo-pane-practice').hidden = tab !== 'practice';
        $('algo-pane-exam').hidden = tab !== 'exam';
        $('algo-pane-subs').hidden = tab !== 'subs';
        if (tab === 'exam') renderExamTab();
        else if (tab === 'subs') renderSubsTab();
        else loadProblemsQuietly();
    }

    // ===================== 题库列表 =====================
    async function loadProblems() {
        const box = $('algo-list');
        box.innerHTML = '<div class="algo-loading">正在加载题库…</div>';
        try {
            const res = await YT.api.get('/api/algorithm/list', {
                difficulty: S.difficulty, keyword: S.keyword, userId: uid()
            });
            if (!res.success) { box.innerHTML = `<div class="algo-empty">${YT.esc(res.message || '加载失败')}</div>`; return; }
            S.problems = res.data || [];
            renderProblemList();
        } catch (e) {
            box.innerHTML = `<div class="algo-empty">请求失败：${YT.esc(e.message)}</div>`;
        }
    }

    async function loadProblemsQuietly() {
        try {
            const res = await YT.api.get('/api/algorithm/list', {
                difficulty: S.difficulty, keyword: S.keyword, userId: uid()
            });
            if (res.success) { S.problems = res.data || []; renderProblemList(); }
        } catch (e) { /* 静默失败 */ }
    }

    function renderProblemList() {
        const rows = S.problems || [];
        $('algo-count').textContent = `共 ${rows.length} 题`;
        if (!rows.length) {
            $('algo-list').innerHTML = '<div class="algo-empty">没有找到符合条件的题目</div>';
            return;
        }
        $('algo-list').innerHTML = rows.map(p => {
            const solved = Number(p.solved) === 1;
            return `<button type="button" class="algo-row${solved ? ' solved' : ''}" data-id="${p.id}">
                <span class="algo-row-state">${solved ? '✓' : '○'}</span>
                <span class="algo-row-no">#${pad2(Number(p.question_no))}</span>
                <span class="algo-row-title">${YT.esc(p.title)}</span>
                <span class="algo-badge diff-${p.difficulty}">${DIFF_NAME[p.difficulty] || '未知'}</span>
                <span class="algo-row-meta">${Number(p.testcase_count)} 组用例 · ${Number(p.time_limit)} ms</span>
                <span class="algo-row-go">开始做题 →</span>
            </button>`;
        }).join('');
    }

    // ===================== 顶部总览 / 计时器 =====================
    function renderOverview() {
        const box = $('algo-overview');
        const u = YT.user();
        if (!u) {
            box.innerHTML = `<div class="algo-login-box"><div>登录后即可刷题、提交判题、参加模拟考试，通关后还能获得「游戏创作者」身份。</div><a class="btn primary sm" href="login.html">去登录</a></div>`;
            return;
        }
        const ov = S.overview;
        if (!ov) {
            box.innerHTML = `<div class="algo-login-box"><div>正在加载学习状态…</div></div>`;
            return;
        }
        const total = Number(ov.total_problems) || 0;
        const solved = Number(ov.solved) || 0;
        const pct = total > 0 ? Math.round(solved * 100 / total) : 0;
        const creator = !!ov.is_creator;
        let html = `<div class="algo-ov-grid">
            <div class="algo-ov-card creator${creator ? ' ok' : ''}">
                <div class="algo-ov-label">游戏创作者身份</div>
                <div class="algo-ov-value">${creator ? '<i class="gamepad-icon"></i> 已成为游戏创作者' : '尚未获得'}</div>
                <div class="algo-ov-hint">${creator ? '可在游戏工坊发布游戏、在功能空间上架作品' : '模拟考试达到 4 分即可获得该身份'}</div>
            </div>
            <div class="algo-ov-card">
                <div class="algo-ov-label">练习进度（练习模式 AC）</div>
                <div class="algo-ov-value">${solved} <span>/ ${total} 题</span></div>
                <div class="algo-progress"><i style="width:${pct}%"></i></div>
            </div>
            <div class="algo-ov-card">
                <div class="algo-ov-label">考试最佳成绩</div>
                <div class="algo-ov-value">${Number(ov.best_score) || 0} <span>/ 11 分</span></div>
                <div class="algo-ov-hint">已参加 ${Number(ov.exam_count) || 0} 场考试 · 累计提交 ${Number(ov.total_submit) || 0} 次</div>
            </div>
        </div>`;
        if (ov.active_exam_id) {
            html += `<div class="algo-active-exam">
                <div>⏳ 你有一场进行中的模拟考试，当前 <b>${Number(ov.active_exam_score) || 0} / 11</b> 分，剩余 <b class="algo-countdown">${fmtRemain(S.remain || ov.active_exam_remain)}</b></div>
                <button type="button" class="btn sm primary" id="algo-resume-exam">继续考试</button>
            </div>`;
        }
        box.innerHTML = html;
        const rb = $('algo-resume-exam');
        if (rb) {
            rb.addEventListener('click', async () => {
                if (!S.exam) {
                    try {
                        const res = await YT.api.get('/api/algorithm/exam/current', { userId: uid() });
                        if (res.success && res.data) { S.exam = res.data; startTimer(res.data.remain_seconds); }
                    } catch (e) { /* ignore */ }
                }
                if (S.exam) switchTab('exam'); else { loadOverview(true); }
            });
        }
    }

    function updateCountdown() {
        const text = fmtRemain(S.remain);
        document.querySelectorAll('.algo-countdown').forEach(el => { el.textContent = text; });
    }

    function stopTimer() {
        if (S.timer) { clearInterval(S.timer); S.timer = null; }
    }

    function startTimer(seconds) {
        stopTimer();
        S.remain = Math.max(0, Math.floor(Number(seconds) || 0));
        updateCountdown();
        if (S.remain <= 0) { handleExamExpired(); return; }
        S.timer = setInterval(() => {
            S.remain -= 1;
            if (S.remain <= 0) {
                S.remain = 0;
                updateCountdown();
                stopTimer();
                handleExamExpired();
            } else {
                updateCountdown();
            }
        }, 1000);
    }

    async function handleExamExpired() {
        toast('⏰ 考试时间到，正在自动交卷…');
        if (S.exam) {
            try {
                const res = await YT.api.post('/api/algorithm/exam/finish', { examId: S.exam.id, userId: uid() });
                if (res.success && res.data) S.lastExamResult = res.data;
            } catch (e) { /* ignore */ }
        }
        S.exam = null; S.examId = null; S.examQ = null;
        toast('已自动交卷');
        if (S.view === 'solve') showView('home');
        switchTab('exam');
        loadOverview(true);
    }

    async function loadOverview(silent) {
        if (!YT.user()) { S.overview = null; renderOverview(); return; }
        try {
            const res = await YT.api.get('/api/algorithm/overview', { userId: uid() });
            if (!res.success) {
                S.overview = null;
                renderOverview();
                if (!silent) toast(res.message || '获取学习状态失败');
                return;
            }
            S.overview = res.data;
            const ov = S.overview;
            if (ov.active_exam_id) {
                if (S.exam && Number(S.exam.id) === Number(ov.active_exam_id)) {
                    S.exam.score = ov.active_exam_score;
                    if (!S.timer) startTimer(S.remain > 0 ? S.remain : ov.active_exam_remain);
                    const serverRemain = Number(ov.active_exam_remain) || 0;
                    if (Math.abs((Number(S.remain) || 0) - serverRemain) > 3) { S.remain = serverRemain; updateCountdown(); }
                    updateBanner();
                } else {
                    const cur = await YT.api.get('/api/algorithm/exam/current', { userId: uid() });
                    if (cur.success && cur.data) {
                        S.exam = cur.data;
                        startTimer(cur.data.remain_seconds);
                        if (S.tab === 'exam' && S.view === 'home') renderExamTab();
                        if (S.view === 'solve' && S.examId) updateBanner();
                    }
                }
            } else {
                if (S.timer) stopTimer();
                if (S.exam) {
                    S.exam = null; S.examId = null; S.examQ = null;
                    if (S.view === 'solve') { showView('home'); switchTab('exam'); }
                    else if (S.tab === 'exam') renderExamTab();
                }
            }
            renderOverview();
        } catch (e) {
            if (!silent) toast('获取学习状态失败：' + e.message);
        }
    }

    // ===================== 代码编辑器 =====================
    function initEditor() {
        S.editor = CodeMirror($('algo-editor'), {
            value: TPL.Python,
            mode: LANG_MODE.Python,
            theme: 'algo',
            lineNumbers: true,
            indentUnit: 4,
            tabSize: 4,
            smartIndent: true,
            autoCloseBrackets: true,
            matchBrackets: true,
            lineWrapping: false,
            extraKeys: {
                'Tab': function (cm) {
                    if (cm.somethingSelected()) cm.indentSelection('add');
                    else cm.replaceSelection('    ', 'end');
                },
                'Ctrl-Enter': function () { submitCode(); },
                'Cmd-Enter': function () { submitCode(); },
                "Ctrl-'": function () { runTest(); },
                'Shift-Tab': function (cm) { cm.indentSelection('subtract'); }
            }
        });
        S.editor.on('change', function () {
            if (loadingCode) return;
            scheduleSaveDraft();
        });
        S.editor.on('cursorActivity', function () {
            const c = S.editor.getCursor();
            const el = $('algo-cursor-pos');
            if (el) el.textContent = `行 ${c.line + 1}, 列 ${c.ch + 1}`;
        });
        $('algo-lang-hint').textContent = LANG_HINT.Python;
    }

    function loadCodeForCurrent() {
        const key = String(S.currentQid);
        const saved = drafts[key] && drafts[key][S.lang];
        const code = (typeof saved === 'string' && saved.length) ? saved : (TPL[S.lang] || '');
        loadingCode = true;
        S.editor.setValue(code);
        loadingCode = false;
        S.editor.setOption('mode', LANG_MODE[S.lang] || 'text/plain');
        $('algo-lang-hint').textContent = LANG_HINT[S.lang] || '';
        setTimeout(function () { S.editor.refresh(); }, 0);
    }

    function applyDescFont() {
        const el = $('algo-desc-scroll');
        if (el) el.style.setProperty('--lc-desc-fs', S.descFont + 'px');
    }

    function onLanguageChange() {
        const lang = $('algo-lang').value;
        if (lang === S.lang) return;
        const cur = S.editor.getValue();
        if (cur.trim() && cur.trim() !== (TPL[S.lang] || '').trim()) {
            if (!confirm(`切换为 ${lang} 会替换当前编辑器里的代码（各语言草稿仍分别保存），确定切换吗？`)) {
                $('algo-lang').value = S.lang;
                return;
            }
        }
        saveDraftNow();
        S.lang = lang;
        loadCodeForCurrent();
        S.editor.focus();
    }

    // ===================== 题面排版（把纯文本题面排成 LeetCode 风格） =====================
    function decorateInline(escaped) {
        // 把含数字 / 比较符的括号约束（如 （1 ≤ n ≤ 100））渲染成行内代码块
        return escaped.replace(/（([^（）]{1, 90})）/g, function (m, inner) {
            return /[0-9≤≥≠<>]/.test(inner) ? `（<code class="lc-ic">${inner}</code>）` : m;
        });
    }
    function parseProblemSections(text) {
        const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
        const labelMap = { '题目描述': 'desc', '输入格式': 'input', '输出格式': 'output', '示例输入': 'sampleIn', '示例输出': 'sampleOut' };
        const secs = [];
        let cur = null, buf = [];
        const flush = () => { if (cur) secs.push({ type: cur, lines: buf.slice() }); };
        lines.forEach(raw => {
            const t = raw.trim();
            const m = t.match(/^(题目描述|输入格式|输出格式|示例输入|示例输出)[：:]\s*$/);
            if (m) { flush(); cur = labelMap[m[1]]; buf = []; return; }
            if (cur) buf.push(raw.replace(/\s+$/, ''));
        });
        flush();
        return secs;
    }
    function toParagraphs(lines) {
        const parts = [];
        let cur = [];
        lines.forEach(l => {
            if (!l.trim()) { if (cur.length) { parts.push(cur.join('\n')); cur = []; } }
            else cur.push(l);
        });
        if (cur.length) parts.push(cur.join('\n'));
        return parts;
    }
    function renderSample(sample) {
        let out = '<div class="lc-sample"><div class="lc-sample-title">示例 1：</div>';
        if (sample.in != null) out += `<div class="lc-sample-row"><span class="lc-k">输入：</span><code class="lc-ic block">${YT.esc(sample.in)}</code></div>`;
        if (sample.out != null) out += `<div class="lc-sample-row"><span class="lc-k">输出：</span><code class="lc-ic block">${YT.esc(sample.out)}</code></div>`;
        out += '</div>';
        return out;
    }
    function formatProblemText(text) {
        const secs = parseProblemSections(text);
        if (!secs.length) {
            return `<p class="lc-p">${decorateInline(YT.esc(String(text || '')))}</p>`;
        }
        const labelOf = { input: '输入格式：', output: '输出格式：' };
        let html = '';
        let sample = null;
        const flushSample = () => { if (sample) { html += renderSample(sample); sample = null; } };
        secs.forEach(sec => {
            if (sec.type === 'sampleIn' || sec.type === 'sampleOut') {
                if (!sample) sample = { in: null, out: null };
                const val = sec.lines.join('\n').replace(/^\n+|\n+$/g, '');
                if (sec.type === 'sampleIn') sample.in = val; else sample.out = val;
                return;
            }
            flushSample();
            if (sec.type === 'desc') {
                html += '<div class="lc-sec">' + toParagraphs(sec.lines).map(p => `<p class="lc-p">${decorateInline(YT.esc(p))}</p>`).join('') + '</div>';
            } else {
                html += `<div class="lc-sec"><div class="lc-sec-h">${labelOf[sec.type] || ''}</div>`
                    + toParagraphs(sec.lines).map(p => `<p class="lc-p">${decorateInline(YT.esc(p))}</p>`).join('') + '</div>';
            }
        });
        flushSample();
        return html;
    }

    // ===================== 做题页 =====================
    async function openProblem(id, examQ) {
        if (S.running) { toast('当前有代码正在运行，请稍候'); return; }
        if (examQ && !S.exam) { toast('考试已结束'); switchTab('exam'); return; }
        if (S.currentQid && S.editor) saveDraftNow();
        resetAiChat();
        let res;
        try {
            res = await YT.api.get('/api/algorithm/detail', { id: id, userId: uid() });
        } catch (e) {
            toast('加载题目失败：' + e.message);
            return;
        }
        if (!res.success) { toast(res.message || '加载题目失败'); return; }
        S.problem = res.data;
        S.currentQid = res.data.id;
        S.examQ = examQ || null;
        S.examId = examQ && S.exam ? S.exam.id : null;
        renderSolveView();
        showView('solve');
        setTimeout(function () { S.editor.refresh(); S.editor.focus(); }, 0);
    }

    function updateBanner() {
        const chip = $('algo-exam-banner');
        if (!chip) return;
        if (!S.examId || !S.exam) { chip.hidden = true; return; }
        chip.hidden = false;
        const qs = S.exam.questions || [];
        const idx = qs.findIndex(q => Number(q.question_id) === Number(S.currentQid));
        const q = S.examQ || (idx >= 0 ? qs[idx] : null);
        let text = '模拟考试';
        if (idx >= 0) text += ` · 第 ${idx + 1}/${qs.length} 题`;
        if (q) text += ` · 本题 ${Number(q.score) || 0} 分`;
        text += ` · 总分 ${Number(S.exam.score) || 0}/11`;
        $('algo-exam-banner-text').textContent = text;
        updateCountdown();
    }

    function renderSolveHead(p) {
        const inExam = !!S.examId && !!S.exam;
        const examQ = S.examQ;
        const solved = Number(p.solved) === 1;
        let stateChip = '';
        if (inExam) {
            const gained = examQ && Number(examQ.user_score) > 0;
            stateChip = `<span class="lc-chip lc-chip-state${gained ? ' done' : ''}" id="algo-extra-badge">${gained ? '本题已得分 +' + Number(examQ.user_score) : '本题 ' + (examQ ? Number(examQ.score) : '') + ' 分'}</span>`;
        } else if (solved) {
            stateChip = '<span class="lc-chip lc-chip-state done" id="algo-extra-badge">✓ 已通过</span>';
        }
        $('algo-desc-head').innerHTML = `
            <h2 class="lc-prob-title"><span class="lc-prob-no">${Number(p.question_no)}.</span> ${YT.esc(p.title)}</h2>
            <div class="lc-chips">
                <span class="lc-diff lc-diff-${p.difficulty}">${DIFF_NAME[p.difficulty] || '未知'}</span>
                ${stateChip}
                <span class="lc-chip">时间限制 ${Number(p.time_limit)} ms</span>
                <span class="lc-chip">内存限制 ${Number(p.memory_limit)} MB</span>
                <span class="lc-chip">${Number(p.testcase_count)} 组随机用例</span>
            </div>`;
    }

    function renderSolveView() {
        const p = S.problem;
        if (!p) return;
        const inExam = !!S.examId && !!S.exam;
        $('algo-back-text').textContent = inExam ? '返回考试' : '题库';
        $('algo-top-title').textContent = `${Number(p.question_no)}. ${p.title}${inExam ? ' · 模拟考试' : ''}`;
        renderSolveHead(p);
        $('algo-desc-body').innerHTML = formatProblemText(p.question_text || '');
        $('algo-desc-info').textContent = inExam
            ? '考试模式 · 每题仅首次 AC 计分 · 隐藏用例不公开'
            : `${Number(p.testcase_count)} 组随机用例 · 提交时运行全部用例`;
        updateBanner();
        updateNavButtons();

        switchDescTab('desc');
        applyDescFont();

        S.lang = $('algo-lang').value || 'Python';
        loadCodeForCurrent();
        $('algo-custom-input').value = '';
        $('algo-result').innerHTML = '<div class="lc-res-empty">点击右上角「运行」用随机用例或自定义输入自测，点击「提交」进行全量判题。</div>';
        setConsoleOpen(true);
        setConsoleZoom(false);
        setSaveState('已存储');
        const cp = $('algo-cursor-pos');
        if (cp) cp.textContent = '行 1, 列 1';
    }

    function goBack() {
        resetAiChat();
        if (S.examId) {
            S.examId = null; S.examQ = null;
            showView('home');
            if (S.exam) switchTab('exam'); else { switchTab('practice'); }
        } else {
            showView('home');
            switchTab('practice');
        }
    }

    // ===================== 上一题 / 下一题 / 随机 =====================
    function navList() {
        if (S.examId && S.exam) {
            return (S.exam.questions || []).map(q => ({ id: Number(q.question_id), examQ: q }));
        }
        return (S.problems || []).map(p => ({ id: Number(p.id), examQ: null }));
    }
    function updateNavButtons() {
        const list = navList();
        const idx = list.findIndex(x => x.id === Number(S.currentQid));
        const prev = $('algo-prev'), next = $('algo-next'), rnd = $('algo-random');
        if (prev) prev.disabled = idx <= 0;
        if (next) next.disabled = idx < 0 || idx >= list.length - 1;
        if (rnd) rnd.disabled = list.length <= 1;
    }
    async function navigateProblem(step) {
        if (S.running) { toast('当前有代码正在运行，请稍候'); return; }
        const list = navList();
        const idx = list.findIndex(x => x.id === Number(S.currentQid));
        const n = idx + step;
        if (idx < 0 || n < 0 || n >= list.length) return;
        await openProblem(list[n].id, list[n].examQ);
    }
    async function openRandomProblem() {
        if (S.running) { toast('当前有代码正在运行，请稍候'); return; }
        const pool = navList().filter(x => x.id !== Number(S.currentQid));
        if (!pool.length) return;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        await openProblem(pick.id, pick.examQ);
    }

    // ===================== 左面板：题目描述 / 本题提交记录 =====================
    function switchDescTab(tab) {
        S.dtab = tab;
        document.querySelectorAll('.lc-dtab').forEach(b => b.classList.toggle('active', b.dataset.dtab === tab));
        $('algo-dtab-desc').hidden = tab !== 'desc';
        $('algo-dtab-subs').hidden = tab !== 'subs';
        $('algo-dtab-ai').hidden = tab !== 'ai';
        $('algo-desc-scroll').classList.toggle('ai-mode', tab === 'ai');
        $('algo-desc-scroll').scrollTop = 0;
        if (tab === 'subs') loadProblemSubs();
        else if (tab === 'ai') renderAiChat();
    }

    async function loadProblemSubs() {
        const box = $('algo-dtab-subs');
        if (!box) return;
        if (!YT.user()) {
            box.innerHTML = '<div class="lc-tab-empty">登录后查看本题的提交记录。<a href="login.html">去登录</a></div>';
            return;
        }
        box.innerHTML = '<div class="lc-tab-empty">正在加载本题提交记录…</div>';
        try {
            const res = await YT.api.get('/api/algorithm/submissions', {
                userId: uid(), questionId: S.currentQid, limit: 50
            });
            if (!box.isConnected) return;
            if (!res.success) { box.innerHTML = `<div class="lc-tab-empty">${YT.esc(res.message || '加载失败')}</div>`; return; }
            const rows = res.data || [];
            if (!rows.length) { box.innerHTML = '<div class="lc-tab-empty">本题还没有提交记录，写点代码试试吧。</div>'; return; }
            box.innerHTML = `<div class="lc-subs-list">${rows.map(s => {
                const st = s.status === 'AC' ? 'ok' : s.status === 'TLE' ? 'warn' : 'bad';
                const v = VERDICT[s.status] || [s.status || '未知'];
                const extra = Number(s.mode) === 2 ? ('考试' + (Number(s.score) ? ' · ' + Number(s.score) + ' 分' : '')) : '练习';
                return `<div class="lc-sub-item">
                    <span class="lc-sub-status ${st}">${YT.esc(v[0])}</span>
                    <span class="lc-sub-title">${YT.esc(s.language)} · ${extra}</span>
                    <span class="lc-sub-date">${YT.esc(fmtTime(s.submit_time))}</span>
                </div>`;
            }).join('')}</div>`;
        } catch (e) {
            box.innerHTML = `<div class="lc-tab-empty">请求失败：${YT.esc(e.message)}</div>`;
        }
    }

    // ===================== 右面板：控制台 / 专注 =====================
    function setConsoleOpen(open) {
        S.consoleOpen = !!open;
        const c = $('algo-console');
        if (c) c.classList.toggle('collapsed', !S.consoleOpen);
        const t = $('algo-console-toggle');
        if (t) t.setAttribute('aria-expanded', String(S.consoleOpen));
        const rail = $('algo-console-rail');
        if (rail) rail.classList.toggle('active', S.consoleOpen);
        if (S.editor && S.view === 'solve') {
            setTimeout(function () { try { S.editor.refresh(); } catch (e) { /* ignore */ } }, 20);
        }
    }

    function setConsoleZoom(on) {
        const root = $('algo-solve');
        const btn = $('algo-focus');
        if (root) root.classList.toggle('lc-zoom', !!on);
        if (btn) {
            btn.classList.toggle('on', !!on);
            btn.title = on ? '退出专注模式：显示题目面板' : '专注模式：隐藏题目面板';
        }
        if (S.editor && S.view === 'solve') {
            setTimeout(function () { try { S.editor.refresh(); } catch (e) { /* ignore */ } }, 20);
        }
    }

    // ===================== 运行测试 / 提交 =====================
    async function runTest() {
        if (S.running) return;
        if (S.view !== 'solve' || !S.problem) return;
        if (!ensureLogin()) return;
        const code = S.editor.getValue();
        if (!code.trim()) { toast('请先编写代码'); return; }
        const custom = $('algo-custom-input').value;
        const params = { userId: uid(), questionId: S.currentQid, language: S.lang, code: code };
        if (custom.trim() !== '') params.customInput = custom;
        setBusy(true, custom.trim() !== '' ? '正在编译并运行你的输入…' : '正在编译并运行随机测试用例…');
        try {
            const res = await YT.api.post('/api/algorithm/run', params);
            if (!res.success) { showError(res.message || '运行失败'); return; }
            renderRunResult(res.data);
        } catch (e) {
            showError('请求失败：' + e.message);
        } finally {
            setBusy(false);
        }
    }

    function renderRunResult(d) {
        let html;
        if (d.mode === 'custom') {
            html = `<div class="algo-res-head">${verdictPill(d.status)}<span class="algo-res-meta">自定义输入运行 · 用时 ${Number(d.time_ms) || 0} ms</span></div>`;
            if (d.status === 'CE') {
                html += block('编译信息', d.compile_message || '编译失败');
            } else {
                html += block('程序输出', (d.stdout && d.stdout.length) ? d.stdout : '（无输出）');
                if (d.stderr && d.stderr.trim()) html += block('错误输出', d.stderr);
            }
        } else {
            html = `<div class="algo-res-head">${verdictPill(d.status)}<span class="algo-res-meta">随机自测：通过 ${Number(d.passed) || 0} / ${Number(d.total) || 0} 组用例 · 用时 ${Number(d.time_ms) || 0} ms</span></div>`;
            if (d.status === 'CE') {
                html += block('编译信息', d.compile_message || '编译失败');
            }
            if (d.fail) {
                html += `<div class="algo-fail-note">第 ${Number(d.fail.index) || 1} 组用例未通过：</div>`;
                html += `<div class="algo-fail-grid">
                    ${block('输入', d.fail.input)}
                    ${block('期望输出', d.fail.expected)}
                    ${block('你的输出', (d.fail.actual && d.fail.actual.length) ? d.fail.actual : '（无输出）')}
                    ${d.fail.stderr && d.fail.stderr.trim() ? block('错误输出', d.fail.stderr) : ''}
                </div>`;
            } else if (d.status === 'AC') {
                html += `<div class="algo-ok-note">随机抽取的 ${Number(d.total) || 0} 组用例全部通过。点击右上角「提交」后会运行全部 ${S.problem ? Number(S.problem.testcase_count) : ''} 组用例并记录成绩。</div>`;
            }
        }
        $('algo-result').innerHTML = html;
        setConsoleOpen(true);
    }

    function applyExamSubmitResult(d) {
        if (!S.exam) return;
        S.exam.score = d.exam_score;
        S.exam.is_passed = d.exam_is_passed ? 1 : 0;
        if (d.status === 'AC' && d.scored_now) {
            const q = (S.exam.questions || []).find(x => Number(x.question_id) === Number(S.currentQid));
            if (q) q.user_score = d.question_score;
            if (S.examQ) S.examQ.user_score = d.question_score;
            const badge = $('algo-extra-badge');
            if (badge) badge.textContent = '本题已得分 +' + d.question_score;
        }
        if (typeof d.remain_seconds === 'number' && d.remain_seconds > S.remain + 5) {
            S.remain = d.remain_seconds;
            updateCountdown();
        }
        updateBanner();
    }

    async function submitCode() {
        if (S.running) return;
        if (S.view !== 'solve' || !S.problem) return;
        if (!ensureLogin()) return;
        if (S.examId && S.remain <= 0) { toast('考试时间已结束，请交卷'); return; }
        const code = S.editor.getValue();
        if (!code.trim()) { toast('请先编写代码'); return; }
        const params = { userId: uid(), questionId: S.currentQid, language: S.lang, code: code };
        if (S.examId) params.examId = S.examId;
        saveDraftNow();
        setBusy(true, '正在编译并运行全部测试用例，请稍候…');
        try {
            const res = await YT.api.post('/api/algorithm/submit', params);
            if (!res.success) { showError(res.message || '提交失败'); return; }
            const d = res.data;
            renderSubmitResult(d);
            if (S.examId) applyExamSubmitResult(d);
            if (d.mode === 1 && d.status === 'AC' && S.problem) S.problem.solved = 1;
            loadOverview(true);
        } catch (e) {
            showError('请求失败：' + e.message);
        } finally {
            setBusy(false);
        }
    }

    function renderSubmitResult(d) {
        let html = `<div class="algo-res-head">${verdictPill(d.status)}<span class="algo-res-meta">提交判题：通过 ${Number(d.passed) || 0} / ${Number(d.total) || 0} 组用例 · 用时 ${Number(d.time_ms) || 0} ms</span></div>`;
        if (d.status === 'CE') {
            html += block('编译信息', d.compile_message || '编译失败');
        } else if (d.status === 'AC') {
            if (Number(d.mode) === 2) {
                html += `<div class="algo-ok-note">${d.scored_now ? `本题首次通过，+${Number(d.question_score) || 0} 分！` : '本题此前已得分，本次不重复加分。'}当前考试总分 <b>${Number(d.exam_score) || 0} / 11</b>。</div>`;
                if (d.is_creator) html += `<div class="algo-creator-note"><i class="gamepad-icon"></i> 你已获得「游戏创作者」身份，现在可以前往游戏工坊发布游戏、在功能空间上架作品。</div>`;
            } else {
                html += `<div class="algo-ok-note">恭喜，全部 ${Number(d.total) || 0} 组测试用例通过！</div>`;
            }
        } else {
            const why = d.status === 'WA' ? '答案错误' : d.status === 'TLE' ? '运行超时' : '运行时错误';
            html += `<div class="algo-fail-note">第 ${Number(d.fail_index) || 1} 组测试用例未通过（${why}）。隐藏测试用例不会公开，可以用「运行」自查。</div>`;
        }
        $('algo-result').innerHTML = html;
        setConsoleOpen(true);
    }

    // ===================== 模拟考试 =====================
    async function renderExamTab() {
        const pane = $('algo-pane-exam');
        if (!YT.user()) {
            pane.innerHTML = `<div class="algo-login-box"><div>登录后即可参加模拟考试，达到 4 分就能成为游戏创作者。</div><a class="btn primary sm" href="login.html">去登录</a></div>`;
            return;
        }
        let html = '';
        if (S.lastExamResult) {
            const r = S.lastExamResult;
            const passed = Number(r.is_passed) === 1;
            html += `<div class="algo-exam-result${passed ? ' passed' : ''}">
                <div class="algo-er-title">${passed ? '🎉 恭喜通过模拟考试' : '📝 本次模拟考试成绩'}</div>
                <div class="algo-er-score"><b>${Number(r.score) || 0}</b><span>/ 11 分</span></div>
                <div class="algo-er-desc">${passed ? '你已获得「游戏创作者」身份，可前往游戏工坊发布在线游戏、在功能空间上架作品。' : '达到 4 分即可获得「游戏创作者」身份（答对两道简单题即可），再接再厉！'}</div>
                <div class="algo-er-actions">
                    ${passed ? '<a class="btn sm primary" href="studio.html"><i class="gamepad-icon"></i> 去游戏工坊</a>' : ''}
                    <button type="button" class="btn sm" id="algo-er-close">关闭</button>
                </div>
            </div>`;
        }
        if (S.exam) {
            const ex = S.exam;
            const qs = ex.questions || [];
            html += `<div class="algo-exam-live">
                <div class="algo-exam-live-head">
                    <div>
                        <div class="algo-exam-live-title">⏳ 模拟考试进行中</div>
                        <div class="algo-exam-live-sub">共 ${qs.length} 道题，满分 11 分；单题首次通过即计分，重复提交不重复加分；时间到会自动交卷。</div>
                    </div>
                    <div class="algo-exam-live-right">
                        <div class="algo-exam-timer-big">⏱ <b class="algo-countdown">${fmtRemain(S.remain)}</b></div>
                        <div class="algo-exam-score-big">当前 <b>${Number(ex.score) || 0}</b> / 11 分</div>
                        <button type="button" class="btn sm primary" id="algo-finish-exam">交卷</button>
                    </div>
                </div>
                <div class="algo-exam-qs">${qs.map((q, i) => {
                    const done = Number(q.user_score) > 0;
                    return `<button type="button" class="algo-exam-q" data-idx="${i}">
                        <span class="algo-exam-q-no">第 ${i + 1} 题</span>
                        <span class="algo-badge diff-${q.difficulty}">${DIFF_NAME[q.difficulty] || '未知'}</span>
                        <span class="algo-exam-q-title">${YT.esc(q.title)}</span>
                        <span class="algo-exam-q-meta">${Number(q.score)} 分</span>
                        <span class="algo-exam-q-state${done ? ' done' : ''}">${done ? '✓ 已得分 +' + Number(q.user_score) : '未得分'}</span>
                        <span class="algo-exam-q-go">去做题 →</span>
                    </button>`;
                }).join('')}</div>
            </div>`;
        } else {
            html += `<div class="algo-exam-rules">
                <h2>模拟考试规则</h2>
                <ul>
                    <li>每场考试随机抽取 4 道题：<b>2 道简单（每题 2 分）+ 1 道中等（3 分）+ 1 道困难（4 分）</b>，满分 11 分。</li>
                    <li>限时 <b>60 分钟</b>，从点击「开始考试」起倒计时；时间到自动交卷，交卷前可反复提交代码。</li>
                    <li>每道题<b>首次通过（AC）</b>即获得该题全部分数，重复通过不重复计分。</li>
                    <li>总分达到 <b>4 分</b>（答对两道简单题即可）即通过考试，获得「<b>游戏创作者</b>」身份，可在游戏工坊发布游戏、在功能空间上架作品。</li>
                    <li>支持语言：C / C++ / Java / C# / Python；判题使用随机生成的测试用例，考试中不展示隐藏用例内容。</li>
                    <li>已经是游戏创作者也可以再次考试，刷新自己的最佳成绩。</li>
                </ul>
                <div class="algo-exam-start">
                    <button type="button" class="btn primary" id="algo-start-exam">${S.overview && S.overview.is_creator ? '再考一场' : '开始模拟考试'}</button>
                </div>
            </div>`;
        }
        html += `<div class="algo-exam-history">
            <h3>考试记录</h3>
            <div id="algo-exam-history-body" class="algo-history-body"><div class="algo-loading">加载中…</div></div>
        </div>`;
        pane.innerHTML = html;
        updateCountdown();
        loadExamHistory();
    }

    async function loadExamHistory() {
        const box = $('algo-exam-history-body');
        if (!box || !YT.user()) return;
        try {
            const res = await YT.api.get('/api/algorithm/exam/history', { userId: uid() });
            const target = $('algo-exam-history-body');
            if (!target) return;
            if (!res.success) { target.innerHTML = `<div class="algo-empty">${YT.esc(res.message || '加载失败')}</div>`; return; }
            const rows = res.data || [];
            if (!rows.length) { target.innerHTML = '<div class="algo-empty">还没有考试记录</div>'; return; }
            target.innerHTML = rows.map(r => {
                const status = Number(r.status);
                const statusText = status === 1 ? '已交卷' : status === 2 ? '超时自动交卷' : '进行中';
                const passed = Number(r.is_passed) === 1;
                return `<div class="algo-hist-row">
                    <span>${YT.esc(fmtTime(r.start_time))}</span>
                    <span class="algo-hist-score">${Number(r.score) || 0} / 11 分</span>
                    <span class="algo-badge ${passed ? 'ok' : 'bad'}">${passed ? '通过' : '未通过'}</span>
                    <span>${statusText}</span>
                </div>`;
            }).join('');
        } catch (e) {
            const target = $('algo-exam-history-body');
            if (target) target.innerHTML = `<div class="algo-empty">请求失败：${YT.esc(e.message)}</div>`;
        }
    }

    async function startExam() {
        if (!ensureLogin()) return;
        const btn = $('algo-start-exam');
        if (btn) { btn.disabled = true; btn.textContent = '正在组卷…'; }
        try {
            const res = await YT.api.post('/api/algorithm/exam/start', { userId: uid() });
            if (!res.success) { toast(res.message || '开始考试失败'); return; }
            S.exam = res.data;
            S.lastExamResult = null;
            startTimer(res.data.remain_seconds);
            toast(res.message || '考试开始');
            renderExamTab();
            loadOverview(true);
        } catch (e) {
            toast('请求失败：' + e.message);
        } finally {
            const b = $('algo-start-exam');
            if (b) { b.disabled = false; }
        }
    }

    async function finishExam() {
        if (!S.exam) return;
        if (!confirm('确定交卷吗？交卷后本场考试将不能再提交代码。')) return;
        try {
            const res = await YT.api.post('/api/algorithm/exam/finish', { examId: S.exam.id, userId: uid() });
            if (!res.success) { toast(res.message || '交卷失败'); return; }
            S.lastExamResult = res.data;
            S.exam = null; S.examId = null; S.examQ = null;
            stopTimer();
            toast(res.message || '交卷成功');
            if (S.view === 'solve') showView('home');
            switchTab('exam');
            loadOverview(true);
        } catch (e) {
            toast('请求失败：' + e.message);
        }
    }

    // ===================== 提交记录（首页 tab） =====================
    async function renderSubsTab() {
        const pane = $('algo-pane-subs');
        if (!YT.user()) {
            pane.innerHTML = `<div class="algo-login-box"><div>登录后即可查看自己的代码提交记录。</div><a class="btn primary sm" href="login.html">去登录</a></div>`;
            return;
        }
        pane.innerHTML = '<div class="algo-loading">正在加载提交记录…</div>';
        try {
            const res = await YT.api.get('/api/algorithm/submissions', { userId: uid(), limit: 50 });
            if (!res.success) { pane.innerHTML = `<div class="algo-empty">${YT.esc(res.message || '加载失败')}</div>`; return; }
            const rows = res.data || [];
            if (!rows.length) { pane.innerHTML = '<div class="algo-empty">还没有提交记录，去做一道题试试吧～</div>'; return; }
            pane.innerHTML = `<div class="algo-subs">
                <div class="algo-sub-row head">
                    <span>提交时间</span><span>题目</span><span>模式</span><span>语言</span><span>结果</span><span>得分</span>
                </div>
                ${rows.map(s => `<div class="algo-sub-row">
                    <span>${YT.esc(fmtTime(s.submit_time))}</span>
                    <button type="button" class="algo-sub-title" data-qid="${s.question_id}" title="打开题目">#${pad2(Number(s.question_no))} ${YT.esc(s.title)}</button>
                    <span>${Number(s.mode) === 2 ? '考试' : '练习'}</span>
                    <span>${YT.esc(s.language)}</span>
                    <span>${resultBadge(s.status)}</span>
                    <span>${Number(s.mode) === 2 ? (Number(s.score) || 0) + ' 分' : '—'}</span>
                </div>`).join('')}
            </div>`;
        } catch (e) {
            pane.innerHTML = `<div class="algo-empty">请求失败：${YT.esc(e.message)}</div>`;
        }
    }

    // ===================== 事件绑定 =====================
    function bindEvents() {
        // 首页标签页
        $('algo-tabs').addEventListener('click', e => {
            const b = e.target.closest('.algo-tab');
            if (b) switchTab(b.dataset.tab);
        });

        // 难度筛选
        $('algo-diff-chips').addEventListener('click', e => {
            const b = e.target.closest('.algo-chip');
            if (!b) return;
            S.difficulty = Number(b.dataset.diff) || 0;
            $('algo-diff-chips').querySelectorAll('.algo-chip').forEach(c => c.classList.toggle('active', c === b));
            loadProblems();
        });

        // 搜索（防抖）
        $('algo-keyword').addEventListener('input', e => {
            clearTimeout(kwTimer);
            const v = e.target.value.trim();
            kwTimer = setTimeout(() => {
                S.keyword = v;
                loadProblems();
            }, 280);
        });

        // 题库列表点击
        $('algo-list').addEventListener('click', e => {
            const row = e.target.closest('.algo-row');
            if (row) openProblem(Number(row.dataset.id), null);
        });

        // 顶部工具栏
        $('algo-back').addEventListener('click', goBack);
        $('algo-banner-finish').addEventListener('click', finishExam);
        $('algo-prev').addEventListener('click', () => navigateProblem(-1));
        $('algo-next').addEventListener('click', () => navigateProblem(1));
        $('algo-random').addEventListener('click', openRandomProblem);
        $('algo-run').addEventListener('click', runTest);
        $('algo-submit').addEventListener('click', submitCode);
        $('algo-ai-open').addEventListener('click', () => {
            switchDescTab('ai');
            const t = $('algo-ai-text');
            if (t) t.focus();
        });

        // 题面 / 本题提交记录 标签
        $('algo-desc-tabs').addEventListener('click', e => {
            const b = e.target.closest('.lc-dtab');
            if (b) switchDescTab(b.dataset.dtab);
        });

        // AI 答疑面板
        $('algo-dtab-ai').addEventListener('click', e => {
            const quick = e.target.closest('[data-ai-q]');
            if (quick) { sendAiQuestion(quick.dataset.aiQ); return; }
            if (e.target.closest('#algo-ai-clear')) { resetAiChat(); renderAiChat(); return; }
            if (e.target.closest('#algo-ai-send')) {
                const t = $('algo-ai-text');
                const v = t ? t.value : '';
                sendAiQuestion(v);
                return;
            }
        });
        $('algo-dtab-ai').addEventListener('keydown', e => {
            if (e.target.id === 'algo-ai-text' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                sendAiQuestion(e.target.value);
            }
        });
        $('algo-font-dec').addEventListener('click', () => {
            S.descFont = Math.max(12, S.descFont - 1);
            applyDescFont();
        });
        $('algo-font-inc').addEventListener('click', () => {
            S.descFont = Math.min(20, S.descFont + 1);
            applyDescFont();
        });

        // 编辑器工具栏
        $('algo-lang').addEventListener('change', onLanguageChange);
        $('algo-reset-code').addEventListener('click', () => {
            if (!confirm(`确定用 ${S.lang} 的初始代码模板替换当前编辑器里的内容吗？`)) return;
            loadingCode = true;
            S.editor.setValue(TPL[S.lang] || '');
            loadingCode = false;
            saveDraftNow();
            toast('已恢复初始模板');
        });
        $('algo-focus').addEventListener('click', () => {
            setConsoleZoom(!$('algo-solve').classList.contains('lc-zoom'));
        });

        // 测试结果控制台
        $('algo-console-head').addEventListener('click', () => setConsoleOpen(!S.consoleOpen));
        $('algo-console-rail').addEventListener('click', () => setConsoleOpen(!S.consoleOpen));

        // 考试面板事件代理
        $('algo-pane-exam').addEventListener('click', e => {
            if (e.target.closest('#algo-start-exam')) { startExam(); return; }
            if (e.target.closest('#algo-finish-exam')) { finishExam(); return; }
            if (e.target.closest('#algo-er-close')) {
                S.lastExamResult = null;
                renderExamTab();
                return;
            }
            const q = e.target.closest('.algo-exam-q');
            if (q) {
                const idx = Number(q.dataset.idx);
                const item = S.exam && S.exam.questions ? S.exam.questions[idx] : null;
                if (item) openProblem(Number(item.question_id), item);
            }
        });

        // 提交记录里点题目名打开练习
        $('algo-pane-subs').addEventListener('click', e => {
            const b = e.target.closest('.algo-sub-title');
            if (b) openProblem(Number(b.dataset.qid), null);
        });

        window.addEventListener('resize', () => {
            if (S.editor && S.view === 'solve') S.editor.refresh();
        });
        window.addEventListener('beforeunload', () => {
            clearTimeout(draftTimer);
            if (!S.running) saveDraftNow();
        });
    }

    // ===================== 启动 =====================
    async function init() {
        const langSel = $('algo-lang');
        if (langSel) langSel.value = S.lang;
        initEditor();
        bindEvents();
        renderOverview();
        if (YT.user()) await loadOverview(true);
        await loadProblems();
    }

    document.addEventListener('DOMContentLoaded', init);
})();
