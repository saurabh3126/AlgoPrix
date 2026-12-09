const $ = (selector) => document.querySelector(selector);
import { algonixIcon, algonixCoin, setProfileMenu } from '/guest-programmes.js';
document.querySelectorAll('.brand-mark').forEach(n=>{const img=document.createElement('img');img.src='/algonix-logo.png?v=20261210';img.alt='';n.replaceChildren(img);});
document.querySelectorAll('.target').forEach(n=>n.replaceChildren(algonixIcon('target')));
document.querySelectorAll('.coin').forEach(n=>n.replaceChildren(algonixCoin()));
const modal = $('#modal');
const features = ['Learn', 'Practice', 'Pattern Vault', 'AI Mentor', 'Community', 'Career Hub', 'Projects', 'Interview Room', 'Events', 'Rewards', 'Profile', 'Help'];
function show(title, content) {
  $('#modal-title').textContent = title;
  $('#modal-body').replaceChildren(content);
  if (!modal.open) modal.showModal();
}
function paragraph(text) { const p = document.createElement('p'); p.textContent = text; return p; }
function feature(name) {
  const destinations = { 'AI Mentor': '/mentor', 'Community': '/community', 'Career Hub': '/career', 'Projects': '/projects', 'Interview Room': '/interviews', 'Events': '/events', 'Rewards': '/rewards', 'Profile': '/profile', 'Settings': '/profile', 'Help': '/help', 'More': '/help', 'Progress': '/learn', 'Streak': '/rewards' };
  if (destinations[name]) { location.href = destinations[name]; return; }
  if (name === 'Pattern Vault') { location.href = '/patterns'; return; }
  if (name === 'Practice') { location.href = '/practice/dsa'; return; }
  if (name === 'Learn') { location.href = '/learn'; return; }
  const box = document.createElement('div');
  if (name === 'Help') box.append(paragraph('Welcome to your AlgoPrix dashboard. Try Start recall for a concept check, Swipe now for pattern practice, or search for a feature. Sign in to save your learning progress and explore the other modules.'));
  else if (name === 'Practice') {
    box.append(paragraph('Your code playground is available for editing and saved drafts. Compiler execution setup is currently paused.'));
    const link = document.createElement('a'); link.href = '/playground'; link.className = 'primary'; link.textContent = 'Open playground'; box.append(link);
  } else box.append(paragraph(`${name} is coming next. This dashboard previews the experience; ${['Progress', 'Streak', 'Concepts', 'Rewards'].includes(name) ? 'tracking and rewards are not available yet' : 'this module is not connected yet'}.`));
  if (document.body.classList.contains('guest') && name !== 'Help') {
    box.append(paragraph('Start with DSA Foundations today. Create an account to save lesson progress and continue across devices.'));
    const signup = document.createElement('a'); signup.href = '/learn?signup=1'; signup.className = 'primary'; signup.textContent = 'Create your account'; box.append(signup);
  }
  show(name, box);
}
document.querySelectorAll('[data-feature]').forEach(button => button.addEventListener('click', () => feature(button.dataset.feature)));
$('#close-modal').addEventListener('click', () => modal.close());
modal.addEventListener('click', event => { if (event.target === modal) { const rect = modal.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) modal.close(); } });
$('#menu').addEventListener('click', () => { const open = $('#sidebar').classList.toggle('open'); $('#menu').setAttribute('aria-expanded', String(open)); });
document.addEventListener('click', event => { if (!event.target.closest('#sidebar, #menu') && $('#sidebar').classList.contains('open')) { $('#sidebar').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false'); } });
document.addEventListener('keydown', event => { if (event.key === 'Escape') { $('#sidebar').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false'); } if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); $('#search').focus(); } });
document.querySelector('[data-home]').addEventListener('click', () => { window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); $('#sidebar').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false'); });
function theme(light) { document.body.classList.toggle('light', light); const btn = $('#theme'); btn.setAttribute('aria-pressed', String(light)); btn.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme'); btn.children[0].textContent = light ? '☀' : '☾'; btn.children[1].textContent = light ? 'Light' : 'Dark'; }
try { theme(localStorage.getItem('algonix-theme') === 'light'); } catch { theme(false); }
$('#theme').addEventListener('click', () => { const light = !document.body.classList.contains('light'); theme(light); try { localStorage.setItem('algonix-theme', light ? 'light' : 'dark'); } catch {} });
$('#notifications').addEventListener('click', () => { location.href = '/notifications'; });
$('#profile').addEventListener('click', () => {
  if (document.body.classList.contains('guest')) location.href = '/learn?signin=1';
});
$('#intro').addEventListener('click', () => {
  const box = document.createElement('div'); box.append(paragraph('Learn the concept. Recognise the pattern. Practise with purpose. AlgoPrix brings your engineering journey into one place.'), paragraph('This first dashboard includes a quick recall exercise and pattern cards. DSA Foundations is available in Learn with saved account progress. Explore projects, community, interview practice, events, and role preparation from the sidebar.')); show('Built for deeper understanding', box);
});
$('#search-form').addEventListener('submit', event => {
  event.preventDefault(); const term = $('#search').value.trim().toLowerCase(); const box = document.createElement('div');
  const matches = features.filter(name => name.toLowerCase().includes(term));
  if (!matches.length) box.append(paragraph('No matching features. Try Learn, Practice, Patterns, or Events.'));
  matches.forEach(name => { const button = document.createElement('button'); button.className = 'search-result'; button.textContent = name + (name === 'Practice' ? ' · Playground available' : ' · Preview'); button.addEventListener('click', () => feature(name)); box.append(button); });
  show('Explore AlgoPrix', box);
});
const quotes = ['Practising many questions is useful, but practising the right questions is what builds real skill.', 'A concept you can explain simply is a concept you are beginning to own.', 'Small, consistent steps turn unfamiliar problems into familiar patterns.'];
document.querySelectorAll('[data-quote]').forEach(button => button.addEventListener('click', () => { $('#quote').textContent = quotes[Number(button.dataset.quote)]; document.querySelectorAll('[data-quote]').forEach(item => { item.classList.toggle('selected', item === button); item.setAttribute('aria-pressed', String(item === button)); }); }));
function quiz(title, question, options, correct, explanation, next) {
  const box = document.createElement('div'); box.append(paragraph(question)); const answers = document.createElement('div'); answers.className = 'answers'; const feedback = paragraph('Choose an answer. This exercise does not change saved progress.'); feedback.className = 'feedback'; feedback.setAttribute('role', 'status');
  options.forEach((text, index) => { const button = document.createElement('button'); button.className = 'answer'; button.textContent = text; button.addEventListener('click', () => { answers.querySelectorAll('button').forEach((item, i) => { item.disabled = true; if (i === correct) item.classList.add('correct'); }); if (index !== correct) button.classList.add('wrong'); feedback.textContent = `${index === correct ? 'Correct!' : 'Not quite.'} ${explanation}`; if (next) nextButton.hidden = false; }); answers.append(button); });
  const nextButton = document.createElement('button'); nextButton.className = 'primary'; nextButton.textContent = 'Next pattern'; nextButton.hidden = true; nextButton.addEventListener('click', next || (() => {})); box.append(answers, feedback, nextButton); show(title, box);
}
$('#recall').addEventListener('click', () => quiz('A quick recall · Binary search', 'You are searching a sorted array of 64 distinct values. After one comparison with the middle value, roughly how many candidates remain if it is not a match?', ['63 values', '32 values', '8 values'], 1, 'Binary search discards roughly half the remaining search space on each step.'));
const patterns = [
  ['Find a pair in a sorted array whose sum equals a target.', ['Two pointers', 'Breadth-first search', 'Topological sort'], 0, 'Move pointers inward from both ends, using the sum to decide which pointer moves.'],
  ['Find the maximum sum of any contiguous subarray of exactly k elements.', ['Binary search', 'Sliding window', 'Union-find'], 1, 'Slide a fixed-size window, adding the entering value and removing the leaving value.'],
  ['Find the shortest path in an unweighted graph.', ['Depth-first search', 'Sorting', 'Breadth-first search'], 2, 'Breadth-first search explores vertices in increasing distance from the starting vertex.']
];
let patternIndex = 0;
function pattern() { const item = patterns[patternIndex]; quiz(`Pattern practice · ${patternIndex + 1} of ${patterns.length}`, ...item, () => { patternIndex = (patternIndex + 1) % patterns.length; pattern(); }); }
$('#pattern').addEventListener('click', () => { patternIndex = 0; pattern(); });
// Personal content starts hidden in HTML, including while authentication is loading.
let loadingLearning = false;
function ensureProgressMeter(ring) {
  let meter = ring.querySelector('svg');
  if (!meter) {
    meter = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    meter.setAttribute('viewBox', '0 0 100 100');
    meter.setAttribute('aria-hidden', 'true');
    const track = document.createElementNS(meter.namespaceURI, 'circle');
    for (const [name, value] of Object.entries({ cx: 50, cy: 50, r: 40, fill: 'none', stroke: '#393f70', 'stroke-width': 10 })) track.setAttribute(name, value);
    const value = track.cloneNode();
    value.setAttribute('stroke', '#2de6c1');
    value.setAttribute('class', 'meter-value');
    meter.append(track, value);
    ring.prepend(meter);
  }
  return meter;
}

function applyGuestState() {
  document.body.classList.add('guest');
  $('#notifications').hidden = true;
  const streakHeading = document.querySelector('.teaser-streak .card-heading span');
  if (streakHeading) streakHeading.replaceChildren(createFlameSvg('mini'), document.createTextNode('Your streak'));
  document.querySelector('.teaser-streak h2').textContent = 'A little today. A stronger you tomorrow.';
  document.querySelector('.teaser-streak p').textContent = 'Make learning a daily habit. Start with your first lesson.';
  document.querySelector('.teaser-streak .primary').textContent = 'Start your journey';
  document.querySelector('.teaser-streak .primary').href = '/learn?signup=1';
  document.querySelector('.teaser-coins strong').textContent = 'AlgoCoins';
  document.querySelector('.teaser-coins small').textContent = 'Sign in to earn';
  document.querySelectorAll('.signup-link').forEach(link => { link.href = '/learn?signup=1'; });
  $('.learning').hidden = true;
  $('.guest-learning').hidden = false;
  $('#profile').textContent = 'Sign in';
  $('#profile').className = 'sign-in';
  $('#profile').setAttribute('aria-label', 'Sign in');
  setProfileMenu($('#profile'), null);
  const ring = document.querySelector('.progress-ring');
  document.querySelector('.learning-body h3').textContent = 'DSA Foundations';
  ring.querySelector('strong').textContent = '—';
  ring.dataset.completed = '0';
  const meter = ensureProgressMeter(ring);
  meter.querySelector('.meter-value').setAttribute('stroke-dasharray', '0 251.33');
  document.querySelector('.learning-body p').textContent = 'Sign in to track progress';
  document.querySelector('.learning-body button').textContent = 'Start learning';
}

async function loadLearning() {
  if (loadingLearning) return;
  loadingLearning = true;
  const description = document.querySelector('.learning-body p');
  const ring = document.querySelector('.progress-ring');
  const meter = ensureProgressMeter(ring);
  try {
    const [platformOutcome, progressOutcome] = await Promise.allSettled([
      fetch('/api/platform/me?summary=1'),
      fetch('/api/learn/progress')
    ]);
    let platformRes = platformOutcome.status === 'fulfilled' ? platformOutcome.value : null;
    const progressRes = progressOutcome.status === 'fulfilled' ? progressOutcome.value : null;
    let meData = null;
    let user = null;
    if (platformRes?.ok) {
      meData = await platformRes.json();
      user = meData.user;
    } else if (!platformRes || platformRes.status === 503) {
      const authRes = await fetch('/api/auth/me');
      if (authRes.ok) user = (await authRes.json()).user;
    }
    if (!user?.id) { applyGuestState(); return; }
    if (user.role === 'tpo') {
      location.replace('/college');
      return;
    }
    document.body.classList.remove('guest');
    document.querySelectorAll('.signup-link').forEach(link => { link.href = '/learn'; });
    $('#profile').textContent = user.name?.trim().slice(0, 1).toUpperCase() || user.email?.trim().slice(0, 1).toUpperCase() || 'A';
    $('#profile').className = 'avatar';
    $('#profile').setAttribute('aria-label', 'Profile');
    setProfileMenu($('#profile'), user);
    $('.guest-learning').hidden = true;
    $('.learning').hidden = false;
    if (meData) renderActivity(meData);
    if (!progressRes) { description.textContent = 'Progress temporarily unavailable'; return; }
    if (progressRes.status === 401) { applyGuestState(); return; }
    if (!progressRes.ok) throw new Error('unavailable');
    const data = await progressRes.json();
    ring.querySelector('strong').textContent = `${data.percent}%`;
    ring.dataset.completed = String(data.completed.length);
    meter.querySelector('.meter-value').setAttribute('stroke-dasharray', `${data.percent * 2.5133} 251.33`);
    description.textContent = `${data.completed.length} of ${data.total} lessons complete`;
    const button = document.querySelector('.learning-body button');
    button.textContent = data.percent === 100 ? 'Review lessons' : data.completed.length ? 'Resume' : 'Start learning';
    button.onclick = event => { event.stopImmediatePropagation(); location.href = `/learn${data.nextLesson ? '#' + data.nextLesson : ''}`; };
  } catch {
    if (document.body.classList.contains('guest')) applyGuestState();
    else description.textContent = 'Progress temporarily unavailable';
  }
  finally { document.body.classList.add('session-ready'); loadingLearning = false; }
}
loadLearning();
window.addEventListener('pageshow', event => { if (event.persisted) loadLearning(); });
// Revalidate on history restoration; switching apps must not reset the visible account.

function createFlameSvg(kind, fillRatio = 1) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 80 92');
  svg.setAttribute('aria-hidden', 'true');
  svg.className.baseVal = kind === 'main' ? 'streak-flame streak-flame-main' : 'streak-flame-mini';
  const p = kind === 'main' ? 'streak-main' : 'streak-mini';
  const level = Math.max(0, Math.min(1, fillRatio));
  const clipY = level <= 0 ? 96 : level >= 1 ? -10 : 83 - level * 76;
  const clipH = level <= 0 ? 0 : level >= 1 ? 115 : 100 - clipY;
  const bodyY = level >= 1 ? -10 : clipY + 1.8;
  const bodyH = level <= 0 ? 0 : level >= 1 ? 115 : 100 - bodyY;
  const wy0 = clipY.toFixed(1), wyPeak = (clipY - 3.6).toFixed(1), wyDip = (clipY + 3.6).toFixed(1), wyBot = (clipY + 6.5).toFixed(1);
  const outerPath = 'M40 7C46 19 50 30 48 41C53 38 57 34 59 30C64 40 66 49 66 58C66 74 54 83 40 83C26 83 14 74 14 58C14 48 17 38 21 31C22 36 25 39 27 42C28 28 33 16 40 7Z';
  svg.innerHTML = `<defs><radialGradient id="${p}-aura" cx="50%" cy="62%" r="50%"><stop offset="0%" stop-color="#ff8a1f" stop-opacity=".5"/><stop offset="55%" stop-color="#ff5100" stop-opacity=".18"/><stop offset="100%" stop-color="#ff5100" stop-opacity="0"/></radialGradient><linearGradient id="${p}-outer" x1=".45" y1="0" x2=".55" y2="1"><stop offset="0%" stop-color="#ffc938"/><stop offset=".35" stop-color="#ff7e12"/><stop offset=".78" stop-color="#eb3f00"/><stop offset="100%" stop-color="#9c1b00"/></linearGradient><linearGradient id="${p}-mid" x1=".5" y1="0" x2=".5" y2="1"><stop offset="0%" stop-color="#fff085"/><stop offset=".45" stop-color="#ffb11c"/><stop offset="100%" stop-color="#ff5e08"/></linearGradient><radialGradient id="${p}-core" cx="50%" cy="64%" r="54%"><stop offset="0%" stop-color="#ffffff"/><stop offset=".45" stop-color="#fff6b3"/><stop offset=".85" stop-color="#ffca38"/><stop offset="100%" stop-color="#ff8a14" stop-opacity=".85"/></radialGradient><filter id="${p}-glow" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="2.4"/></filter><clipPath id="${p}-shape"><path d="${outerPath}"/></clipPath><clipPath id="${p}-level"><rect x="-20" y="${bodyY.toFixed(1)}" width="120" height="${bodyH.toFixed(1)}"/></clipPath></defs><ellipse class="flame-aura" cx="40" cy="64" rx="34" ry="22" fill="url(#${p}-aura)"/><g class="flame-shell"><path class="flame-shell-outer" d="${outerPath}"/><path class="flame-shell-mid" d="M40 23C48 35 58 46 58 59C58 72 50 80 40 80C30 80 22 72 22 59C22 46 32 35 40 23Z"/><path class="flame-shell-core" d="M40 45C46 53 50 58 50 66C50 73 46 78 40 78C34 78 30 73 30 66C30 58 34 53 40 45Z"/></g><g class="flame-lit"><g clip-path="url(#${p}-level)"><path class="flame-outer" fill="url(#${p}-outer)" d="${outerPath}"/><path class="flame-mid-glow" fill="#ff9d24" opacity=".45" filter="url(#${p}-glow)" d="M40 22C48 34 59 46 59 59C59 72 50 80 40 80C30 80 21 72 21 59C21 46 32 34 40 22Z"/><path class="flame-mid" fill="url(#${p}-mid)" d="M40 23C48 35 58 46 58 59C58 72 50 80 40 80C30 80 22 72 22 59C22 46 32 35 40 23Z"/><path class="flame-core" fill="url(#${p}-core)" d="M40 45C46 53 50 58 50 66C50 73 46 78 40 78C34 78 30 73 30 66C30 58 34 53 40 45Z"/></g><g class="flame-wave-wrap" clip-path="url(#${p}-shape)"><path class="flame-wave-back" fill="#ff6a00" opacity=".88" d="M-80 ${wy0}Q-60 ${wyDip} -40 ${wy0}T0 ${wy0}T40 ${wy0}T80 ${wy0}T120 ${wy0}T160 ${wy0}T200 ${wy0}L200 ${wyBot}L-80 ${wyBot}Z"/><path class="flame-wave-front" fill="url(#${p}-mid)" stroke="#ffe680" stroke-width="1.8" d="M-80 ${wy0}Q-60 ${wyPeak} -40 ${wy0}T0 ${wy0}T40 ${wy0}T80 ${wy0}T120 ${wy0}T160 ${wy0}T200 ${wy0}L200 ${wyBot}L-80 ${wyBot}Z"/></g></g><g class="flame-embers" fill="#ffd966"><circle cx="23" cy="16" r="1.6" opacity=".8"/><circle cx="60" cy="21" r="1.3" opacity=".65"/><circle cx="49" cy="9" r="1.1" opacity=".5"/></g>`;
  return svg;
}

function renderActivity(data) {
  if (!data || document.body.classList.contains('guest')) return;
  const rawStreak = Number(data.streak) || 0;
  // Temporary UI preview fallback: simulate 1-day streak solved yesterday while recorded streak is 0.
  const streak = rawStreak > 0 ? rawStreak : 1;
  const hasStreak = streak > 0;
  const activeToday = rawStreak > 0 ? Boolean(data.streakActiveToday) : false;
  const now = new Date();
  const nextUtcMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const msLeft = Math.max(0, nextUtcMidnight - now.getTime());
  const hoursLeft = Math.max(1, Math.ceil(msLeft / 36e5));
  const fillLevel = !hasStreak ? 0 : activeToday ? 1 : Math.max(0.08, Math.min(1, msLeft / 86400000));
  const flameTitle = !rawStreak ? `Preview 1-day streak (solved yesterday) — ${hoursLeft}h of 24h left` : activeToday ? 'Streak active today (24h full)' : hasStreak ? `Complete a lesson before 00:00 UTC (${hoursLeft}h of 24h left) to keep your streak` : 'No active streak — complete a lesson today to light the flame';

  const streakLabel = document.querySelector('.teaser-streak .card-heading span');
  if (streakLabel) streakLabel.replaceChildren(createFlameSvg('mini', 1), document.createTextNode('Your streak'));

  const title = document.querySelector('.teaser-streak h2');
  const count = document.createElement('span');
  count.className = 'streak-count';
  count.textContent = `${streak} ${streak === 1 ? 'active day' : 'active days'}`;
  const mainFlame = createFlameSvg('main', fillLevel);
  mainFlame.classList.toggle('is-empty', !hasStreak);
  mainFlame.classList.toggle('is-full', hasStreak && fillLevel >= 0.99);
  mainFlame.classList.toggle('is-draining', hasStreak && fillLevel < 0.99);
  mainFlame.title = flameTitle;
  title.replaceChildren(count, mainFlame);

  const statusLine = !rawStreak ? `Preview solved yesterday · ${hoursLeft}h left today · UTC` : activeToday ? 'Active today · Recorded milestone streak · UTC' : hasStreak ? `Active streak · ${hoursLeft}h left today · UTC` : data.lastActivityAt ? `Last activity ${new Date(data.lastActivityAt).toISOString().slice(0, 10)} · UTC` : 'Your recorded milestone streak · UTC';
  document.querySelector('.teaser-streak p').textContent = statusLine;
  document.querySelector('.teaser-streak .primary').textContent = 'View activity';
  document.querySelector('.teaser-streak .primary').href = '/rewards';
  document.querySelector('.teaser-coins strong').textContent = data.coins + ' AlgoCoins';
  document.querySelector('.teaser-coins small').textContent = 'Earned from milestones';
  document.querySelector('#notifications').hidden = false;
  document.querySelector('.notification-dot').hidden = !data.notifications.some(item => !item.read);
}
// Reusable, dependency-free AlgoPrix hero illustration.
function mountRobotHero(target) {
 if (!target) return;
 target.setAttribute('viewBox','35 15 455 330');
 target.setAttribute('aria-label','AlgoPrix robot with glowing headphones learning at a laptop, surrounded by learning icons');
 target.innerHTML = `<defs>
<radialGradient id="hr-aura"><stop stop-color="#13eacb" stop-opacity=".32"/><stop offset="1" stop-color="#13eacb" stop-opacity="0"/></radialGradient>
<linearGradient id="hr-shell" x1=".1" y1="0" x2=".9" y2="1"><stop stop-color="#fff"/><stop offset=".24" stop-color="#e4f3ff"/><stop offset=".48" stop-color="#92b6d2"/><stop offset=".7" stop-color="#48647e"/><stop offset="1" stop-color="#142b42"/></linearGradient>
<linearGradient id="hr-edge"><stop stop-color="#183349"/><stop offset=".4" stop-color="#7fa9c7"/><stop offset=".55" stop-color="#dafaff"/><stop offset="1" stop-color="#24516b"/></linearGradient>
<radialGradient id="hr-glass" cx=".35" cy=".1" r=".95"><stop stop-color="#294858"/><stop offset=".45" stop-color="#081d2b"/><stop offset="1" stop-color="#01070f"/></radialGradient>
<linearGradient id="hr-laptop" x2=".8" y2="1"><stop stop-color="#42637a"/><stop offset=".08" stop-color="#1c3448"/><stop offset=".8" stop-color="#07141f"/><stop offset="1" stop-color="#294c5e"/></linearGradient>
<linearGradient id="hr-shine" x2=".4" y2="1"><stop stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="hr-glow"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="hr-shadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="6" dy="12" stdDeviation="9" flood-color="#000b16" flood-opacity=".7"/></filter>
</defs>
<g fill="#062d35" fill-opacity=".6" stroke="#28c7b5" stroke-opacity=".5">
<rect x="77" y="107" width="80" height="67" rx="9" transform="rotate(-9 117 140)"/>
<rect x="383" y="69" width="57" height="48" rx="8" transform="rotate(-8 412 93)"/>
<rect x="394" y="149" width="77" height="73" rx="9" transform="rotate(-6 432 185)"/>
<rect x="398" y="263" width="48" height="36" rx="8"/>
</g>
<g fill="none" stroke="#32e9cf" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
<path d="m103 127-10 12 10 9m28-25 11 10-10 12m-12-24-7 26"/>
<path d="m395 85 19-9 19 8-19 9Zm6 7v9l13 5 13-7v-9m8-5v14"/>
<path d="m407 183 12-11 13 4 22-23"/>
<path d="m409 277 13-6 14 6-14 7Zm4 7v7l9 3 9-4v-7"/>
</g><g fill="#21ddc3"><path d="M408 191h8v20h-8zm13-8h8v28h-8zm13-2h8v30h-8zm13-14h8v44h-8z"/></g>
<path d="M155 197C42 218 50 263 192 282M358 223C500 235 490 295 333 310" fill="none" stroke="#28ffda" stroke-width="7" opacity=".35" filter="url(#hr-glow)"/>
<path d="M155 197C42 218 50 263 192 282M358 223C500 235 490 295 333 310" fill="none" stroke="#8bffe9" stroke-width="1.8" opacity=".85"/>
<ellipse cx="285" cy="208" rx="208" ry="150" fill="url(#hr-aura)"/>
<ellipse cx="281" cy="326" rx="157" ry="19" fill="#020b12" opacity=".7"/>
<ellipse cx="275" cy="310" rx="178" ry="30" fill="none" stroke="#19bda9" opacity=".35"/>
<path d="M117 292C25 232 174 179 344 203S477 283 391 303" fill="none" stroke="#45ffe1" stroke-width="2" opacity=".45"/>
<g class="hero-robot-body" filter="url(#hr-shadow)">
<path d="M254 204C227 211 224 245 229 270Q230 299 265 305L329 300Q353 282 354 251C355 218 330 202 306 201Z" fill="url(#hr-shell)" stroke="#739eb8"/>
<ellipse cx="286" cy="211" rx="34" ry="13" fill="#0a2334"/><path d="M268 192v18q20 13 37-2v-20" fill="url(#hr-edge)"/>
<path d="M220 225Q190 220 186 252L202 282 222 275 216 253" fill="url(#hr-shell)" stroke="#5d879e" stroke-width="2"/>
<path d="M337 219C362 216 378 239 378 259C379 282 362 295 342 291L310 281 315 260 349 268Q358 268 355 257L342 242Z" fill="url(#hr-shell)" stroke="#7299b4" stroke-width="2"/>
<ellipse cx="365" cy="251" rx="12" ry="15" fill="url(#hr-edge)"/><ellipse cx="365" cy="251" rx="7" ry="9" fill="#153e50"/>
<path d="M235 252Q276 237 324 251L327 287 237 289Z" fill="#213e52"/><path d="M269 259l11-20 12 20m-18-6h13" fill="none" stroke="#35efca" stroke-width="3"/>
<g transform="rotate(-7 285 140)">
<ellipse cx="211" cy="145" rx="15" ry="30" fill="url(#hr-edge)"/><ellipse cx="209" cy="145" rx="7" ry="21" fill="#1ddbcf"/>
<path d="M215 111C218 81 247 67 285 68C329 66 355 83 359 116L357 155C354 186 331 202 285 204C241 205 217 190 213 165Q208 137 215 111Z" fill="url(#hr-shell)" stroke="#9acbdc" stroke-width="2"/>
<path d="M224 119C227 101 247 92 277 92C308 91 329 99 332 118L330 150C327 173 307 181 275 182C243 183 224 174 222 155Q219 136 224 119Z" fill="url(#hr-glass)" stroke="#35556b" stroke-width="4"/>
<path d="M239 112Q278 95 324 109L305 120Q265 114 238 137Z" fill="url(#hr-shine)" opacity=".6"/>
<g fill="none" stroke="#53ffef" stroke-width="9" stroke-linecap="round"><path d="M249 145q10-22 21 0m29 0q10-22 21 0" filter="url(#hr-glow)"/><path d="M249 145q10-22 21 0m29 0q10-22 21 0" stroke-width="6"/></g>
<path d="M277 160q10 8 19-1" fill="none" stroke="#35d6d5" stroke-width="2.5" stroke-linecap="round"/>
<ellipse cx="354" cy="138" rx="22" ry="37" fill="url(#hr-edge)"/><ellipse cx="358" cy="138" rx="14" ry="27" fill="#0b4055" stroke="#5afff0" stroke-width="3"/><ellipse cx="360" cy="138" rx="6" ry="15" fill="#36d5da"/>
<path d="M214 120Q211 52 281 49Q346 46 359 109" fill="none" stroke="#132a3c" stroke-width="13"/><path d="M215 105Q225 51 281 51Q333 47 351 87" fill="none" stroke="#b9edfa" stroke-width="3"/>
<rect x="261" y="40" width="43" height="17" rx="8" fill="url(#hr-edge)" transform="rotate(-5 281 49)"/>
<path d="M229 95Q247 72 283 74" fill="none" stroke="#fff" stroke-width="3" opacity=".65"/>
</g>
<path d="M321 264Q307 252 294 260L284 273Q283 279 289 280L302 271 291 286Q289 292 296 293L310 280Q305 295 314 294L329 283Z" fill="url(#hr-shell)" stroke="#9abed0" stroke-width="1.5"/>
</g>
<g filter="url(#hr-shadow)">
<path d="M157 309 288 300 341 313 178 325 125 319Z" fill="url(#hr-edge)" stroke="#6494a8"/>
<path d="M125 319 178 325 341 313 339 318 178 330 126 324Z" fill="#0a2231" stroke="#3e6174"/>
<path d="M181 316 287 308 310 313 204 321Z" fill="#102939"/><path d="m208 316 74-5" stroke="#6a92a2" opacity=".5"/>
<path d="M135 232Q132 224 141 223L269 214Q278 213 280 223L296 298Q298 305 289 306L164 315Q156 316 154 308Z" fill="url(#hr-laptop)" stroke="#86b9c9" stroke-width="1.8"/>
<path d="M142 228 270 219" stroke="#c9f9ff" opacity=".45"/>
<path d="M198 282l12-26 19 24m-25-7 19 4" fill="none" stroke="#32ebcb" stroke-width="3.5" stroke-linejoin="round"/>
</g>`;
}
mountRobotHero(document.querySelector('.hero .robot'));
const realisticRobot = new Image();
realisticRobot.className = 'robot robot-render';
realisticRobot.alt = 'Realistic AlgoPrix robot with teal headphones working on a laptop';
realisticRobot.width = 1536; realisticRobot.height = 1024;
realisticRobot.fetchPriority = 'high';
realisticRobot.decoding = 'async';
realisticRobot.onload = () => document.querySelector('.hero .robot')?.replaceWith(realisticRobot);
realisticRobot.src = '/robot-realistic.png';
const robotHero = document.querySelector('.hero');
if (robotHero && !robotHero.querySelector('.robot-orbits')) {
  const orbit = document.createElement('div');
  orbit.className = 'robot-orbits';
  orbit.setAttribute('aria-hidden', 'true');
  const paths = [
    '<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 26"/>',
    '<path d="m2 9 10-5 10 5-10 5Zm4 3v6l6 3 6-3v-6m4-3v9"/>',
    '<path d="M4 20v-6m6 6V10m6 10V6m6 14V2M3 10l6-5 6 1 7-5"/>',
    '<path d="m12 2 10 6-10 6L2 8Zm-10 11 10 6 10-6M2 18l10 6 10-6"/>'
  ];
  paths.forEach((path, i) => {
    const icon = document.createElement('span');
    icon.className = 'robot-orbit-icon robot-orbit-' + i;
    icon.innerHTML = '<svg viewBox="0 0 26 28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
    orbit.append(icon);
  });
  robotHero.append(orbit);
}
