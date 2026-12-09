import { mountAlgonixSidebar, setProfileMenu, setCollegeNavigation } from '/guest-programmes.js';

mountAlgonixSidebar();

const $ = selector => document.querySelector(selector);
const SVG_NS = 'http://www.w3.org/2000/svg';
const RANGE_LABELS = {
  '30d': 'Last 30 Days',
  '7d': 'Last 7 Days',
  '90d': 'Last 90 Days'
};
let svgSeq = 0;

const state = {
  range: '30d',
  tab: location.hash.slice(1) || 'dashboard',
  user: null,
  collegeName: 'AlgoPrix College',
  collegeCode: 'DEMO',
  data: null,
  cache: {}
};

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (cls) node.className = cls;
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

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function statusClass(statusText) {
  const text = (statusText || '').toLowerCase();
  if (text.includes('ready')) return 'is-ready';
  if (text.includes('risk')) return 'is-risk';
  return 'is-active';
}

function formatDate(value) {
  if (!value) return 'No recent activity';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toISOString().slice(0, 10);
}

function createKpiIcon(key) {
  const map = {
    total: [
      svgEl('path', { d: 'M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11Zm0 2c-3 0-5.5 1.8-5.5 4.2V19h11v-1.8C14.5 14.8 12 13 9 13Z', fill: 'currentColor' }),
      svgEl('path', { d: 'M16.5 11.2a2.6 2.6 0 1 0 0-5.2M17 13.4c2.4.3 4.2 1.8 4.2 3.8V19H17', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round' })
    ],
    active: [
      svgEl('path', { d: 'M12 2.5 4.5 6v5.7c0 5 3.2 9.4 7.5 10.8 4.3-1.4 7.5-5.8 7.5-10.8V6L12 2.5Z', fill: 'currentColor', opacity: '.28', stroke: 'currentColor', 'stroke-width': '1.6' }),
      svgEl('path', { d: 'M12.5 7.2 8.8 12.5h3l-.6 4.3 3.9-5.4h-3l.4-4.2Z', fill: '#ffffff' })
    ],
    ready: [
      svgEl('path', { d: 'M12 2.5 4.5 6v5.7c0 5 3.2 9.4 7.5 10.8 4.3-1.4 7.5-5.8 7.5-10.8V6L12 2.5Z', fill: 'currentColor', opacity: '.28', stroke: 'currentColor', 'stroke-width': '1.6' }),
      svgEl('path', { d: 'm8.5 12.2 2.4 2.4 4.8-4.8', fill: 'none', stroke: '#ffffff', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
    ],
    risk: [
      svgEl('path', { d: 'M12 3.4 2.8 19.6h18.4L12 3.4Z', fill: 'currentColor', opacity: '.32', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M12 9.5v4.3m0 2.9v.3', fill: 'none', stroke: '#ffffff', 'stroke-width': '2.1', 'stroke-linecap': 'round' })
    ]
  };
  return svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, ...(map[key] || map.total));
}

function buildSparkline(rawValues, tone) {
  const values = !rawValues?.length ? [0, 0] : rawValues.length === 1 ? [rawValues[0], rawValues[0]] : rawValues;
  const palette = {
    cyan: ['#2dd4bf', '#38bdf8'],
    blue: ['#34f5c5', '#22d3ee'],
    mint: ['#34f5c5', '#10b981'],
    danger: ['#fb7185', '#ef4444']
  }[tone] || ['#2dd4bf', '#38bdf8'];
  const id = `spark-${++svgSeq}`;
  const w = 96;
  const h = 40;
  const min = Math.min(...values) - 2;
  const max = Math.max(...values) + 2;
  const pts = values.map((v, i) => [
    Math.round((i / (values.length - 1)) * (w - 6) + 3),
    Math.round(h - 5 - ((v - min) / Math.max(1, max - min)) * (h - 12))
  ]);
  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]} ${p[1]}`).join(' ');
  const areaD = `${lineD} L${pts[pts.length - 1][0]} ${h} L${pts[0][0]} ${h} Z`;
  return svgEl('svg', { viewBox: `0 0 ${w} ${h}`, class: 'kpi-spark', 'aria-hidden': 'true' },
    svgEl('defs', {},
      svgEl('linearGradient', { id, x1: '0', y1: '0', x2: '0', y2: '1' },
        svgEl('stop', { offset: '0%', 'stop-color': palette[0], 'stop-opacity': '0.38' }),
        svgEl('stop', { offset: '100%', 'stop-color': palette[1], 'stop-opacity': '0' })
      )
    ),
    svgEl('path', { d: areaD, fill: `url(#${id})` }),
    svgEl('path', { d: lineD, fill: 'none', stroke: palette[0], 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
  );
}

function buildDonut(percent) {
  const safe = Math.max(0, Math.min(100, Number(percent) || 0));
  const id = `donut-${++svgSeq}`;
  const r = 46;
  const c = 2 * Math.PI * r;
  const dash = (c * safe) / 100;
  return svgEl('svg', { viewBox: '0 0 120 120', class: 'donut-svg', role: 'img', 'aria-label': `${safe}% Placement Readiness Score` },
    svgEl('defs', {},
      svgEl('linearGradient', { id, x1: '0', y1: '0', x2: '1', y2: '1' },
        svgEl('stop', { offset: '0%', 'stop-color': '#52ffe0' }),
        svgEl('stop', { offset: '60%', 'stop-color': '#25d4c5' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#2b9dff' })
      )
    ),
    svgEl('circle', { cx: '60', cy: '60', r, fill: 'none', stroke: '#1d2b47', 'stroke-width': '11' }),
    svgEl('circle', {
      cx: '60', cy: '60', r,
      fill: 'none',
      stroke: `url(#${id})`,
      'stroke-width': '11',
      'stroke-linecap': 'round',
      'stroke-dasharray': `${dash.toFixed(1)} ${c.toFixed(1)}`,
      transform: 'rotate(-90 60 60)'
    }),
    svgEl('text', { x: '60', y: '66', 'text-anchor': 'middle', class: 'donut-value' }, `${safe}%`)
  );
}

function smoothPath(coords) {
  if (!coords.length) return '';
  let d = `M${coords[0][0].toFixed(1)} ${coords[0][1].toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const [x0, y0] = coords[i];
    const [x1, y1] = coords[i + 1];
    const mx = ((x0 + x1) / 2).toFixed(1);
    d += ` C${mx} ${y0.toFixed(1)}, ${mx} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
}

function buildLineChart(buckets, readout) {
  if (!buckets?.length) {
    if (readout) readout.textContent = 'No period progression available.';
    return el('p', 'No activity recorded for this range.', 'tpo-empty-state');
  }
  const idO = `line-o-${++svgSeq}`;
  const idR = `line-r-${++svgSeq}`;
  const w = 420;
  const h = 195;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const n = buckets.length;
  const toX = i => n <= 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW;
  const toY = pct => padT + ((100 - Math.max(0, Math.min(100, pct))) / 100) * plotH;

  const overallPts = buckets.map((b, i) => [toX(i), toY(b.overallPct)]);
  const readyPts = buckets.map((b, i) => [toX(i), toY(b.readyPct)]);
  const dO = smoothPath(overallPts);
  const dR = smoothPath(readyPts);
  const areaO = `${dO} L${overallPts[n - 1][0].toFixed(1)} ${(padT + plotH).toFixed(1)} L${overallPts[0][0].toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
  const areaR = `${dR} L${readyPts[n - 1][0].toFixed(1)} ${(padT + plotH).toFixed(1)} L${readyPts[0][0].toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const svg = svgEl('svg', { viewBox: `0 0 ${w} ${h}`, class: 'line-chart-svg', role: 'img', 'aria-label': 'Live overall activity and placement ready trend chart' },
    svgEl('defs', {},
      svgEl('linearGradient', { id: idO, x1: '0', y1: '0', x2: '0', y2: '1' },
        svgEl('stop', { offset: '0%', 'stop-color': '#38a8ff', 'stop-opacity': '0.32' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#38a8ff', 'stop-opacity': '0' })
      ),
      svgEl('linearGradient', { id: idR, x1: '0', y1: '0', x2: '0', y2: '1' },
        svgEl('stop', { offset: '0%', 'stop-color': '#9b5cff', 'stop-opacity': '0.26' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#9b5cff', 'stop-opacity': '0' })
      )
    )
  );

  for (const pct of [0, 25, 50, 75, 100]) {
    const y = toY(pct);
    svg.append(
      svgEl('line', { x1: padL, y1: y, x2: w - padR, y2: y, class: 'chart-grid-line' }),
      svgEl('text', { x: padL - 8, y: y + 4, 'text-anchor': 'end', class: 'chart-axis-text' }, `${pct}%`)
    );
  }

  svg.append(
    svgEl('path', { d: areaO, fill: `url(#${idO})` }),
    svgEl('path', { d: areaR, fill: `url(#${idR})` }),
    svgEl('path', { d: dO, fill: 'none', stroke: '#38a8ff', 'stroke-width': '2.4', 'stroke-linecap': 'round' }),
    svgEl('path', { d: dR, fill: 'none', stroke: '#9b5cff', 'stroke-width': '2.1', 'stroke-linecap': 'round' })
  );

  const last = buckets[n - 1];
  const describeBucket = b => `${b.label} · ${plural(b.solves, 'solve')} · ${b.activeStudents} active · Overall ${b.overallPct}% · Ready ${b.readyPct}%`;
  if (readout) readout.textContent = describeBucket(last);

  const hitW = Math.max(28, Math.round(plotW / Math.max(1, n)));
  buckets.forEach((b, i) => {
    const x = toX(i);
    const yO = toY(b.overallPct);
    const yR = toY(b.readyPct);
    if (n <= 5 || i === 0 || i === n - 1 || i % 2 === 0) {
      svg.append(svgEl('text', { x, y: h - 8, 'text-anchor': 'middle', class: 'chart-axis-text' }, b.label));
    }
    const guide = svgEl('line', { x1: x, y1: padT, x2: x, y2: padT + plotH, class: 'chart-focus-guide' });
    const dotO = svgEl('circle', { cx: x, cy: yO, r: '4.2', fill: '#79d0ff', stroke: '#0b1831', 'stroke-width': '1.6', class: 'chart-dot' });
    const dotR = svgEl('circle', { cx: x, cy: yR, r: '3.8', fill: '#c89bff', stroke: '#0b1831', 'stroke-width': '1.5', class: 'chart-dot' });
    const hit = svgEl('rect', { x: x - hitW / 2, y: padT, width: hitW, height: plotH, fill: 'transparent', tabindex: '0', role: 'button', 'aria-label': describeBucket(b) });
    const activate = () => { if (readout) readout.textContent = describeBucket(b); };
    hit.addEventListener('mouseenter', activate);
    hit.addEventListener('focus', activate);
    hit.addEventListener('click', activate);
    svg.append(guide, dotO, dotR, hit);
  });

  return svg;
}

function buildSkillBar(pct) {
  const safe = Math.max(0, Math.min(100, Number(pct) || 0));
  const id = `skill-${++svgSeq}`;
  const fillW = safe ? Math.max(6, Math.round((safe / 100) * 120)) : 0;
  return svgEl('svg', { viewBox: '0 0 120 9', class: 'skill-bar-svg', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    svgEl('defs', {},
      svgEl('linearGradient', { id, x1: '0', y1: '0', x2: '1', y2: '0' },
        svgEl('stop', { offset: '0%', 'stop-color': '#1893ff' }),
        svgEl('stop', { offset: '55%', 'stop-color': '#22d3ee' }),
        svgEl('stop', { offset: '100%', 'stop-color': '#38f5cc' })
      )
    ),
    svgEl('rect', { x: '0', y: '0', width: '120', height: '9', rx: '4.5', fill: '#192643' }),
    svgEl('rect', { x: '0', y: '0', width: fillW, height: '9', rx: '4.5', fill: `url(#${id})` })
  );
}

function buildAiArt() {
  return svgEl('svg', { viewBox: '0 0 84 68', class: 'ai-art-svg' },
    svgEl('rect', { x: '34', y: '6', width: '38', height: '48', rx: '7', fill: '#5748ba', opacity: '.42', stroke: '#8f84ff', 'stroke-width': '1.4' }),
    svgEl('path', { d: 'M42 18h20M42 26h14M42 34h18', stroke: '#d8d5ff', 'stroke-width': '2.4', 'stroke-linecap': 'round', opacity: '.8' }),
    svgEl('circle', { cx: '63', cy: '41', r: '10', fill: '#1e1948', stroke: '#b1a8ff', 'stroke-width': '2.5' }),
    svgEl('path', { d: 'm70 48 8 8', stroke: '#b1a8ff', 'stroke-width': '3', 'stroke-linecap': 'round' }),
    svgEl('circle', { cx: '26', cy: '25', r: '1.6', fill: '#a99bff' }),
    svgEl('circle', { cx: '78', cy: '15', r: '1.3', fill: '#6debd8' })
  );
}

function buildTopicIcon(topicName) {
  const key = (topicName || '').toLowerCase();
  const color = key.includes('array') ? '#38bdf8'
    : key.includes('string') ? '#42f4cf'
    : key.includes('hash') ? '#f59e0b'
    : key.includes('tree') ? '#10b981'
    : key.includes('graph') ? '#a78bfa'
    : '#60a5fa';
  return svgEl('svg', { viewBox: '0 0 28 28', 'aria-hidden': 'true' },
    svgEl('rect', { x: '3', y: '3', width: '22', height: '22', rx: '6', fill: '#132241', stroke: color, 'stroke-width': '1.8' }),
    svgEl('text', { x: '14', y: '18.5', 'text-anchor': 'middle', fill: color, 'font-size': '12', 'font-weight': '800' }, (topicName || 'D').charAt(0).toUpperCase())
  );
}

function openDialog(title, eyebrow, buildContent) {
  $('#tpo-dialog-eyebrow').textContent = eyebrow || 'ALGOPRIX TPO';
  $('#tpo-dialog-title').textContent = title;
  const body = $('#tpo-dialog-body');
  body.replaceChildren();
  buildContent(body);
  const dlg = $('#tpo-dialog');
  if (!dlg.open) dlg.showModal();
}

function formatTopicBreakdown(student) {
  const entries = Object.entries(student.topics || {}).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return 'No solved topics in selected range';
  return entries.slice(0, 3).map(([name, count]) => `${name} (${count})`).join(', ');
}

function studentSummaryLine(student) {
  return `${plural(student.solved, 'solve')} in range (${student.totalSolved} total) · ${formatTopicBreakdown(student)} · ${student.status}`;
}

function matchStudents(query) {
  const students = state.data?.students || [];
  const q = (query || '').trim().toLowerCase();
  if (!q) return students.slice(0, 5);

  const minMatch = q.match(/(\d{1,3})\s*%/);
  const threshold = minMatch ? Number(minMatch[1]) : 0;
  const askRisk = q.includes('risk') || q.includes('inactive') || q.includes('behind');
  const askReady = q.includes('ready');
  const topicNames = (state.data?.skills || []).map(s => s.name);
  const matchedTopics = topicNames.filter(name => {
    const low = name.toLowerCase();
    return q.includes(low) || low.split(/\s+/).some(part => part.length >= 4 && q.includes(part.slice(0, 4)));
  });

  const filtered = students.filter(s => {
    if (threshold && s.readiness < threshold) return false;
    if (askRisk) return s.status === 'At Risk' || s.readiness < 40;
    if (askReady && !threshold) return s.readiness >= 70;
    if (matchedTopics.length) {
      return matchedTopics.some(topic => (s.topics?.[topic] || 0) > 0);
    }
    const hay = `${s.name} ${s.registrationNumber} ${s.branch} ${s.section} ${s.topTopic} ${Object.keys(s.topics || {}).join(' ')} ${s.status}`.toLowerCase();
    return hay.includes(q);
  });

  if (askRisk) return filtered.sort((a, b) => a.readiness - b.readiness);
  if (matchedTopics.length) {
    return filtered.sort((a, b) => {
      const aPts = matchedTopics.reduce((sum, t) => sum + (a.topics?.[t] || 0), 0);
      const bPts = matchedTopics.reduce((sum, t) => sum + (b.topics?.[t] || 0), 0);
      return (bPts - aPts) || (b.readiness - a.readiness);
    });
  }
  return filtered;
}

function openStudentModal(student) {
  openDialog(student.name, `STUDENT RECORD · ${student.registrationNumber || student.id}`, body => {
    const stats = el('div', '', 'dialog-stat-row');
    [
      ['Readiness Score', `${student.readiness}% (${student.status})`],
      [`Solves (${RANGE_LABELS[state.range]})`, `${student.solved} (${student.totalSolved} lifetime)`],
      ['Branch & Section', `${student.branch || 'General'} · Sec ${student.section || 'A'}`],
      ['Lessons Completed', `${student.lessonsCompleted} lessons · ${student.projectsActive} projects`]
    ].forEach(([label, val]) => {
      const box = el('div', '', 'dialog-stat');
      box.append(el('small', label), el('strong', val));
      stats.append(box);
    });
    body.append(stats);
    body.append(el('p', `Last active: ${formatDate(student.lastActiveAt)} · Bookmarks: ${student.bookmarks} · Interviews: ${student.interviewsCompleted}`, 'dialog-copy'));

    const entries = Object.entries(student.topics || {}).sort((a, b) => b[1] - a[1]);
    body.append(el('h3', `Solved Questions by Topic (${RANGE_LABELS[state.range]})`));
    if (!entries.length) {
      body.append(el('p', 'No solved problems recorded in this time window.', 'tpo-empty-state'));
      return;
    }
    const maxCount = Math.max(1, ...entries.map(([, c]) => c));
    const list = el('div', '', 'skills-list');
    for (const [topic, count] of entries) {
      const row = el('div', '', 'skill-row');
      row.append(
        el('span', topic, 'skill-name'),
        buildSkillBar(Math.round((count / maxCount) * 100)),
        el('strong', String(count), 'skill-pct')
      );
      list.append(row);
    }
    body.append(list);
  });
}

function createStudentRow(student) {
  const row = el('div', '', 'student-row');
  const left = el('div');
  left.append(
    el('strong', `${student.name} (${student.registrationNumber || 'No Reg#'})`),
    el('small', `${student.branch || 'General'} · Sec ${student.section || 'A'} · ${studentSummaryLine(student)}`)
  );
  const right = el('div', '', 'tpo-actions');
  const pill = el('span', `${student.status} · ${student.readiness}%`, `status-pill ${statusClass(student.status)}`);
  const inspect = el('button', 'Inspect', 'tpo-detail-btn');
  inspect.type = 'button';
  inspect.addEventListener('click', () => openStudentModal(student));
  right.append(pill, inspect);
  row.append(left, right);
  return row;
}

function renderAiShortlistInline(query) {
  const box = $('#tpo-ai-results');
  const matches = matchStudents(query).slice(0, 4);
  box.hidden = false;
  box.replaceChildren();

  const head = el('div', '', 'ai-res-head');
  head.append(el('strong', matches.length ? `${plural(matches.length, 'live match')} found` : 'No matching students'));
  const clear = el('button', 'Clear', 'tpo-mini-link');
  clear.type = 'button';
  clear.addEventListener('click', () => { box.hidden = true; $('#tpo-ai-input').value = ''; });
  head.append(clear);

  const list = el('div', '', 'ai-res-list');
  if (!matches.length) {
    const empty = el('div', '', 'ai-res-row is-static');
    empty.append(
      el('strong', 'No students match that filter'),
      el('small', 'Try a topic like Graphs, Arrays, Strings, a readiness threshold like 70%+, or At Risk.')
    );
    list.append(empty);
  } else {
    for (const student of matches) {
      const btn = el('button', '', 'ai-res-row');
      btn.type = 'button';
      const top = el('div', '', 'ai-res-top');
      top.append(el('strong', `${student.name} · ${student.branch}`), el('span', `${student.readiness}% readiness`, 'ai-match-pill'));
      btn.append(top, el('small', studentSummaryLine(student)));
      btn.addEventListener('click', () => openStudentModal(student));
      list.append(btn);
    }
  }
  box.append(head, list);
}

function openUploadJdDialog() {
  const skills = state.data?.skills || [];
  openDialog('Match Live Students to Job Description', 'SHORTLIST BY LIVE SKILLS & READINESS', body => {
    const form = el('form', '', 'jd-form');

    const roleLabel = el('label', 'Target Role Title');
    const roleInput = el('input');
    roleInput.type = 'text';
    roleInput.value = 'Software Engineer (DSA & Problem Solving)';
    roleLabel.append(roleInput);

    const topicLabel = el('label', 'Required Topic Focus');
    const topicSelect = el('select');
    const allOpt = el('option', 'All Practised Topics');
    allOpt.value = '';
    topicSelect.append(allOpt);
    for (const s of skills) {
      const opt = el('option', `${s.name} (${plural(s.count, 'solve')})`);
      opt.value = s.name;
      topicSelect.append(opt);
    }
    topicLabel.append(topicSelect);

    const minLabel = el('label', 'Minimum Readiness Score');
    const minSelect = el('select');
    [['70', '70%+ (Placement Ready)'], ['50', '50%+ (Active & Ready)'], ['80', '80%+ (Top Tier)'], ['0', 'Any readiness']].forEach(([val, text]) => {
      const opt = el('option', text);
      opt.value = val;
      minSelect.append(opt);
    });
    minLabel.append(minSelect);

    const jdLabel = el('label', 'Keywords (optional topic, branch, or name filter)');
    const jdArea = el('textarea');
    jdArea.rows = 3;
    jdArea.placeholder = 'e.g. Graphs, Trees, CSE';
    jdLabel.append(jdArea);

    const runBtn = el('button', 'Filter College Students', 'tpo-primary-btn');
    runBtn.type = 'submit';
    const out = el('div', '', 'modal-list');

    const evaluate = () => {
      const minCut = Number(minSelect.value || 0);
      const reqTopic = topicSelect.value;
      const kw = (jdArea.value || '').trim().toLowerCase();
      const matched = (state.data?.students || []).filter(s => {
        if (s.readiness < minCut) return false;
        if (reqTopic && (s.topics?.[reqTopic] || 0) <= 0) return false;
        if (!kw) return true;
        const hay = `${s.name} ${s.branch} ${s.section} ${Object.keys(s.topics || {}).join(' ')}`.toLowerCase();
        return kw.split(/[\s,;]+/).filter(Boolean).some(token => hay.includes(token));
      });
      out.replaceChildren(el('h3', `${plural(matched.length, 'live student')} qualify for ${roleInput.value || 'this JD'}`));
      if (!matched.length) {
        out.append(el('p', 'No students match those exact thresholds yet. Try lowering minimum readiness.', 'tpo-empty-state'));
        return;
      }
      matched.forEach(s => {
        const row = el('div', '', 'modal-row');
        const left = el('div');
        left.append(
          el('strong', `${s.name} (${s.registrationNumber || 'No Reg#'})`),
          el('small', `${s.branch} · ${plural(s.solved, 'solve')} · ${formatTopicBreakdown(s)}`)
        );
        const right = el('div', '', 'modal-row-right');
        const btn = el('button', `${s.readiness}% · Inspect`, 'tpo-detail-btn');
        btn.type = 'button';
        btn.addEventListener('click', () => openStudentModal(s));
        right.append(btn);
        row.append(left, right);
        out.append(row);
      });
    };

    form.addEventListener('submit', e => { e.preventDefault(); evaluate(); });
    form.append(roleLabel, topicLabel, minLabel, jdLabel, runBtn);
    body.append(form, out);
    evaluate();
  });
}

function openTopicStudentsModal(topic) {
  const students = (state.data?.students || [])
    .filter(s => (s.topics?.[topic.name] || 0) > 0)
    .sort((a, b) => (b.topics?.[topic.name] || 0) - (a.topics?.[topic.name] || 0));

  openDialog(`${topic.name} Practice Breakdown`, `${RANGE_LABELS[state.range].toUpperCase()} · ${plural(topic.count, 'SOLVE')}`, body => {
    body.append(el('p', `${plural(topic.studentsCount, 'student')} solved ${plural(topic.count, 'problem')} in ${topic.name} (${topic.pct}% of range activity).`, 'dialog-copy'));
    const list = el('div', '', 'modal-list');
    if (!students.length) {
      list.append(el('p', 'No students recorded for this topic in the selected window.', 'tpo-empty-state'));
    } else {
      for (const s of students) {
        const row = el('div', '', 'modal-row');
        const left = el('div');
        left.append(el('strong', s.name), el('small', `${s.registrationNumber || 'No Reg#'} · ${s.branch} · Total solves ${s.totalSolved}`));
        const right = el('div', '', 'modal-row-right');
        const pill = el('span', `${plural(s.topics[topic.name], 'solve')}`, 'ai-match-pill');
        right.append(pill);
        row.append(left, right);
        row.addEventListener('click', () => openStudentModal(s));
        list.append(row);
      }
    }
    body.append(list);
  });
}

function showTopicsAndDaysModal() {
  const skills = state.data?.skills || [];
  const days = state.data?.days || [];
  openDialog('Live Topics & Daily Solve Log', `${RANGE_LABELS[state.range].toUpperCase()} · ${state.collegeName}`, body => {
    body.append(el('h3', `Practised Topics (${skills.length})`));
    const topicList = el('div', '', 'modal-list');
    if (!skills.length) {
      topicList.append(el('p', 'No solves recorded in this date window.', 'tpo-empty-state'));
    } else {
      for (const skill of skills) {
        const row = el('div', '', 'modal-row');
        const left = el('div', '', 'modal-row-left');
        const info = el('div');
        info.append(el('strong', skill.name), el('small', `${plural(skill.studentsCount, 'active student')} · ${skill.pct}% share`));
        left.append(buildTopicIcon(skill.name), info);
        const right = el('div', '', 'modal-row-right');
        right.append(el('strong', plural(skill.count, 'solve')));
        row.append(left, right);
        row.addEventListener('click', () => openTopicStudentsModal(skill));
        topicList.append(row);
      }
    }
    body.append(topicList);

    body.append(el('h3', `Active Days Recorded (${days.length})`));
    if (!days.length) {
      body.append(el('p', 'No daily solve entries in this range.', 'tpo-empty-state'));
      return;
    }
    const maxDay = Math.max(1, ...days.map(([, c]) => c));
    const dayBars = el('div', '', 'skills-list');
    for (const [day, count] of days.slice(-10).reverse()) {
      const row = el('div', '', 'skill-row');
      row.append(el('span', day, 'skill-name'), buildSkillBar(Math.round((count / maxDay) * 100)), el('strong', String(count), 'skill-pct'));
      dayBars.append(row);
    }
    body.append(dayBars);
  });
}

function openRiskStudentsModal() {
  const atRisk = (state.data?.students || []).filter(s => s.status === 'At Risk');
  const summary = state.data?.summary || {};
  openDialog('At-Risk & Inactive Students', `${plural(summary.atRisk || 0, 'STUDENT')} FLAGGED`, body => {
    body.append(el('p', 'Students with 0 range solves or readiness below 40% are flagged here for faculty follow-up.', 'dialog-copy'));
    const list = el('div', '', 'modal-list');
    if (!atRisk.length) {
      list.append(el('p', 'Great news: 0 students are currently flagged as At Risk.', 'tpo-empty-state'));
    } else {
      for (const s of atRisk) {
        const row = el('div', '', 'modal-row');
        const left = el('div');
        left.append(
          el('strong', `${s.name} (${s.registrationNumber || 'No Reg#'})`),
          el('small', `${s.branch} · ${plural(s.solved, 'solve')} in range · Last active: ${formatDate(s.lastActiveAt)}`)
        );
        const right = el('div', '', 'modal-row-right');
        const btn = el('button', `${s.readiness}% · Inspect`, 'tpo-detail-btn');
        btn.type = 'button';
        btn.addEventListener('click', () => openStudentModal(s));
        right.append(btn);
        row.append(left, right);
        list.append(row);
      }
    }
    const jump = el('button', 'Open Student Directory', 'tpo-primary-btn');
    jump.type = 'button';
    jump.addEventListener('click', () => { $('#tpo-dialog').close(); selectTab('students'); });
    body.append(list, jump);
  });
}

function openCareerOrEventModal(item, isEvent) {
  const students = state.data?.students || [];
  if (isEvent) {
    openDialog(item.title, 'UPCOMING COLLEGE EVENT', body => {
      body.append(
        el('p', `Scheduled: ${formatDate(item.startsAt)}`, 'dialog-copy'),
        el('p', item.description || 'Published campus event from MongoDB.', 'dialog-copy')
      );
      if (item.url) {
        const link = el('a', 'Open Event Registration ↗', 'tpo-primary-btn');
        link.href = item.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        body.append(link);
      }
    });
    return;
  }

  const eligible = students.filter(s => s.readiness >= item.minReadiness);
  openDialog(item.title, `CATALOG CAREER BENCHMARK · ${item.minReadiness}%+ READINESS`, body => {
    body.append(el('p', item.description || '', 'dialog-copy'));
    const stats = el('div', '', 'dialog-stat-row');
    [
      ['Eligibility Criteria', `${item.minReadiness}%+ readiness`],
      ['Qualifying Students', `${eligible.length} of ${students.length}`]
    ].forEach(([label, val]) => {
      const box = el('div', '', 'dialog-stat');
      box.append(el('small', label), el('strong', val));
      stats.append(box);
    });
    body.append(stats, el('h3', 'Eligible Students From Live Cohort'));
    const list = el('div', '', 'modal-list');
    if (!eligible.length) {
      list.append(el('p', `No students currently meet the ${item.minReadiness}% readiness threshold.`, 'tpo-empty-state'));
    } else {
      for (const s of eligible) {
        const row = el('div', '', 'modal-row');
        const left = el('div');
        left.append(el('strong', s.name), el('small', `${s.registrationNumber || 'No Reg#'} · ${studentSummaryLine(s)}`));
        const right = el('div', '', 'modal-row-right');
        right.append(el('strong', `${s.readiness}%`));
        row.append(left, right);
        row.addEventListener('click', () => openStudentModal(s));
        list.append(row);
      }
    }
    body.append(list);
  });
}

function updateHeaderCopy(data) {
  const hour = new Date().getHours();
  const part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const greeting = $('#tpo-greeting');
  if (greeting) greeting.textContent = `Good ${part}, ${state.user?.name || 'TPO'}`;

  const summary = data.summary || {};
  const sub = $('#tpo-subtitle');
  if (sub) {
    sub.textContent = `${data.college?.name || state.collegeName} (${data.college?.code || state.collegeCode}) · ${plural(summary.totalStudents || 0, 'student')} · ${plural(summary.totalSolves || 0, 'solve')} in ${RANGE_LABELS[state.range]}`;
  }
}

function renderOverviewMetrics(data) {
  const summary = data.summary || {};
  const buckets = data.buckets || [];
  const totalStudents = summary.totalStudents || 0;
  const readyPct = totalStudents ? Math.round((summary.placementReady / totalStudents) * 100) : 0;

  const kpis = [
    {
      key: 'total',
      title: 'Total Students',
      value: String(totalStudents),
      delta: summary.sectionsCount ? plural(summary.sectionsCount, 'section') : plural((data.branches || []).length, 'cohort'),
      dir: 'up',
      tone: 'cyan',
      spark: buckets.length ? buckets.map(b => b.solves) : [totalStudents]
    },
    {
      key: 'active',
      title: 'Active Learners',
      value: String(summary.activeLearners || 0),
      delta: `${summary.activeRatePct || 0}% active`,
      dir: 'up',
      tone: 'blue',
      spark: buckets.length ? buckets.map(b => b.activeStudents) : [summary.activeLearners || 0]
    },
    {
      key: 'ready',
      title: 'Placement Ready',
      value: String(summary.placementReady || 0),
      delta: `${readyPct}% (>=70%)`,
      dir: 'up',
      tone: 'mint',
      spark: buckets.length ? buckets.map(b => b.readyPct) : [readyPct]
    },
    {
      key: 'risk',
      title: 'At Risk',
      value: String(summary.atRisk || 0),
      delta: `${summary.atRiskPct || 0}% flagged`,
      dir: summary.atRisk > 0 ? 'down' : 'up',
      tone: 'danger',
      spark: buckets.length ? buckets.map(b => Math.max(0, totalStudents - b.activeStudents)) : [summary.atRisk || 0]
    }
  ];

  const metricsEl = $('#tpo-metrics');
  metricsEl.replaceChildren();
  for (const kpi of kpis) {
    const card = el('article', '', `college-panel metric is-${kpi.tone}`);
    const iconWrap = el('div', '', `kpi-icon is-${kpi.tone}`);
    iconWrap.append(createKpiIcon(kpi.key));
    const copy = el('div', '', 'kpi-copy');
    const numRow = el('div', '', 'kpi-num-row');
    numRow.append(el('strong', kpi.value), el('span', kpi.delta, `kpi-delta is-${kpi.dir}`));
    copy.append(el('h2', kpi.title), numRow);
    card.append(iconWrap, copy, buildSparkline(kpi.spark, kpi.tone));
    metricsEl.append(card);
  }
}

function renderDashboard() {
  const data = state.data;
  if (!data) return;

  const summary = data.summary || {};
  const buckets = data.buckets || [];
  updateHeaderCopy(data);
  renderOverviewMetrics(data);

  $('#tpo-donut').replaceChildren(buildDonut(summary.avgReadiness || 0));
  const trendText = buckets.length >= 2
    ? `${buckets[buckets.length - 1].overallPct - buckets[0].overallPct >= 0 ? '↑ +' : '↓ '}${buckets[buckets.length - 1].overallPct - buckets[0].overallPct}% activity growth`
    : `${summary.placementReady || 0} of ${summary.totalStudents || 0} placement ready`;
  $('#tpo-readiness-trend').textContent = trendText;

  const chartWrap = $('#tpo-line-chart');
  chartWrap.replaceChildren(buildLineChart(buckets, $('#tpo-chart-readout')));

  const skillsList = $('#tpo-skills-list');
  skillsList.replaceChildren();
  const topSkills = (data.skills || []).slice(0, 5);
  if (!topSkills.length) {
    skillsList.append(el('p', `No solved topics in ${RANGE_LABELS[state.range]}.`, 'tpo-empty-state'));
  } else {
    for (const s of topSkills) {
      const row = el('div', '', 'skill-row');
      row.title = `${s.name}: ${plural(s.count, 'solve')} by ${plural(s.studentsCount, 'student')}`;
      row.append(el('span', s.name, 'skill-name'), buildSkillBar(s.pct), el('strong', `${s.pct}%`, 'skill-pct'));
      skillsList.append(row);
    }
  }

  const platEl = $('#tpo-platform-tiles');
  platEl.replaceChildren();
  const cardTopics = (data.skills || []).slice(0, 4);
  if (!cardTopics.length) {
    platEl.append(el('p', 'No topic activity in this timeframe.', 'tpo-empty-state'));
  } else {
    for (const topic of cardTopics) {
      const tile = el('button', '', 'platform-tile');
      tile.type = 'button';
      const head = el('div', '', 'platform-head');
      head.append(buildTopicIcon(topic.name), el('span', topic.name));
      tile.append(
        head,
        el('strong', plural(topic.count, 'solve')),
        el('small', `${plural(topic.studentsCount, 'student')} · ${topic.pct}%`)
      );
      tile.addEventListener('click', () => openTopicStudentsModal(topic));
      platEl.append(tile);
    }
    const more = el('button', '', 'platform-more-tile');
    more.type = 'button';
    const extraCount = Math.max(0, (data.skills || []).length - 4);
    more.append(
      el('span', extraCount > 0 ? `+${extraCount}` : `${(data.days || []).length}d`, 'more-circle'),
      el('small', extraCount > 0 ? 'More topics' : 'Daily log')
    );
    more.addEventListener('click', showTopicsAndDaysModal);
    platEl.append(more);
  }

  const riskEl = $('#tpo-risk-split');
  const activeCol = el('div', '', 'risk-col');
  const shield = el('div', '', 'risk-shield-badge');
  shield.append(svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
    svgEl('path', { d: 'M12 2.5 4.5 6v5.7c0 5 3.2 9.4 7.5 10.8 4.3-1.4 7.5-5.8 7.5-10.8V6L12 2.5Z', fill: '#1cd8c6', opacity: '.28', stroke: '#34f5d2', 'stroke-width': '1.7' }),
    svgEl('path', { d: 'm8.8 12.2 2.2 2.2 4.3-4.3', fill: 'none', stroke: '#ffffff', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
  ));
  activeCol.append(
    shield,
    el('strong', `${summary.activeRatePct || 0}%`),
    el('small', `Active (${summary.activeLearners || 0}/${summary.totalStudents || 0})`)
  );

  const alertCol = el('button', '', 'risk-col is-alert');
  alertCol.type = 'button';
  const warnLabel = el('span', '', 'risk-warn-label');
  warnLabel.append(
    svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
      svgEl('path', { d: 'M12 3.5 2.8 19.5h18.4L12 3.5Z', fill: '#ef4444', opacity: '.88' }),
      svgEl('path', { d: 'M12 9.5v4.2m0 2.8v.3', stroke: '#ffffff', 'stroke-width': '2.1', 'stroke-linecap': 'round' })
    ),
    el('span', 'At Risk')
  );
  alertCol.append(warnLabel, el('strong', `${summary.atRiskPct || 0}%`), el('small', `(${plural(summary.atRisk || 0, 'student')})`));
  alertCol.addEventListener('click', openRiskStudentsModal);
  riskEl.replaceChildren(activeCol, alertCol);

  const featuredEl = $('#tpo-hiring-featured');
  const nextEvent = (data.events || [])[0];
  const topCareer = (data.careers || [])[0];
  if (nextEvent) {
    const logo = el('div', '', 'hiring-logo-tile');
    logo.append(el('span', nextEvent.title.charAt(0).toUpperCase(), 'hiring-monogram'));
    const copy = el('div', '', 'hiring-copy');
    copy.append(el('strong', nextEvent.title), el('span', 'Upcoming Event'), el('small', `Date: ${formatDate(nextEvent.startsAt)}`));
    const btn = el('button', 'View Details →', 'tpo-detail-btn');
    btn.type = 'button';
    btn.addEventListener('click', () => openCareerOrEventModal(nextEvent, true));
    featuredEl.replaceChildren(logo, copy, btn);
  } else if (topCareer) {
    const logo = el('div', '', 'hiring-logo-tile');
    logo.append(el('span', topCareer.title.charAt(0).toUpperCase(), 'hiring-monogram'));
    const copy = el('div', '', 'hiring-copy');
    copy.append(
      el('strong', topCareer.title),
      el('span', `${topCareer.eligibleCount} / ${summary.totalStudents || 0} eligible`),
      el('small', `Benchmark: ${topCareer.minReadiness}%+ readiness`)
    );
    const btn = el('button', 'View Details →', 'tpo-detail-btn');
    btn.type = 'button';
    btn.addEventListener('click', () => openCareerOrEventModal(topCareer, false));
    featuredEl.replaceChildren(logo, copy, btn);
  } else {
    featuredEl.replaceChildren(el('p', 'No career tracks or scheduled events found.', 'tpo-empty-state'));
  }
}

function buildSubviewShell(title, subtitleText) {
  const wrap = el('section', '', 'college-panel');
  const head = el('div', '', 'subview-head');
  const left = el('div');
  left.append(el('h2', title), el('p', subtitleText, 'muted-copy'));
  const back = el('button', '← Back to Overview', 'tpo-detail-btn');
  back.type = 'button';
  back.addEventListener('click', () => selectTab('dashboard'));
  head.append(left, back);
  wrap.append(head);
  return wrap;
}

function renderStudentsSubview(container) {
  const students = state.data?.students || [];
  const panel = buildSubviewShell(`Student Directory (${students.length})`, `Live readiness, solves, and topic coverage for ${state.collegeName} (${RANGE_LABELS[state.range]}).`);
  const controls = el('div', '', 'subview-controls');
  const search = el('input');
  search.type = 'search';
  search.placeholder = 'Search by name, reg #, branch, or topic...';
  const filter = el('select');
  ['All Statuses', 'Placement Ready', 'Active Learner', 'At Risk'].forEach(optText => {
    const opt = el('option', optText);
    opt.value = optText === 'All Statuses' ? 'all' : optText;
    filter.append(opt);
  });
  const table = el('div', '', 'student-table');

  const draw = () => {
    const q = search.value.trim().toLowerCase();
    const st = filter.value;
    const rows = students.filter(s => {
      if (st !== 'all' && s.status !== st) return false;
      if (!q) return true;
      const hay = `${s.name} ${s.registrationNumber} ${s.branch} ${s.section} ${Object.keys(s.topics || {}).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
    table.replaceChildren();
    if (!rows.length) {
      table.append(el('p', 'No students match your current filters.', 'tpo-empty-state'));
      return;
    }
    rows.forEach(s => table.append(createStudentRow(s)));
  };

  search.addEventListener('input', draw);
  filter.addEventListener('change', draw);
  controls.append(search, filter);
  panel.append(controls, table);
  container.append(panel);
  draw();
}

function openCohortCurriculumModal(cohort) {
  openDialog(cohort.name, `${cohort.unitCount} UNITS · ${cohort.questionCount} CODING QUESTIONS`, body => {
    body.append(el('p', cohort.description || 'Structured DSA programme cohort curriculum.', 'dialog-copy'));
    const list = el('div', '', 'modal-list');
    const units = cohort.units || [];
    if (!units.length) {
      list.append(el('p', 'No curriculum units configured for this cohort.', 'tpo-empty-state'));
    } else {
      for (const unit of units) {
        const row = el('div', '', 'modal-row');
        const left = el('div');
        left.append(el('strong', unit.title));
        const right = el('div', '', 'modal-row-right');
        right.append(el('span', plural(unit.questionCount || 0, 'question'), 'ai-match-pill'));
        row.append(left, right);
        list.append(row);
      }
    }
    body.append(list);
  });
}

function openBranchCohortModal(branch) {
  const members = (state.data?.students || []).filter(s => `${s.branch || 'General'} · Sec ${s.section || 'A'}` === branch.name);
  openDialog(branch.name, `${plural(members.length, 'STUDENT')} · ${branch.readyPct}% AVG READINESS`, body => {
    body.append(el('p', `Total solves in ${RANGE_LABELS[state.range]}: ${branch.totalSolves}.`, 'dialog-copy'));
    const list = el('div', '', 'modal-list');
    if (!members.length) {
      list.append(el('p', 'No students assigned to this cohort.', 'tpo-empty-state'));
    } else {
      for (const s of members) {
        const row = el('div', '', 'modal-row');
        const left = el('div');
        left.append(el('strong', `${s.name} (${s.registrationNumber || 'No Reg#'})`), el('small', studentSummaryLine(s)));
        const right = el('div', '', 'modal-row-right');
        right.append(el('strong', `${s.readiness}%`));
        row.append(left, right);
        row.addEventListener('click', () => openStudentModal(s));
        list.append(row);
      }
    }
    body.append(list);
  });
}

function renderCohortsSubview(container) {
  const cohorts = state.data?.cohorts || [];
  const branches = state.data?.branches || [];
  const panel = buildSubviewShell('Cohorts & Curriculum', `Read-only curriculum and active student cohorts for ${state.collegeName} (${RANGE_LABELS[state.range]}).`);

  panel.append(el('h3', `Branch & Section Cohorts (${branches.length})`, 'subview-section'));
  const branchGrid = el('div', '', 'drives-grid');
  if (!branches.length) {
    branchGrid.append(el('p', 'No student branch cohorts found.', 'tpo-empty-state'));
  } else {
    for (const branch of branches) {
      const card = el('article', '', 'drive-card');
      const top = el('div', '', 'drive-top');
      const copy = el('div');
      copy.append(el('h3', branch.name), el('p', `${plural(branch.students, 'student')} · ${plural(branch.totalSolves, 'solve')} in range`));
      top.append(el('span', branch.name.charAt(0).toUpperCase(), 'drive-mark'), copy);
      const foot = el('div', '', 'drive-foot');
      foot.append(el('small', `${branch.readyPct}% avg readiness`));
      const btn = el('button', 'View Students →', 'tpo-detail-btn');
      btn.type = 'button';
      btn.addEventListener('click', () => openBranchCohortModal(branch));
      foot.append(btn);
      card.append(top, foot);
      branchGrid.append(card);
    }
  }
  panel.append(branchGrid);

  panel.append(el('h3', `Learning Cohorts (${cohorts.length})`, 'subview-section'));
  const grid = el('div', '', 'drives-grid');
  if (!cohorts.length) {
    grid.append(el('p', 'No learning cohorts available.', 'tpo-empty-state'));
  } else {
    for (const cohort of cohorts) {
      const card = el('article', '', 'drive-card');
      const top = el('div', '', 'drive-top');
      const copy = el('div');
      copy.append(el('h3', cohort.name), el('p', cohort.description || 'Curriculum roadmap and DSA practice tracks.'));
      top.append(el('span', (cohort.name || 'C').charAt(0).toUpperCase(), 'drive-mark'), copy);
      const foot = el('div', '', 'drive-foot');
      foot.append(el('small', `${plural(cohort.unitCount, 'unit')} · ${plural(cohort.questionCount, 'question')}`));
      const btn = el('button', 'View Curriculum →', 'tpo-detail-btn');
      btn.type = 'button';
      btn.addEventListener('click', () => openCohortCurriculumModal(cohort));
      foot.append(btn);
      card.append(top, foot);
      grid.append(card);
    }
  }
  panel.append(grid);
  container.append(panel);
}

function renderJobsSubview(container) {
  const events = state.data?.events || [];
  const careers = state.data?.careers || [];
  const total = state.data?.summary?.totalStudents || 0;
  const panel = buildSubviewShell('Career Tracks & Campus Events', 'Live eligibility computed against the AlgoPrix career catalog and published campus events.');

  if (events.length) {
    panel.append(el('h3', `Published Events (${events.length})`, 'subview-section'));
    const evGrid = el('div', '', 'drives-grid');
    for (const ev of events) {
      const card = el('article', '', 'drive-card');
      const top = el('div', '', 'drive-top');
      const copy = el('div');
      copy.append(el('h3', ev.title), el('p', formatDate(ev.startsAt)));
      top.append(el('span', ev.title.charAt(0).toUpperCase(), 'drive-mark'), copy);
      const foot = el('div', '', 'drive-foot');
      foot.append(el('small', 'Live MongoDB Event'));
      const btn = el('button', 'Details →', 'tpo-detail-btn');
      btn.type = 'button';
      btn.addEventListener('click', () => openCareerOrEventModal(ev, true));
      foot.append(btn);
      card.append(top, foot);
      evGrid.append(card);
    }
    panel.append(evGrid);
  }

  panel.append(el('h3', `Career Readiness Benchmarks (${careers.length})`, 'subview-section'));
  const grid = el('div', '', 'drives-grid');
  if (!careers.length) {
    grid.append(el('p', 'No career tracks configured.', 'tpo-empty-state'));
  } else {
    for (const track of careers) {
      const card = el('article', '', 'drive-card');
      const top = el('div', '', 'drive-top');
      const copy = el('div');
      copy.append(el('h3', track.title), el('p', track.description || 'Catalog role readiness benchmark.'));
      top.append(el('span', track.title.charAt(0).toUpperCase(), 'drive-mark'), copy);
      const foot = el('div', '', 'drive-foot');
      foot.append(el('small', `${track.eligibleCount}/${total} eligible · ${track.minReadiness}%+ min readiness`));
      const btn = el('button', 'Eligible Students →', 'tpo-detail-btn');
      btn.type = 'button';
      btn.addEventListener('click', () => openCareerOrEventModal(track, false));
      foot.append(btn);
      card.append(top, foot);
      grid.append(card);
    }
  }
  panel.append(grid);
  container.append(panel);
}

function renderAnalyticsSubview(container) {
  const skills = state.data?.skills || [];
  const branches = state.data?.branches || [];
  const days = state.data?.days || [];
  const panel = buildSubviewShell('Cohort & Topic Analytics', `Aggregated from actual student solves across ${RANGE_LABELS[state.range]}.`);

  const grid = el('div', '', 'analytics-grid');
  const branchBox = el('article', '', 'branch-box');
  branchBox.append(el('h3', `Branch & Cohort Readiness (${branches.length})`));
  if (!branches.length) {
    branchBox.append(el('p', 'No branch groups found.', 'tpo-empty-state'));
  } else {
    for (const b of branches) {
      const row = el('div', '', 'skill-row is-branch');
      row.append(
        el('span', `${b.name} (${plural(b.students, 'student')})`, 'skill-name'),
        buildSkillBar(b.readyPct),
        el('strong', `${b.readyPct}%`, 'skill-pct')
      );
      branchBox.append(row);
    }
  }

  const topicBox = el('article', '', 'branch-box');
  topicBox.append(el('h3', `Topic Share (${skills.length})`));
  if (!skills.length) {
    topicBox.append(el('p', 'No topic activity recorded in this window.', 'tpo-empty-state'));
  } else {
    for (const s of skills) {
      const row = el('div', '', 'skill-row is-branch');
      row.append(
        el('span', `${s.name} (${plural(s.count, 'solve')})`, 'skill-name'),
        buildSkillBar(s.pct),
        el('strong', `${s.pct}%`, 'skill-pct')
      );
      topicBox.append(row);
    }
  }
  grid.append(branchBox, topicBox);
  panel.append(grid);

  if (days.length) {
    const dayBox = el('article', '', 'branch-box subview-section');
    dayBox.append(el('h3', `Daily Activity Distribution (${plural(days.length, 'active day')})`));
    const maxDay = Math.max(1, ...days.map(([, c]) => c));
    for (const [day, count] of days.slice(-14).reverse()) {
      const row = el('div', '', 'skill-row is-branch');
      row.append(el('span', day, 'skill-name'), buildSkillBar(Math.round((count / maxDay) * 100)), el('strong', String(count), 'skill-pct'));
      dayBox.append(row);
    }
    panel.append(dayBox);
  }
  container.append(panel);
}

function csvCell(val) {
  return `"${String(val ?? '').replaceAll('"', '""')}"`;
}

function downloadCsv(filename, rows) {
  const csv = rows.map(r => r.map(csvCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderReportsSubview(container) {
  const summary = state.data?.summary || {};
  const students = state.data?.students || [];
  const skills = state.data?.skills || [];
  const panel = buildSubviewShell('Placement Reports & Live Exports', `Export real database metrics for ${state.collegeName} (${RANGE_LABELS[state.range]}).`);

  const stats = el('div', '', 'dialog-stat-row');
  [
    ['Total Students', String(summary.totalStudents || 0)],
    ['Placement Ready (70%+)', `${summary.placementReady || 0} students`],
    ['Range Solves Logged', String(summary.totalSolves || 0)],
    ['Average Readiness Score', `${summary.avgReadiness || 0}%`]
  ].forEach(([label, val]) => {
    const box = el('div', '', 'dialog-stat');
    box.append(el('small', label), el('strong', val));
    stats.append(box);
  });

  const actions = el('div', '', 'tpo-actions subview-section');
  const exportStudents = el('button', 'Download Student Readiness CSV', 'tpo-primary-btn');
  exportStudents.type = 'button';
  exportStudents.addEventListener('click', () => {
    downloadCsv(`algoprix-tpo-students-${state.range}.csv`, [
      ['Name', 'RegistrationNumber', 'Branch', 'Section', 'RangeSolves', 'TotalSolves', 'LessonsCompleted', 'ReadinessPct', 'TopTopic', 'Status', 'LastActiveAt'],
      ...students.map(s => [s.name, s.registrationNumber, s.branch, s.section, s.solved, s.totalSolved, s.lessonsCompleted, s.readiness, s.topTopic, s.status, s.lastActiveAt || ''])
    ]);
  });

  const exportTopics = el('button', 'Download Topic Summary CSV', 'tpo-detail-btn');
  exportTopics.type = 'button';
  exportTopics.addEventListener('click', () => {
    downloadCsv(`algoprix-tpo-topics-${state.range}.csv`, [
      ['Topic', 'Solves', 'ActiveStudents', 'SharePct'],
      ...skills.map(s => [s.name, s.count, s.studentsCount, s.pct])
    ]);
  });

  actions.append(exportStudents, exportTopics);
  panel.append(stats, actions);
  container.append(panel);
}

function renderAiSubview(container) {
  const panel = buildSubviewShell('AI Shortlist Workspace', 'Query your real student roster by topic strength, readiness percentage, name, or at-risk flag.');
  const form = el('form', '', 'ai-search-row');
  const input = el('input');
  input.type = 'search';
  input.placeholder = 'Try "70%+ Ready", "Graphs", "Arrays", or "At Risk"...';
  const go = el('button', '→', 'ai-go-btn');
  go.type = 'submit';
  const out = el('div', '', 'student-table');

  const run = q => {
    const matches = matchStudents(q);
    out.replaceChildren();
    if (!matches.length) {
      out.append(el('p', 'No students match that query.', 'tpo-empty-state'));
      return;
    }
    matches.forEach(s => out.append(createStudentRow(s)));
  };

  form.addEventListener('submit', e => { e.preventDefault(); run(input.value); });
  form.append(input, go);
  panel.append(form, out);
  container.append(panel);
  run('');
}

function renderSubview(tab) {
  const container = $('#tpo-subview');
  container.replaceChildren();
  const renderers = {
    students: renderStudentsSubview,
    cohorts: renderCohortsSubview,
    jobs: renderJobsSubview,
    analytics: renderAnalyticsSubview,
    reports: renderReportsSubview,
    ai: renderAiSubview
  };
  (renderers[tab] || renderStudentsSubview)(container);
}

function selectTab(tab) {
  const valid = ['dashboard', 'students', 'cohorts', 'jobs', 'analytics', 'reports', 'ai'];
  state.tab = valid.includes(tab) ? tab : 'dashboard';
  const side = document.querySelector('.gp-sidebar');
  if (side) {
    setCollegeNavigation(side, { collegeName: state.collegeName, activeTab: state.tab });
    side.classList.remove('gp-open');
    $('#tpo-menu')?.setAttribute('aria-expanded', 'false');
  }
  const overview = $('#tpo-overview');
  const subview = $('#tpo-subview');
  if (state.tab === 'dashboard') {
    overview.hidden = false;
    subview.hidden = true;
  } else {
    overview.hidden = true;
    subview.hidden = false;
    renderSubview(state.tab);
  }
  if (state.tab === 'dashboard' && location.hash) history.replaceState(null, '', '/college');
  else if (state.tab !== 'dashboard' && location.hash !== `#${state.tab}`) history.replaceState(null, '', `/college#${state.tab}`);
}

async function fetchDashboard(range) {
  if (state.cache[range]) return state.cache[range];
  const response = await fetch(`/api/platform/college/demo-dashboard?range=${encodeURIComponent(range)}`, {
    credentials: 'same-origin'
  });
  if (!response.ok) {
    const msg = await response.json().catch(() => ({}));
    throw new Error(msg.error || 'Unable to load live college analytics.');
  }
  const payload = await response.json();
  state.cache[range] = payload;
  return payload;
}

async function refreshRange(range) {
  state.range = range;
  state.data = await fetchDashboard(range);
  if (state.data.college?.name) state.collegeName = state.data.college.name;
  if (state.data.college?.code) state.collegeCode = state.data.college.code;

  const side = document.querySelector('.gp-sidebar');
  if (side) setCollegeNavigation(side, { collegeName: state.collegeName, activeTab: state.tab });

  renderDashboard();
  if (state.tab !== 'dashboard') renderSubview(state.tab);
}

const statusEl = $('#access');
async function init() {
  try {
    const authRes = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (!authRes.ok) throw new Error('Sign in with your college administrator account to continue.');
    const { user } = await authRes.json();
    if (user?.role !== 'tpo') throw new Error('This dashboard is available to college TPO accounts.');
    state.user = user;

    await refreshRange(state.range);

    const side = document.querySelector('.gp-sidebar');
    if (side) {
      side.addEventListener('click', event => {
        const navLink = event.target.closest('nav[aria-label="Main navigation"] a[data-nav-key]');
        if (navLink) {
          event.preventDefault();
          selectTab(navLink.dataset.navKey);
          return;
        }
        if (event.target.closest('.tpo-college-card')) {
          const summary = state.data?.summary || {};
          openDialog(state.collegeName, 'COLLEGE ADMIN WORKSPACE', body => {
            body.append(
              el('p', `Institution Code: ${state.collegeCode}`, 'dialog-copy'),
              el('p', `Live dataset active: ${plural(summary.totalStudents || 0, 'student')} (${summary.demoStudents || 0} seeded demo learners) and ${plural(summary.totalSolves || 0, 'solve')} in ${RANGE_LABELS[state.range]}.`, 'dialog-copy')
            );
            const jump = el('button', 'Browse Student Directory', 'tpo-primary-btn');
            jump.type = 'button';
            jump.addEventListener('click', () => { $('#tpo-dialog').close(); selectTab('students'); });
            body.append(jump);
          });
        }
      });
    }

    const uploadBtn = $('#tpo-upload-jd');
    uploadBtn.append(
      svgEl('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' },
        svgEl('path', { d: 'M10 13V4m0 0-3.5 3.5M10 4l3.5 3.5M4 14.5v1.2A1.3 1.3 0 0 0 5.3 17h9.4a1.3 1.3 0 0 0 1.3-1.3v-1.2', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      ),
      el('span', 'Upload JD')
    );
    uploadBtn.addEventListener('click', openUploadJdDialog);

    const account = el('button', (user.name || 'T').trim().charAt(0).toUpperCase(), 'gp-user-avatar');
    account.type = 'button';
    account.id = 'college-account';
    account.setAttribute('aria-label', 'Profile menu');
    $('.tpo-actions').append(account);
    setProfileMenu(account, user);

    $('#tpo-menu').addEventListener('click', () => {
      const s = document.querySelector('.gp-sidebar');
      if (!s) return;
      const open = s.classList.toggle('gp-open');
      $('#tpo-menu').setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', event => {
      const s = document.querySelector('.gp-sidebar');
      if (s?.classList.contains('gp-open') && !s.contains(event.target) && !event.target.closest('#tpo-menu')) {
        s.classList.remove('gp-open');
        $('#tpo-menu')?.setAttribute('aria-expanded', 'false');
      }
    });

    $('#tpo-range').addEventListener('change', async event => {
      const next = event.target.value;
      try {
        await refreshRange(next);
      } catch (err) {
        statusEl.hidden = false;
        statusEl.textContent = err.message;
      }
    });

    $('#tpo-ai-art').replaceChildren(buildAiArt());
    $('#tpo-ai-form').addEventListener('submit', event => {
      event.preventDefault();
      renderAiShortlistInline($('#tpo-ai-input').value);
    });
    $('#tpo-ai-chips').addEventListener('click', event => {
      const btn = event.target.closest('button[data-query]');
      if (!btn) return;
      $('#tpo-ai-input').value = btn.dataset.query;
      renderAiShortlistInline(btn.dataset.query);
    });

    $('#tpo-skills-details').addEventListener('click', () => selectTab('analytics'));
    $('#tpo-platforms-all').addEventListener('click', showTopicsAndDaysModal);
    $('#tpo-hiring-all').addEventListener('click', () => selectTab('jobs'));
    $('#tpo-dialog-close').addEventListener('click', () => $('#tpo-dialog').close());
    $('#tpo-dialog').addEventListener('click', event => {
      if (event.target === $('#tpo-dialog')) {
        const rect = $('#tpo-dialog').getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) $('#tpo-dialog').close();
      }
    });

    window.addEventListener('hashchange', () => selectTab(location.hash.slice(1) || 'dashboard'));

    selectTab(location.hash.slice(1) || 'dashboard');
    statusEl.hidden = true;
    $('#college-dashboard').hidden = false;
  } catch (error) {
    statusEl.hidden = false;
    statusEl.textContent = error.message;
  } finally {
    document.body.classList.add('session-ready');
  }
}

init();
