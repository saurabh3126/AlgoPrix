import { solveProblemUrl, mountAlgonixSidebar } from '/guest-programmes.js';
mountAlgonixSidebar();
const $ = selector => document.querySelector(selector);
let problems = [], bookmarks = new Set(), user = null, csrf = '', saving = false;
const el = (tag, text, className) => { const node = document.createElement(tag); if (text) node.textContent = text; if (className) node.className = className; return node; };
async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}) } });
  const data = await response.json(); if (!response.ok) { const error = new Error(data.error || 'Request failed.'); error.status = response.status; throw error; } return data;
}
function list() {
  const query = $('#query').value.trim().toLowerCase();
  const matches = problems.filter(problem => (!query || `${problem.title} ${problem.topic} ${problem.statement}`.toLowerCase().includes(query)) && (!$('#difficulty').value || problem.difficulty === $('#difficulty').value) && (!$('#topic').value || problem.topic === $('#topic').value) && (!$('#saved').checked || bookmarks.has(problem.id)));
  $('#count').textContent = `${matches.length} of ${problems.length} problems`;
  const nav = $('#problems'); nav.replaceChildren();
  if ($('#saved').checked && !user) { nav.append(el('p', 'Sign in to see your saved problems.', 'empty')); return; }
  if (!matches.length) nav.append(el('p', 'No matching problems. Try another filter.', 'empty'));
  matches.forEach(problem => {
    const row = el('div', '', 'problem-row');
    const link = el('a', '', 'problem-link'); link.href = '#' + problem.id; link.append(el('strong', problem.title), el('small', `${problem.difficulty} · ${problem.topic}${bookmarks.has(problem.id) ? ' · Saved' : ''}`));
    if (location.hash.slice(1) === problem.id) { link.classList.add('active'); link.setAttribute('aria-current', 'page'); }
    const solveLink = el('a', 'Solve', 'qc-row-solve'); solveLink.href = solveProblemUrl(problem.id, { from: location.pathname + '#' + problem.id }); solveLink.setAttribute('aria-label', `Solve ${problem.title} in inbuilt compiler`);
    row.append(link, solveLink); nav.append(row);
  });
}
function detail() {
  const box = $('#detail'); const id = location.hash.slice(1); const problem = problems.find(item => item.id === id);
  if (!problem) { box.replaceChildren(el('h2', id ? 'Problem not found' : 'Choose your next challenge'), el('p', id ? 'Select a problem from the library.' : 'Browse the library, open an example, and reason through a solution before checking the approach.')); return; }
  const solveHref = solveProblemUrl(problem.id, { from: location.pathname + '#' + problem.id });
  const solveLink = el('a', '</> Solve', 'qc-solve-btn'); solveLink.href = solveHref;
  const top = el('div', '', 'problem-top'); top.append(el('span', `${problem.difficulty} · ${problem.topic}`, 'tag'));
  const save = el('button', user ? bookmarks.has(id) ? 'Remove bookmark' : 'Bookmark problem' : 'Sign in to bookmark'); save.disabled = saving;
  save.addEventListener('click', async () => {
    if (!user) { location.href = '/learn?signin=1&next=practice'; return; }
    saving = true; save.disabled = true;
    try { const result = await api('/api/practice/bookmarks/' + id, { method: 'PUT', body: JSON.stringify({ saved: !bookmarks.has(id) }) }); bookmarks = new Set(result.ids); $('#status').textContent = bookmarks.has(id) ? 'Bookmark saved to your account.' : 'Bookmark removed.'; }
    catch (error) { $('#status').textContent = error.message; if (error.status === 401) { user = null; csrf = ''; bookmarks.clear(); identity(); } }
    finally { saving = false; list(); detail(); }
  });
  const topActions = el('div', '', 'problem-top-actions'); topActions.append(solveLink, save);
  top.append(topActions); box.replaceChildren(top, el('h2', problem.title), el('p', problem.statement), el('h3', 'Examples'));
  problem.examples.forEach((example, index) => { box.append(el('h4', `Example ${index + 1}`), el('pre', `Input: ${example.input}\nOutput: ${example.output}`), el('p', example.why)); });
  box.append(el('h3', 'Constraints')); const constraints = el('ul'); problem.constraints.forEach(text => constraints.append(el('li', text))); box.append(constraints);
  for (const [title, text] of [['Need a hint?', problem.hint], ['Explore the approach', `${problem.approach} ${problem.complexity}`]]) { const disclosure = el('details'); disclosure.append(el('summary', title), el('p', text)); box.append(disclosure); }
  const links = el('div', '', 'problem-links'); if (problem.lesson) { const lesson = el('a', 'Review the related lesson'); lesson.href = '/learn#' + problem.lesson; links.append(lesson); }
  const solveBottom = el('a', '</> Solve in inbuilt compiler →', 'qc-solve-btn'); solveBottom.href = solveHref; links.append(solveBottom); box.append(links);
}
function identity() { $('#identity').textContent = user ? user.name : 'Guest explorer'; $('#signin').textContent = user ? 'Your account' : 'Sign in'; $('#signin').href = user ? '/learn' : '/learn?signin=1&next=practice'; }
async function session() {
  user = null; csrf = ''; bookmarks.clear();
  try { const result = await api('/api/auth/me'); user = result.user; csrf = result.csrfToken; bookmarks = new Set((await api('/api/practice/bookmarks')).ids); }
  catch (error) { if (error.status !== 401) $('#status').textContent = error.message; }
  finally { identity(); document.body.classList.add('session-ready'); }
  list(); detail();
}
for (const id of ['query', 'difficulty', 'topic', 'saved']) $('#' + id).addEventListener(id === 'query' ? 'input' : 'change', list);
$('#clear').addEventListener('click', () => { $('#query').value = ''; $('#difficulty').value = ''; $('#topic').value = ''; $('#saved').checked = false; list(); });
window.addEventListener('hashchange', () => { list(); detail(); });
window.addEventListener('pageshow', event => { if (event.persisted) session(); });
async function init() {
  try { problems = (await api('/api/practice/problems')).problems; [...new Set(problems.map(problem => problem.topic))].sort().forEach(topic => { const option = el('option', topic); option.value = topic; $('#topic').append(option); }); $('#status').textContent = 'Read, reason, and bookmark. No compiler required.'; list(); detail(); await session(); }
  catch { $('#status').textContent = 'Could not load the library. Refresh the page to retry.'; }
}
init();
