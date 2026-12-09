import { solveProblemUrl, mountAlgonixSidebar, algonixIcon, setProfileMenu } from '/guest-programmes.js';

document.body.classList.add('practice-initializing');
mountAlgonixSidebar();

const $ = selector => document.querySelector(selector);
const SVG_NS = 'http://www.w3.org/2000/svg';
const PAGE_SIZE = 20;
const COHORT_OPTIONS = [
  ['basic-dsa', 'Basic'],
  ['intermediate', 'Intermediate'],
  ['advanced', 'Advanced'],
  ['expert', 'Expert']
];
const SECTION_TABS = [
  { id: 'dsa', label: 'DSA', icon: 'code', subtitle: 'Explore and solve problems to strengthen your DSA skills.' },
  { id: 'web', label: 'Web Development', icon: 'globe', subtitle: 'Build end-to-end applications and engineering milestones from the AlgoPrix catalogue.' },
  { id: 'system-design', label: 'System Design', icon: 'cube', subtitle: 'Practise high-level architecture, low-level design, and concurrency tradeoffs.' }
];
const stages = ['Beginner', 'Intermediate', 'Advanced'];
const difficulties = ['Easy', 'Medium', 'Hard'];
const queryKeys = ['query', 'topic', 'difficulty', 'stage', 'sort'];
let svgSeq = 0;

const state = {
  section: location.pathname.startsWith('/cohorts/basic-dsa') ? 'cohorts' : 'dsa',
  cohortId: 'basic-dsa',
  cache: {},
  items: [],
  topics: [],
  bookmarks: new Set(),
  solved: new Set(),
  user: null,
  csrf: '',
  saving: false,
  page: 1,
  matched: []
};

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (className) node.className = className;
  return node;
}

function svgEl(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (child !== undefined && child !== null) node.append(child);
  }
  return node;
}

