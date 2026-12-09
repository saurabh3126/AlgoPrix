import { mountAlgonixSidebar, setProfileMenu } from '/guest-programmes.js';
mountAlgonixSidebar();

const $ = id => document.getElementById(id);
const SVG_NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}, ...children) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
  n.append(...children);
  return n;
}
function mountAurora() {
  const host = $('pg-aurora');
  if (!host) return;
  host.replaceChildren(svgEl('svg', { viewBox: '0 0 1200 180', preserveAspectRatio: 'none' },
    svgEl('defs', {},
      svgEl('linearGradient', { id: 'pg-aurora-g', x1: '0', y1: '0', x2: '1', y2: '0' },
        svgEl('stop', { offset: '0%', 'stop-color': '#2dd4bf', 'stop-opacity': '0' }),
        svgEl('stop', { offset: '55%', 'stop-color': '#3ef5cc', 'stop-opacity': '0.38' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#38bdf8', 'stop-opacity': '0.18' })
      )
    ),
    svgEl('path', { d: 'M380 140 C560 40, 740 165, 960 68 C1050 28, 1135 50, 1200 22', fill: 'none', stroke: 'url(#pg-aurora-g)', 'stroke-width': '3.5' }),
    svgEl('path', { d: 'M460 170 C650 75, 815 150, 1020 55 C1100 20, 1155 70, 1200 42', fill: 'none', stroke: 'url(#pg-aurora-g)', 'stroke-width': '2.2', opacity: '0.75' })
  ));
}
mountAurora();

const params = new URLSearchParams(location.search);
const problemId = params.get('problem')?.trim() || '';
const cohortId = params.get('cohort')?.trim() || '';
const rawFrom = params.get('from') || '';
const returnHref = rawFrom.startsWith('/') && !rawFrom.startsWith('//') ? rawFrom : (cohortId ? '/learn' : '/practice/dsa');
let activeProblem = null, problemSolved = false;
const signInBtn = $('account');
const samples = {
  cpp: { file: 'main.cpp', source: '#include <iostream>\nusing namespace std;\n\nint main() {\n  int a, b;\n  cin >> a >> b;\n  cout << a + b << "\\n";\n  return 0;\n}\n' },
  java: { file: 'Main.java', source: 'import java.util.Scanner;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner input = new Scanner(System.in);\n    int a = input.nextInt();\n    int b = input.nextInt();\n    System.out.println(a + b);\n  }\n}\n' },
  python: { file: 'main.py', source: 'a, b = map(int, input().split())\nprint(a + b)\n' },
  javascript: { file: 'main.js', source: "const fs = require('fs');\nconst [a, b] = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nconsole.log(a + b);\n" }
};
function starterFor(fam) {
  if (!activeProblem) return samples[fam];
  const title = activeProblem.title;
  if (fam === 'cpp') return { file: 'main.cpp', source: `// ${title}\n#include <iostream>\nusing namespace std;\n\nint main() {\n  ios::sync_with_stdio(false);\n  cin.tie(nullptr);\n  \n  return 0;\n}\n` };
  if (fam === 'java') return { file: 'Main.java', source: `// ${title}\nimport java.util.*;\n\npublic class Main {\n  public static void main(String[] args) {\n    Scanner sc = new Scanner(System.in);\n    \n  }\n}\n` };
  if (fam === 'python') return { file: 'main.py', source: `# ${title}\nimport sys\n\ndef solve():\n    data = sys.stdin.read().strip()\n    \n\nif __name__ == '__main__':\n    solve()\n` };
  return { file: 'main.js', source: `// ${title}\nconst fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim();\n\n` };
}
let family = 'cpp', token = '', connected = false, busy = false, output = {}, tab = 'stdout';
let currentUser = null, csrfToken = '', signup = false;
let historyCursor = null, historyLoading = false, selectedRun = null, attempt = null;
const draftKey = suffix => `algonix.${currentUser?.id || 'guest'}.${activeProblem ? `q.${activeProblem.id}.` : ''}${suffix}`;
function familyOf(name) { return name.startsWith('C++') ? 'cpp' : name.startsWith('JavaScript') ? 'javascript' : name.startsWith('Java') ? 'java' : 'python'; }
function store() { try { localStorage.setItem(draftKey(`code.${family}`), $('code').value); localStorage.setItem(draftKey('stdin'), $('stdin').value); $('save').textContent = 'Saved on this device'; } catch { $('save').textContent = 'Draft storage unavailable'; } }
function load() { const starter = starterFor(family); let draft; try { draft = localStorage.getItem(draftKey(`code.${family}`)) ?? (!currentUser && !activeProblem ? localStorage.getItem(`algonix.code.${family}`) : null); $('stdin').value = localStorage.getItem(draftKey('stdin')) ?? (!currentUser && !activeProblem ? localStorage.getItem('algonix.stdin') : null) ?? (activeProblem?.examples?.[0]?.input || '5 7'); } catch {} $('code').value = draft ?? starter.source; $('filename').textContent = starter.file; update(); }
function update() { $('lines').textContent = Array.from({ length: $('code').value.split('\n').length }, (_, i) => i + 1).join('\n'); const before = $('code').value.slice(0, $('code').selectionStart).split('\n'); $('position').textContent = `Ln ${before.length}, Col ${before.at(-1).length + 1}`; }
async function api(path, body, extraHeaders = {}) { const r = await fetch(path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}), ...extraHeaders }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000) }); const data = await r.json(); if (!r.ok) { const error = new Error(data.error || 'Request failed.'); error.status = r.status; throw error; } return data; }
function renderSolvedButton() {
  const btn = $('mark-solved-btn');
  if (!btn) return;
  btn.hidden = !activeProblem;
  btn.textContent = problemSolved ? '✓ Solved' : '○ Mark Solved';
  btn.classList.toggle('is-solved', problemSolved);
}
async function syncSolvedStatus() {
  if (!activeProblem || !currentUser) { problemSolved = false; renderSolvedButton(); return; }
  try {
    const res = await api('/api/practice/solved');
    problemSolved = Array.isArray(res.ids) && res.ids.includes(activeProblem.id);
  } catch { problemSolved = false; }
  renderSolvedButton();
}
function showAccount() {
  const slot = $('pg-account-slot');
  if ($('account-name')) $('account-name').textContent = currentUser?.name || '';
  if ($('logout')) $('logout').hidden = true;
  if (currentUser) {
    $('history-message').textContent = 'Loading saved runs…';
    if (slot) {
      const avatar = document.createElement('button');
      avatar.type = 'button';
      avatar.id = 'playground-account';
      avatar.className = 'gp-user-avatar';
      avatar.setAttribute('aria-label', 'Profile menu');
      avatar.textContent = (currentUser.name || currentUser.email || 'U').trim().charAt(0).toUpperCase();
      slot.replaceChildren(avatar);
      setProfileMenu(avatar, currentUser);
    }
  } else if (slot && signInBtn) {
    signInBtn.hidden = false;
    slot.replaceChildren(signInBtn);
  }
}
function renderOutput() { $('output').textContent = output[tab] || (Object.keys(output).length ? 'No output in this stream.' : 'Your program’s output will appear here.'); }
async function connect() {
  connected = false; $('run').disabled = true;
  const connEl = $('connection');
  connEl.classList.remove('is-ok', 'is-warn');
  $('history-list').replaceChildren(); historyCursor = null; $('history-more').hidden = true;
  $('history-message').textContent = 'Sign in to save and revisit runs.';
  try {
    const health = await api('/api/health');
    if ($('access')) $('access').hidden = !health.accessRequired;
    if (health.accountsConfigured) {
      try { const session = await api('/api/auth/me'); currentUser = session.user; csrfToken = session.csrfToken; }
      catch (e) { if (e.status !== 401) throw e; currentUser = null; csrfToken = ''; }
      showAccount(); document.body.classList.add('session-ready'); load();
      await syncSolvedStatus();
      if (!currentUser) throw new Error('Sign in to run code');
    } else { currentUser = null; csrfToken = ''; showAccount(); document.body.classList.add('session-ready'); await syncSolvedStatus(); }
    await refreshHistory();
    if (!health.compilerConfigured) throw new Error('Compiler setup needed (.env Judge0)');
    const { languages } = await api('/api/languages');
    if (!languages.length) throw new Error('No supported languages found.');
    $('language').replaceChildren(...languages.map(l => { const option = document.createElement('option'); option.value = l.id; option.textContent = l.name; option.dataset.family = familyOf(l.name); return option; }));
    const match = [...$('language').options].find(o => o.dataset.family === family); if (match) $('language').value = match.value;
    family = $('language').selectedOptions[0].dataset.family; load(); connected = true;
    connEl.textContent = 'Compiler Ready';
    connEl.title = 'Compiler connected. Your code runs in the configured isolated execution service.';
    connEl.classList.add('is-ok');
  } catch (e) {
    connEl.textContent = e.message;
    connEl.title = e.message;
    connEl.classList.add('is-warn');
  }
  finally { document.body.classList.add('session-ready'); }
  $('run').disabled = !connected || busy;
}
async function run() {
  if (!connected || busy) return;
  if (!$('code').value.trim()) { $('status').textContent = 'Write some code first.'; return; }
  busy = true; $('run').disabled = true; $('run').textContent = 'Running…'; $('status').textContent = 'Submitting…'; $('metrics').textContent = ''; output = {}; renderOutput();
  try {
    const input = { languageId: Number($('language').value), source: $('code').value, stdin: $('stdin').value };
    const signature = JSON.stringify([currentUser?.id, input]);
    if (!attempt || attempt.signature !== signature) attempt = { signature, key: crypto.randomUUID() };
    const { id } = await api('/api/runs', input, { 'Idempotency-Key': attempt.key });
    const deadline = Date.now() + 60000;
    while (Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 1200));
      const result = await api(`/api/runs/${id}`); $('status').textContent = result.status.description;
      if (result.status.id <= 2) continue;
      attempt = null;
      output = result; tab = result.compileOutput ? 'compileOutput' : result.stderr ? 'stderr' : 'stdout';
      document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
      $('metrics').textContent = `Time: ${result.time ?? '—'} s   ·   Memory: ${result.memory == null ? '—' : (result.memory / 1024).toFixed(1)} MiB   ·   Exit: ${result.exitCode ?? '—'}`;
      if (result.status.id === 3 && activeProblem && currentUser && csrfToken) {
        fetch('/api/practice/solved/' + encodeURIComponent(activeProblem.id), {
          method: 'PUT',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
          body: JSON.stringify({ solved: true })
        }).then(r => { if (r.ok) { problemSolved = true; renderSolvedButton(); } }).catch(() => {});
      }
      renderOutput(); return;
    }
    throw new Error('Result wait timed out. The service may still be processing this run; avoid repeated submissions.');
  } catch (e) { $('status').textContent = 'Run unavailable'; $('output').textContent = e.message; }
  finally { busy = false; $('run').disabled = !connected; $('run').textContent = '▶ Run Code'; await refreshHistory(); }
}
function languageLabel(id) { return [...$('language').options].find(option => Number(option.value) === id)?.textContent || `Language ${id}`; }
async function refreshHistory(older = false) {
  if (!currentUser) { $('history-list').replaceChildren(); $('history-message').textContent = 'Sign in to save and revisit runs.'; $('history-more').hidden = true; return; }
  if (historyLoading) return;
  const owner = currentUser.id; historyLoading = true; $('history-refresh').disabled = true; $('history-more').disabled = true;
  $('history-message').textContent = 'Loading your runs…';
  try {
    const data = await api(`/api/runs?limit=10${older && historyCursor ? `&cursor=${encodeURIComponent(historyCursor)}` : ''}`);
    if (currentUser?.id !== owner) return;
    if (!older) $('history-list').replaceChildren();
    for (const item of data.items) {
      const row = document.createElement('div'); row.className = 'history-row';
      const copy = document.createElement('div'), title = document.createElement('strong'), meta = document.createElement('small'), button = document.createElement('button');
      title.textContent = `${languageLabel(item.languageId)} · ${item.status.description}`;
      meta.textContent = new Date(item.createdAt).toLocaleString();
      button.textContent = 'View run'; button.className = 'quiet'; button.addEventListener('click', () => openRun(item.id));
      copy.append(title, meta); row.append(copy, button); $('history-list').append(row);
    }
    historyCursor = data.nextCursor; $('history-more').hidden = !historyCursor;
    $('history-message').textContent = $('history-list').children.length ? 'Select a run to inspect or refresh its result. History statuses update when you open a run.' : 'No saved runs yet. Your first signed-in run will appear here.';
  } catch (e) { if (currentUser?.id === owner) $('history-message').textContent = e.message; }
  finally { historyLoading = false; $('history-refresh').disabled = false; $('history-more').disabled = false; }
}
async function openRun(id) {
  const owner = currentUser?.id; if (!owner) return;
  selectedRun = id; $('run-detail-status').textContent = 'Loading saved run…';
  for (const field of ['output', 'errors', 'source', 'input']) $(`run-detail-${field}`).textContent = '';
  if (!$('run-dialog').open) $('run-dialog').showModal();
  $('run-detail-refresh').disabled = true;
  try {
    const data = await api(`/api/runs/${id}`);
    if (currentUser?.id !== owner || selectedRun !== id) return;
    $('run-detail-status').textContent = `${data.status.description} · ${new Date(data.createdAt).toLocaleString()} · ${data.time ?? '—'} s`;
    $('run-detail-output').textContent = data.stdout || 'No output yet.';
    $('run-detail-errors').textContent = [data.compileOutput, data.stderr].filter(Boolean).join('\n') || 'No messages.';
    $('run-detail-source').textContent = data.source; $('run-detail-input').textContent = data.stdin || '(empty)';
  } catch (e) { if (currentUser?.id === owner && selectedRun === id) $('run-detail-status').textContent = e.message; }
  finally { $('run-detail-refresh').disabled = false; }
}
$('history-refresh').addEventListener('click', () => refreshHistory());
$('history-more').addEventListener('click', () => refreshHistory(true));
$('run-detail-close').addEventListener('click', () => $('run-dialog').close());
$('run-detail-refresh').addEventListener('click', () => { if (selectedRun) openRun(selectedRun); });
$('code').addEventListener('input', () => { store(); update(); });
$('code').addEventListener('click', update); $('code').addEventListener('keyup', update);
$('code').addEventListener('scroll', () => { $('lines').scrollTop = $('code').scrollTop; });
$('code').addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const el = e.target; el.setRangeText('  ', el.selectionStart, el.selectionEnd, 'end'); store(); update(); } });
$('stdin').addEventListener('input', store);
$('language').addEventListener('change', () => { store(); family = $('language').selectedOptions[0].dataset.family || $('language').value; load(); });
$('reset').addEventListener('click', () => { if (confirm('Replace this language’s draft with the starter?')) { $('code').value = starterFor(family).source; store(); update(); } });
$('download').addEventListener('click', () => { const starter = starterFor(family); const url = URL.createObjectURL(new Blob([$('code').value], { type: 'text/plain' })); const a = document.createElement('a'); a.href = url; a.download = activeProblem ? `${activeProblem.id}-${starter.file}` : starter.file; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); });
$('run').addEventListener('click', run);
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } });
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; document.querySelectorAll('[data-tab]').forEach(t => t.setAttribute('aria-selected', String(t === b))); renderOutput(); }));
$('access').addEventListener('click', () => $('access-dialog').showModal());
$('access-dialog').addEventListener('close', () => { if ($('access-dialog').returnValue === 'connect') { token = $('token').value; $('token').value = ''; connect(); } });
$('account').addEventListener('click', () => { $('account-error').textContent = ''; $('account-dialog').showModal(); });
$('account-cancel').addEventListener('click', () => $('account-dialog').close());
$('account-mode').addEventListener('click', () => {
  signup = !signup; $('name-field').hidden = !signup; $('name').required = signup;
  $('account-title').textContent = signup ? 'Your next chapter' : 'Welcome back';
  $('account-description').textContent = signup ? 'Use a password with at least 12 characters.' : 'Sign in to keep your compiler results private.';
  $('account-submit').textContent = signup ? 'Create account' : 'Sign in';
  $('account-mode').textContent = signup ? 'I already have an account' : 'Create an account';
  $('password').autocomplete = signup ? 'new-password' : 'current-password'; $('password').minLength = signup ? 12 : 1;
});
$('account-form').addEventListener('submit', async e => {
  e.preventDefault(); $('account-submit').disabled = true; $('account-error').textContent = '';
  try {
    const result = await api(signup ? '/api/auth/signup' : '/api/auth/login', { name: $('name').value, email: $('email').value, password: $('password').value });
    store(); currentUser = result.user; csrfToken = result.csrfToken; attempt = null; $('password').value = '';
    try { localStorage.setItem('algoprix-home-cache', JSON.stringify({ user: { id: currentUser.id, name: currentUser.name, email: currentUser.email, role: currentUser.role } })); } catch {}
    output = {}; renderOutput(); $('metrics').textContent = ''; $('status').textContent = 'Ready when you are';
    $('account-dialog').close(); showAccount(); load(); await connect();
  } catch (e) { $('account-error').textContent = e.message; }
  finally { $('account-submit').disabled = false; }
});
$('logout').addEventListener('click', async () => {
  if (busy) { $('status').textContent = 'Wait for the current run before signing out.'; return; }
  try { await api('/api/auth/logout', {}); store(); currentUser = null; csrfToken = ''; attempt = null; selectedRun = null; try { localStorage.removeItem('algoprix-home-cache'); } catch {} $('run-dialog').close(); output = {}; renderOutput(); $('metrics').textContent = ''; $('status').textContent = 'Signed out'; showAccount(); load(); await refreshHistory(); await connect(); }
  catch (e) { $('connection').textContent = e.message; }
});
function elNode(tag, text, cls) { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }
async function loadProblemBrief() {
  if (!problemId) return;
  $('back-link').hidden = false;
  $('back-link').href = returnHref;
  $('back-link').textContent = returnHref.startsWith('/learn') ? '← Back to Learn' : '← Back to Practice';
  try {
    let found = null;
    if (cohortId) {
      const res = await fetch('/api/practice/cohorts/' + encodeURIComponent(cohortId));
      if (res.ok) found = (await res.json()).problems.find(p => p.id === problemId) || null;
    }
    if (!found) {
      const res = await fetch('/api/practice/problems');
      if (res.ok) found = (await res.json()).problems.find(p => p.id === problemId) || null;
    }
    if (!found) {
      $('page-heading').textContent = 'Problem not found';
      $('page-subtitle').textContent = 'Use the standalone playground below or return to the question list.';
      return;
    }
    activeProblem = found;
    document.title = `${found.title} · Solve · AlgoPrix`;
    $('problem-eyebrow').textContent = found.topic || 'DSA';
    $('page-heading').textContent = found.title;
    $('page-subtitle').textContent = 'Write your solution, test with example inputs, and review complexity.';
    const diffCls = (found.difficulty || 'easy').toLowerCase();
    $('problem-badge').replaceChildren(
      elNode('span', found.difficulty, `pg-pill is-${diffCls}`),
      elNode('span', found.stage || 'Practice', 'pg-pill is-stage')
    );
    renderSolvedButton();
    $('starter-guide').hidden = true;
    $('solve-shell').classList.add('is-problem');

    const pane = $('problem-pane');
    pane.hidden = false;
    pane.replaceChildren(elNode('p', found.statement));
    if (found.constraints?.length) {
      pane.append(elNode('h3', 'Constraints'));
      const list = elNode('ul');
      found.constraints.forEach(text => list.append(elNode('li', text)));
      pane.append(list);
    }
    if (found.examples?.length) {
      pane.append(elNode('h3', 'Examples'));
      found.examples.forEach((example, idx) => {
        const box = elNode('div', null, 'problem-ex');
        const head = elNode('div', null, 'problem-ex-head');
        head.append(elNode('strong', `Example ${idx + 1}`));
        const useBtn = elNode('button', 'Load into Stdin', 'use-ex-btn');
        useBtn.type = 'button';
        useBtn.addEventListener('click', () => { $('stdin').value = example.input; store(); });
        head.append(useBtn);
        box.append(head, elNode('pre', `Input: ${example.input}\nOutput: ${example.output}`));
        if (example.why) box.append(elNode('p', example.why));
        pane.append(box);
      });
    }
    for (const [title, text] of [['Need a hint?', found.hint], ['Solution direction & complexity', `${found.approach} ${found.complexity}`]]) {
      if (!text) continue;
      const d = elNode('details');
      d.append(elNode('summary', title), elNode('p', text));
      pane.append(d);
    }
  } catch { /* Keep playground usable even if problem fetch fails. */ }
}
$('mark-solved-btn')?.addEventListener('click', async () => {
  if (!activeProblem) return;
  if (!currentUser) { $('account-error').textContent = ''; $('account-dialog').showModal(); return; }
  const btn = $('mark-solved-btn');
  btn.disabled = true;
  try {
    const res = await fetch('/api/practice/solved/' + encodeURIComponent(activeProblem.id), {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ solved: !problemSolved })
    });
    if (res.ok) {
      const data = await res.json();
      problemSolved = Array.isArray(data.ids) && data.ids.includes(activeProblem.id);
      renderSolvedButton();
    }
  } finally { btn.disabled = false; }
});
await loadProblemBrief();
load(); connect();