function tabIcon(name) {
  const paths = {
    code: [svgEl('path', { d: 'm8 8-4 4 4 4m8-8 4 4-4 4m-3-11-2 14', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })],
    globe: [
      svgEl('circle', { cx: '12', cy: '12', r: '9', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8' }),
      svgEl('path', { d: 'M3.5 12h17M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6' })
    ],
    cube: [
      svgEl('path', { d: 'm12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'm12 12 8-4.5M12 12v9M12 12 4 7.5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linejoin': 'round' })
    ],
    users: [
      svgEl('path', { d: 'M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11Zm0 2c-3 0-5.5 1.8-5.5 4.2V19h11v-1.8C14.5 14.8 12 13 9 13Z', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8' }),
      svgEl('path', { d: 'M16.5 11.2a2.6 2.6 0 1 0 0-5.2M17 13.4c2.4.3 4.2 1.8 4.2 3.8V19H17', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round' })
    ],
    search: [
      svgEl('circle', { cx: '11', cy: '11', r: '7', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }),
      svgEl('path', { d: 'm20 20-3.5-3.5', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' })
    ],
    list: [
      svgEl('path', { d: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.1', 'stroke-linecap': 'round' })
    ],
    bar: [
      svgEl('path', { d: 'M5 19V11m5 8V6m5 13v-5m5 5V9', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.1', 'stroke-linecap': 'round' })
    ],
    external: [
      svgEl('path', { d: 'M14 5h5v5m0-5-8.5 8.5M18 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    ]
  };
  return svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, ...(paths[name] || paths.code));
}

function buildAuroraSvg() {
  const id = `aurora-${++svgSeq}`;
  return svgEl('svg', { viewBox: '0 0 1200 180', preserveAspectRatio: 'none' },
    svgEl('defs', {},
      svgEl('linearGradient', { id, x1: '0', y1: '0', x2: '1', y2: '0' },
        svgEl('stop', { offset: '0%', 'stop-color': '#2dd4bf', 'stop-opacity': '0' }),
        svgEl('stop', { offset: '55%', 'stop-color': '#3ef5cc', 'stop-opacity': '0.38' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#38bdf8', 'stop-opacity': '0.18' })
      )
    ),
    svgEl('path', { d: 'M380 140 C560 40, 740 165, 960 68 C1050 28, 1135 50, 1200 22', fill: 'none', stroke: `url(#${id})`, 'stroke-width': '3.5' }),
    svgEl('path', { d: 'M460 170 C650 75, 815 150, 1020 55 C1100 20, 1155 70, 1200 42', fill: 'none', stroke: `url(#${id})`, 'stroke-width': '2.2', opacity: '0.75' })
  );
}

function buildProgressBar(pct, tone = 'mint') {
  const safe = Math.max(0, Math.min(100, Number(pct) || 0));
  const id = `pbar-${++svgSeq}`;
  const fillW = safe ? Math.max(5, Math.round((safe / 100) * 160)) : 0;
  const stops = tone === 'blue'
    ? [['0%', '#38bdf8'], ['100%', '#42f4cf']]
    : [['0%', '#24d5b2'], ['100%', '#56ffe0']];
  return svgEl('svg', { viewBox: '0 0 160 7', class: 'progress-bar-svg', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    svgEl('defs', {},
      svgEl('linearGradient', { id, x1: '0', y1: '0', x2: '1', y2: '0' },
        ...stops.map(([offset, color]) => svgEl('stop', { offset, 'stop-color': color }))
      )
    ),
    svgEl('rect', { x: '0', y: '0', width: '160', height: '7', rx: '3.5', fill: '#172540' }),
    svgEl('rect', { x: '0', y: '0', width: fillW, height: '7', rx: '3.5', fill: `url(#${id})` })
  );
}

function buildStatusCircle(solved) {
  if (solved) {
    return svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
      svgEl('circle', { cx: '12', cy: '12', r: '9.5', fill: '#16c984' }),
      svgEl('path', { d: 'm8.3 12.2 2.4 2.4 5-5.2', fill: 'none', stroke: '#042218', 'stroke-width': '2.3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    );
  }
  return svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
    svgEl('circle', { cx: '12', cy: '12', r: '9', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7' })
  );
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(state.csrf ? { 'X-CSRF-Token': state.csrf } : {}),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Request failed.');
    error.status = response.status;
    throw error;
  }
  return data;
}

function signInUrl() {
  const next = state.section === 'cohorts' && state.cohortId === 'basic-dsa' ? 'cohorts%2Fbasic-dsa' : 'practice%2Fdsa';
  return `/learn?signin=1&next=${next}${location.hash ? '&problem=' + encodeURIComponent(location.hash.slice(1)) : ''}`;
}

function openDialog(title, eyebrow, buildBody) {
  $('#dialog-eyebrow').textContent = eyebrow || 'ALGOPRIX PRACTICE';
  $('#dialog-title').textContent = title;
  const body = $('#dialog-body');
  body.replaceChildren();
  buildBody(body);
  const dlg = $('#practice-dialog');
  if (!dlg.open) dlg.showModal();
}

function openBriefDialog(item) {
  openDialog(item.title, `${state.section === 'system-design' ? 'SYSTEM DESIGN BENCHMARK' : 'WEB DEVELOPMENT BUILD'} · ${item.topic.toUpperCase()}`, body => {
    const meta = el('div', '', 'dialog-actions');
    meta.append(
      el('span', item.difficulty, `difficulty ${item.difficulty.toLowerCase()}`),
      el('span', item.topic, 'topic-pill'),
      el('span', item.stage, 'topic-pill')
    );
    body.append(meta);

    if (item.prompt) {
      const box = el('div', '', 'dialog-box');
      box.append(el('h3', 'Prompt / Specification'), el('p', item.prompt));
      body.append(box);
    }
    if (item.milestones?.length) {
      const box = el('div', '', 'dialog-box');
      box.append(el('h3', 'Milestones'));
      const list = el('ul');
      item.milestones.forEach(m => list.append(el('li', m)));
      box.append(list);
      body.append(box);
    }
    if (item.review) {
      const box = el('div', '', 'dialog-box');
      box.append(el('h3', 'Self-Review Criteria'), el('p', item.review));
      body.append(box);
    }

    const actions = el('div', '', 'dialog-actions');
    const toggleBtn = el('button', state.solved.has(item.id) ? '✓ Completed' : 'Mark Completed', 'primary');
    toggleBtn.type = 'button';
    toggleBtn.addEventListener('click', async () => {
      await toggleSolved(item.id);
      toggleBtn.textContent = state.solved.has(item.id) ? '✓ Completed' : 'Mark Completed';
    });
    actions.append(toggleBtn);
    if (item.href) {
      const ext = el('a', item.href.includes('projects') ? 'Open in Projects ↗' : 'Open in Interview Room ↗', 'clear-btn');
      ext.href = item.href;
      ext.target = '_blank';
      ext.rel = 'noopener noreferrer';
      actions.append(ext);
    }
    body.append(actions);
  });
}

function initStaticArtAndIcons() {
  $('#hero-aurora')?.replaceChildren(buildAuroraSvg());
  $('#solved-icon')?.replaceChildren(tabIcon('code'));
  $('#topic-icon')?.replaceChildren(algonixIcon('layers'));
  $('#library-icon')?.replaceChildren(tabIcon('list'));
  $('#search-icon')?.replaceChildren(tabIcon('search'));
  $('#rail-icon')?.replaceChildren(tabIcon('bar'));
  const bolt = $('#daily-bolt');
  if (bolt) bolt.textContent = '⚡';

  $('#topic-view-all')?.addEventListener('click', openAllTopicsDialog);
  $('#dialog-close')?.addEventListener('click', () => $('#practice-dialog').close());
  $('#practice-dialog')?.addEventListener('click', event => {
    const dlg = $('#practice-dialog');
    if (event.target === dlg) {
      const rect = dlg.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dlg.close();
    }
  });
}

function renderTabs() {
  const nav = $('#practice-tabs');
  nav.replaceChildren();
  for (const tab of SECTION_TABS) {
    const btn = el('button', '', `practice-tab${state.section === tab.id ? ' is-active' : ''}`);
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(state.section === tab.id));
    btn.append(tabIcon(tab.icon), el('span', tab.label));
    btn.addEventListener('click', () => switchSection(tab.id));
    nav.append(btn);
  }

  const cohortBar = $('#cohort-bar');
  if (state.section === 'cohorts') {
    cohortBar.hidden = false;
    cohortBar.replaceChildren();
    for (const [id, title] of COHORT_OPTIONS) {
      const chip = el('button', title, `cohort-chip${state.cohortId === id ? ' is-active' : ''}`);
      chip.type = 'button';
      chip.addEventListener('click', async () => {
        if (state.cohortId === id) return;
        state.cohortId = id;
        state.page = 1;
        await loadSection('cohorts');
      });
      cohortBar.append(chip);
    }
  } else {
    cohortBar.hidden = true;
  }
}

async function fetchSectionData(sectionId) {
  const cacheKey = sectionId === 'cohorts' ? `cohorts:${state.cohortId}` : sectionId;
  if (state.cache[cacheKey]) return state.cache[cacheKey];

  let items = [];
  let topics = [];
  if (sectionId === 'dsa') {
    const data = await api('/api/practice/problems?section=dsa');
    items = (data.problems || []).map(p => ({
      id: p.id,
      title: p.title,
      difficulty: p.difficulty || 'Medium',
      topic: p.topic,
      stage: p.stage || 'Intermediate',
      statement: p.statement || '',
      canBookmark: true,
      href: solveProblemUrl(p.id, { from: '/practice/dsa' })
    }));
    topics = data.topics || [];
  } else if (sectionId === 'cohorts') {
    const data = await api(`/api/practice/cohorts/${encodeURIComponent(state.cohortId)}`);
    items = (data.problems || []).map(p => ({
      id: p.id,
      title: p.title,
      difficulty: p.difficulty || 'Easy',
      topic: p.topic,
      stage: p.originalTopic || p.stage || 'Cohort',
      statement: p.statement || '',
      cohortOrder: p.cohortOrder,
      canBookmark: true,
      href: solveProblemUrl(p.id, { cohortId: state.cohortId, from: location.pathname })
    }));
    topics = data.topics || [];
  } else if (sectionId === 'system-design') {
    const [adv, exp] = await Promise.all([
      api('/api/practice/cohorts/advanced'),
      api('/api/practice/cohorts/expert')
    ]);
    const collect = (cohortData, difficulty, stageLabel) => {
      const areas = cohortData?.cohort?.designAreas || [];
      return areas.flatMap(area => (area.activities || []).map(act => ({
        id: act.id,
        title: act.title,
        difficulty,
        topic: area.title,
        stage: stageLabel,
        prompt: act.prompt,
        review: act.review,
        canBookmark: false,
        href: '/interviews'
      })));
    };
    items = [
      ...collect(adv, 'Medium', 'Advanced'),
      ...collect(exp, 'Hard', 'Expert')
    ];
    topics = [...new Set(items.map(i => i.topic))].map(name => ({ name, stage: 'Architecture' }));
  } else if (sectionId === 'web') {
    const cat = await api('/api/platform/catalog');
    const diffForLevel = lvl => lvl === 'Starter' ? 'Easy' : lvl === 'Advanced' ? 'Hard' : 'Medium';
    const projItems = (cat.projects || []).map(p => ({
      id: p.id,
      title: p.title,
      difficulty: diffForLevel(p.level),
      topic: 'Full-Stack Project',
      stage: p.level || 'Intermediate',
      prompt: p.description,
      milestones: p.milestones || [],
      review: p.acceptance,
      canBookmark: false,
      href: '/projects'
    }));
    const careerItems = (cat.careers || []).map(c => ({
      id: `career-${c.id}`,
      title: `${c.title} Track`,
      difficulty: c.id === 'frontend' ? 'Easy' : 'Medium',
      topic: 'Web Career',
      stage: 'Roadmap',
      prompt: c.description,
      milestones: c.checklist || [],
      review: `Core skills: ${(c.skills || []).join(' · ')}`,
      canBookmark: false,
      href: '/career',
      readOnlyStatus: true
    }));
    items = [...projItems, ...careerItems];
    topics = [...new Set(items.map(i => i.topic))].map(name => ({ name, stage: 'Web Dev' }));
  }

  const known = new Set(topics.map(t => t.name));
  for (const item of items) {
    if (item.topic && !known.has(item.topic)) {
      known.add(item.topic);
      topics.push({ name: item.topic, stage: item.stage });
    }
  }
  const bundle = { items, topics };
  state.cache[cacheKey] = bundle;
  return bundle;
}

function populateTopicAndStageSelects() {
  const topicSel = $('#topic');
  const prevTopic = topicSel.value;
  topicSel.replaceChildren(el('option', 'Topic', ''));
  topicSel.firstChild.value = '';
  for (const t of state.topics) {
    const opt = el('option', t.name);
    opt.value = t.name;
    topicSel.append(opt);
  }
  if (state.topics.some(t => t.name === prevTopic)) topicSel.value = prevTopic;

  const stageSel = $('#stage');
  const prevStage = stageSel.value;
  const uniqueStages = [...new Set(state.items.map(i => i.stage).filter(Boolean))];
  stageSel.replaceChildren(el('option', 'Stage', ''));
  stageSel.firstChild.value = '';
  uniqueStages.forEach(st => {
    const opt = el('option', st);
    opt.value = st;
    stageSel.append(opt);
  });
  if (uniqueStages.includes(prevStage)) stageSel.value = prevStage;
}

function updateSummaryAndRail() {
  const total = state.items.length;
  const trackableItems = state.items.filter(i => !i.readOnlyStatus);
  const solvedCount = trackableItems.filter(i => state.solved.has(i.id)).length;
  const solvedTotal = trackableItems.length || total;
  const solvedPct = solvedTotal ? Math.round((solvedCount / solvedTotal) * 100) : 0;

  const topicTotals = new Map();
  const topicSolved = new Map();
  for (const item of trackableItems) {
    topicTotals.set(item.topic, (topicTotals.get(item.topic) || 0) + 1);
    if (state.solved.has(item.id)) {
      topicSolved.set(item.topic, (topicSolved.get(item.topic) || 0) + 1);
    }
  }
  const totalTopics = topicTotals.size;
  const activeTopics = [...topicSolved.values()].filter(v => v > 0).length;
  const topicPct = totalTopics ? Math.round((activeTopics / totalTopics) * 100) : 0;

  $('#solved-stat').textContent = `${solvedCount} / ${solvedTotal}`;
  $('#solved-percent').textContent = `${solvedPct}%`;
  $('#solved-bar-wrap').replaceChildren(buildProgressBar(solvedPct, 'mint'));

  $('#topic-stat').textContent = `${activeTopics} / ${totalTopics} topics`;
  $('#topic-percent').textContent = `${topicPct}%`;
  $('#topic-bar-wrap').replaceChildren(buildProgressBar(topicPct, 'blue'));

  const railTopics = [...topicTotals.entries()]
    .map(([name, count]) => {
      const done = topicSolved.get(name) || 0;
      const pct = count ? Math.round((done / count) * 100) : 0;
      return { name, count, done, pct };
    })
    .sort((a, b) => (b.pct - a.pct) || (b.count - a.count) || a.name.localeCompare(b.name))
    .slice(0, 5);

  const railList = $('#topic-progress-list');
  railList.replaceChildren();
  for (const t of railTopics) {
    const row = el('button', '', 'topic-progress-row');
    row.type = 'button';
    row.title = `${t.name}: ${t.done}/${t.count} solved (${t.pct}%)`;
    row.append(
      el('span', t.name),
      buildProgressBar(t.pct, 'mint'),
      el('b', `${t.pct}%`)
    );
    row.addEventListener('click', () => {
      $('#topic').value = t.name;
      state.page = 1;
      renderTable();
    });
    railList.append(row);
  }

  const dailyCard = $('#daily-card');
  const dailyCta = $('#daily-cta');
  if (!state.items.length) {
    dailyCard.replaceChildren(el('span', 'No challenge available'));
    dailyCta.hidden = true;
    return;
  }
  dailyCta.hidden = false;
  const dayIndex = Math.floor(Date.now() / 86400000) % state.items.length;
  const pick = state.items[dayIndex];

  const ico = el('span', '</>', 'daily-card-ico');
  const copy = el('div', '', 'daily-card-copy');
  copy.append(el('strong', pick.title), el('span', pick.difficulty, `difficulty ${pick.difficulty.toLowerCase()}`));
  dailyCard.replaceChildren(ico, copy, el('span', '→', 'daily-card-arrow'));

  if (state.section === 'dsa' || state.section === 'cohorts') {
    dailyCard.href = pick.href;
    dailyCard.onclick = null;
    dailyCta.href = pick.href;
    dailyCta.onclick = null;
  } else {
    dailyCard.href = '#' + pick.id;
    dailyCard.onclick = event => { event.preventDefault(); openBriefDialog(pick); };
    dailyCta.href = '#' + pick.id;
    dailyCta.onclick = event => { event.preventDefault(); openBriefDialog(pick); };
  }
}

function openAllTopicsDialog() {
  const topicTotals = new Map();
  const topicSolved = new Map();
  for (const item of state.items) {
    if (item.readOnlyStatus) continue;
    topicTotals.set(item.topic, (topicTotals.get(item.topic) || 0) + 1);
    if (state.solved.has(item.id)) topicSolved.set(item.topic, (topicSolved.get(item.topic) || 0) + 1);
  }
  const entries = [...topicTotals.entries()].map(([name, total]) => {
    const done = topicSolved.get(name) || 0;
    return { name, total, done, pct: total ? Math.round((done / total) * 100) : 0 };
  });

  openDialog('All Topics Progress', `${entries.length} TOPICS IN ${state.section.toUpperCase()}`, body => {
    const list = el('div', '', 'dialog-list');
    for (const entry of entries) {
      const row = el('button', '', 'dialog-row is-click');
      row.type = 'button';
      const left = el('div');
      left.append(el('strong', entry.name), el('small', ` · ${entry.done}/${entry.total} solved`));
      const right = el('span', `${entry.pct}%`, entry.pct > 0 ? 'difficulty easy' : 'topic-pill');
      row.append(left, right);
      row.addEventListener('click', () => {
        $('#practice-dialog').close();
        $('#topic').value = entry.name;
        state.page = 1;
        renderTable();
      });
      list.append(row);
    }
    body.append(list);
  });
}

async function toggleSolved(itemId) {
  if (!state.user) {
    $('#status').textContent = 'Sign in to save your solved progress.';
    return;
  }
  if (state.saving) return;
  state.saving = true;
  const nextSolved = !state.solved.has(itemId);
  try {
    const result = await api('/api/practice/solved/' + encodeURIComponent(itemId), {
      method: 'PUT',
      body: JSON.stringify({ solved: nextSolved })
    });
    state.solved = new Set(result.ids || []);
    $('#status').textContent = nextSolved ? 'Marked solved.' : 'Marked unsolved.';
  } catch (error) {
    $('#status').textContent = error.message;
    if (error.status === 401) { state.user = null; state.csrf = ''; state.solved.clear(); renderUserHeader(); }
  } finally {
    state.saving = false;
    updateSummaryAndRail();
    renderTable();
  }
}

async function toggleBookmark(problemId) {
  if (!state.user) {
    $('#status').textContent = 'Sign in to bookmark problems.';
    return;
  }
  if (state.saving) return;
  state.saving = true;
  const nextSaved = !state.bookmarks.has(problemId);
  try {
    const result = await api('/api/practice/bookmarks/' + encodeURIComponent(problemId), {
      method: 'PUT',
      body: JSON.stringify({ saved: nextSaved })
    });
    state.bookmarks = new Set(result.ids || []);
    $('#status').textContent = nextSaved ? 'Bookmark saved.' : 'Bookmark removed.';
  } catch (error) {
    $('#status').textContent = error.message;
    if (error.status === 401) { state.user = null; state.csrf = ''; state.bookmarks.clear(); renderUserHeader(); }
  } finally {
    state.saving = false;
    renderTable();
  }
}

function persistFilters() {
  const params = new URLSearchParams();
  if (state.section !== 'dsa' && !location.pathname.startsWith('/cohorts/basic-dsa')) params.set('tab', state.section);
  if (state.section === 'cohorts' && state.cohortId !== 'basic-dsa') params.set('cohort', state.cohortId);
  for (const key of queryKeys) {
    const val = $('#' + key).value;
    if (val && !(key === 'sort' && val === 'roadmap')) params.set(key, val);
  }
  const statusVal = $('#status-filter').value;
  if (statusVal) params.set('status', statusVal);
  if (state.page > 1) params.set('page', String(state.page));
  history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '') + location.hash);
}

function restoreRouteParams() {
  const params = new URLSearchParams(location.search);
  const tabParam = params.get('tab');
  if (SECTION_TABS.some(t => t.id === tabParam)) state.section = tabParam;
  const cohortParam = params.get('cohort');
  if (COHORT_OPTIONS.some(([id]) => id === cohortParam)) state.cohortId = cohortParam;
}

function restoreFilterControls() {
  const params = new URLSearchParams(location.search);
  for (const key of queryKeys) {
    const control = $('#' + key);
    const val = params.get(key);
    if (val && (control.tagName === 'INPUT' || [...control.options].some(o => o.value === val))) control.value = val;
  }
  const st = params.get('status') || (params.get('saved') === '1' ? 'saved' : '');
  if (['', 'solved', 'unsolved', 'saved'].includes(st)) $('#status-filter').value = st;
  $('#saved').checked = st === 'saved';
  state.page = Math.max(1, Math.min(1000, Number(params.get('page')) || 1));
}

function renderTable() {
  const query = $('#query').value.trim().toLowerCase();
  const topicVal = $('#topic').value;
  const diffVal = $('#difficulty').value;
  const stageVal = $('#stage').value;
  const statusVal = $('#status-filter').value;

  state.matched = state.items.filter(item => {
    if (query && !`${item.title} ${item.topic} ${item.stage} ${item.statement || ''} ${item.prompt || ''}`.toLowerCase().includes(query)) return false;
    if (topicVal && item.topic !== topicVal) return false;
    if (diffVal && item.difficulty !== diffVal) return false;
    if (stageVal && item.stage !== stageVal) return false;
    if (statusVal === 'solved' && !state.solved.has(item.id)) return false;
    if (statusVal === 'unsolved' && state.solved.has(item.id)) return false;
    if (statusVal === 'saved' && !state.bookmarks.has(item.id)) return false;
    return true;
  });

  const order = new Map(state.topics.map((topic, index) => [topic.name, index]));
  const sortVal = $('#sort').value;
  state.matched.sort((a, b) => {
    if (sortVal === 'title') return a.title.localeCompare(b.title);
    if (sortVal === 'difficulty') return difficulties.indexOf(a.difficulty) - difficulties.indexOf(b.difficulty) || a.title.localeCompare(b.title);
    if (state.section === 'cohorts') return (a.cohortOrder ?? 0) - (b.cohortOrder ?? 0);
    return stages.indexOf(a.stage) - stages.indexOf(b.stage) || (order.get(a.topic) ?? 1000) - (order.get(b.topic) ?? 1000) || difficulties.indexOf(a.difficulty) - difficulties.indexOf(b.difficulty) || a.title.localeCompare(b.title);
  });

  const totalPages = Math.max(1, Math.ceil(state.matched.length / PAGE_SIZE));
  state.page = Math.min(Math.max(1, Math.floor(state.page)), totalPages);
  $('#count').textContent = `${state.matched.length} of ${state.items.length} problems`;
  $('#page-label').textContent = `${state.page} / ${totalPages}`;
  $('#previous').disabled = state.page <= 1;
  $('#next').disabled = state.page >= totalPages;

  const listEl = $('#problems');
  listEl.replaceChildren();
  if (statusVal === 'saved' && !state.user) {
    listEl.append(el('p', 'Sign in to view your bookmarked problems.', 'empty'));
  } else if (!state.matched.length) {
    listEl.append(el('p', 'No matching problems. Try another filter.', 'empty'));
  } else {
    state.matched.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE).forEach(item => {
      const row = el('div', '', 'problem-row');

      const statusBtn = el('button', '', `solve-toggle${state.solved.has(item.id) ? ' is-solved' : ''}`);
      statusBtn.type = 'button';
      if (item.readOnlyStatus) {
        statusBtn.disabled = true;
        statusBtn.title = 'Career track roadmap';
      } else {
        statusBtn.title = state.solved.has(item.id) ? 'Solved (click to unmark)' : 'Mark as solved';
        statusBtn.setAttribute('aria-label', statusBtn.title);
        statusBtn.addEventListener('click', () => toggleSolved(item.id));
      }
      statusBtn.append(buildStatusCircle(state.solved.has(item.id)));

      const probCell = el('div', '', 'problem-cell');
      const link = el('a', '', 'problem-link');
      link.append(el('span', item.title));
      const extSpan = el('span', '', 'problem-ext-ico');
      extSpan.append(tabIcon('external'));
      link.append(extSpan);
      if (state.section === 'dsa' || state.section === 'cohorts') {
        link.href = item.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      } else {
        link.href = '#' + item.id;
        link.addEventListener('click', e => { e.preventDefault(); openBriefDialog(item); });
      }
      probCell.append(link);

      if (item.canBookmark) {
        const star = el('button', state.bookmarks.has(item.id) ? '★' : '☆', `bookmark-toggle${state.bookmarks.has(item.id) ? ' is-saved' : ''}`);
        star.type = 'button';
        star.title = state.bookmarks.has(item.id) ? 'Remove bookmark' : 'Bookmark problem';
        star.setAttribute('aria-label', star.title);
        star.addEventListener('click', () => toggleBookmark(item.id));
        probCell.append(star);
      }

      const diffPill = el('span', item.difficulty, `difficulty ${item.difficulty.toLowerCase()}`);

      const topicsCell = el('div', '', 'topic-pills');
      topicsCell.append(el('span', item.topic, 'topic-pill'));

      const stageCell = el('span', item.stage || '—', 'stage-cell');

      row.append(statusBtn, probCell, diffPill, topicsCell, stageCell);
      listEl.append(row);
    });
  }

  persistFilters();
}

async function loadSection(sectionId) {
  state.section = sectionId;
  renderTabs();
  const meta = SECTION_TABS.find(t => t.id === sectionId);
  $('#library-title').textContent = sectionId === 'web' ? 'Web Projects & Tracks' : sectionId === 'system-design' ? 'System Design Prompts' : sectionId === 'cohorts' ? 'Cohort Problem Library' : 'Problem Library';
  $('#library-subtitle').textContent = meta?.subtitle || 'Follow structured unit roadmaps across your cohort.';
  $('#col-fifth').textContent = sectionId === 'cohorts' ? 'Topic Group' : 'Stage';
  $('#status').textContent = 'Loading…';

  const bundle = await fetchSectionData(sectionId);
  state.items = bundle.items;
  state.topics = bundle.topics;
  populateTopicAndStageSelects();
  updateSummaryAndRail();
  renderTable();
  $('#status').textContent = '';
}

async function switchSection(sectionId) {
  if (state.section === sectionId) return;
  $('#query').value = '';
  $('#topic').value = '';
  $('#difficulty').value = '';
  $('#stage').value = '';
  $('#status-filter').value = '';
  $('#saved').checked = false;
  state.page = 1;
  await loadSection(sectionId);
}

function renderUserHeader() {
  const legacyId = $('#identity');
  const legacySign = $('#signin');
  if (legacyId) legacyId.textContent = state.user ? state.user.name : 'Guest explorer';
  if (legacySign) {
    legacySign.textContent = state.user ? 'Profile' : 'Sign in';
    legacySign.href = state.user ? '/profile' : signInUrl();
  }

  const wrap = $('#hero-user');
  if (!wrap) return;
  if (!state.user) {
    const btn = el('a', 'Sign in', 'practice-signin-pill');
    btn.id = 'hero-signin';
    btn.href = signInUrl();
    wrap.replaceChildren(btn);
    return;
  }
  const avatar = el('button', (state.user.name || state.user.email || 'U').trim().charAt(0).toUpperCase(), 'gp-user-avatar');
  avatar.type = 'button';
  avatar.id = 'practice-account';
  avatar.setAttribute('aria-label', 'Profile menu');
  wrap.replaceChildren(avatar);
  setProfileMenu(avatar, state.user);
}

async function loadSession() {
  state.user = null;
  state.csrf = '';
  state.bookmarks.clear();
  state.solved.clear();
  try {
    const auth = await api('/api/auth/me');
    state.user = auth.user;
    state.csrf = auth.csrfToken;
    const [bmRes, solvedRes] = await Promise.allSettled([
      api('/api/practice/bookmarks'),
      api('/api/practice/solved')
    ]);
    if (bmRes.status === 'fulfilled') state.bookmarks = new Set(bmRes.value.ids || []);
    if (solvedRes.status === 'fulfilled') state.solved = new Set(solvedRes.value.ids || []);
  } catch (error) {
    if (error.status !== 401) $('#status').textContent = error.message;
  }
  renderUserHeader();
  updateSummaryAndRail();
  renderTable();
}

for (const id of queryKeys) {
  $('#' + id).addEventListener(id === 'query' ? 'input' : 'change', () => {
    state.page = 1;
    renderTable();
  });
}
$('#status-filter').addEventListener('change', () => {
  $('#saved').checked = $('#status-filter').value === 'saved';
  state.page = 1;
  renderTable();
});
$('#clear').addEventListener('click', () => {
  for (const key of queryKeys) $('#' + key).value = key === 'sort' ? 'roadmap' : '';
  $('#status-filter').value = '';
  $('#saved').checked = false;
  state.page = 1;
  renderTable();
});
$('#previous').addEventListener('click', () => { state.page--; renderTable(); });
$('#next').addEventListener('click', () => { state.page++; renderTable(); });
window.addEventListener('pageshow', event => { if (event.persisted) loadSession(); });

async function init() {
  initStaticArtAndIcons();
  restoreRouteParams();
  try {
    await loadSection(state.section);
    restoreFilterControls();
    renderTable();
    await loadSession();
  } catch {
    $('#status').textContent = 'Could not load Practice catalogue. Refresh to retry.';
  }
}

init().finally(() => {
  document.body.classList.remove('practice-initializing');
  document.body.classList.add('session-ready');
});
