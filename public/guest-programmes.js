export function algonixIcon(name) {
 const paths={brand:'M3 27 16 3l14 24M9 19l13 5',code:'m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 26',layers:'m12 2 10 6-10 6L2 8Zm-10 11 10 6 10-6M2 18l10 6 10-6',bell:'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0',profile:'M20 21a8 8 0 0 0-16 0M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',logout:'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9',check:'m5 12 4 4L20 5',star:'m12 2 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z',target:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5L23 1m-6 0v6h6',book:'M12 5v17M2 4q5-2 10 1 5-3 10-1v16q-5-2-10 2-5-4-10-2Z'};
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',name==='brand'?'0 0 33 32':['bell','profile','logout'].includes(name)?'0 0 24 24':'0 0 26 28');svg.setAttribute('aria-hidden','true');svg.setAttribute('width','24');svg.setAttribute('height','24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width',name==='brand'?'3.2':'1.8');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',paths[name]||paths.code);svg.append(p);return svg;
}
let coinSeq=0;
export function algonixCoin() {
 const id='algocoin-'+(++coinSeq);
 return svgEl('svg',{viewBox:'0 0 40 40',width:'38',height:'38','aria-hidden':'true',class:'algocoin-svg'},
  svgEl('defs',{},
   svgEl('linearGradient',{id:id+'-rim',x1:'0',y1:'0',x2:'1',y2:'1'},
    svgEl('stop',{offset:'0%','stop-color':'#fff1a8'}),
    svgEl('stop',{offset:'45%','stop-color':'#f6bd27'}),
    svgEl('stop',{offset:'100%','stop-color':'#9c5605'})),
   svgEl('radialGradient',{id:id+'-face',cx:'38%',cy:'32%',r:'68%'},
    svgEl('stop',{offset:'0%','stop-color':'#ffe46b'}),
    svgEl('stop',{offset:'58%','stop-color':'#df9010'}),
    svgEl('stop',{offset:'100%','stop-color':'#944c03'}))),
  svgEl('circle',{cx:'20',cy:'20',r:'18.5',fill:'url(#'+id+'-rim)',stroke:'#ffe985','stroke-width':'1'}),
  svgEl('circle',{cx:'20',cy:'20',r:'14.6',fill:'url(#'+id+'-face)',stroke:'#ffd24d','stroke-opacity':'.7','stroke-width':'1'}),
  svgEl('path',{d:'M8.5 14A14 14 0 0 1 26.5 8.2',fill:'none',stroke:'#ffffff','stroke-opacity':'.42','stroke-width':'1.5','stroke-linecap':'round'}),
  svgEl('path',{d:'M13.5 28.5 20 12.5l6.5 16M15.8 23.6l8.6-2.2',fill:'none',stroke:'#6d3903','stroke-opacity':'.55','stroke-width':'3.2','stroke-linecap':'round','stroke-linejoin':'round'}),
  svgEl('path',{d:'M13.5 27.5 20 11.5l6.5 16',fill:'none',stroke:'#fff9d6','stroke-width':'3','stroke-linecap':'round','stroke-linejoin':'round'}),
  svgEl('path',{d:'M15.8 22.6l8.6-2.2',fill:'none',stroke:'#66f7d8','stroke-width':'2.4','stroke-linecap':'round'})
 );
}
export function solveProblemUrl(problemId, { cohortId = '', from = '' } = {}) {
 const q = new URLSearchParams({ problem: problemId });
 if (cohortId) q.set('cohort', cohortId);
 if (from) q.set('from', from);
 return '/playground?' + q.toString();
}
/**
 * Attach or update a signed-in dropdown menu (Profile + Sign out) on a top-right avatar button.
 */
export function setProfileMenu(trigger, user) {
 if (!trigger) return;
 let wrap = trigger.closest('.profile-menu-wrap');
 if (!wrap) {
  wrap = node('div', null, 'profile-menu-wrap');
  trigger.replaceWith(wrap);
  wrap.append(trigger);
 }
 let menu = wrap.querySelector('.profile-menu');
 if (!user) {
  if (menu) menu.hidden = true;
  trigger.removeAttribute('aria-haspopup');
  trigger.removeAttribute('aria-expanded');
  trigger.removeAttribute('aria-controls');
  delete trigger.dataset.profileMenuReady;
  return;
 }
 if (!menu) {
  menu = node('div', null, 'profile-menu');
  menu.id = trigger.id ? trigger.id + '-menu' : 'gp-profile-menu';
  menu.setAttribute('role', 'menu');
  menu.hidden = true;
  const header = node('div', null, 'profile-menu-head');
  const displayName = node('strong', null, 'profile-menu-name');
  const displayEmail = node('span', null, 'profile-menu-email');
  header.append(displayName, displayEmail);
  const profileLink = link('', '/profile', 'profile-menu-item');
  profileLink.setAttribute('role', 'menuitem');
  profileLink.append(algonixIcon('profile'), node('span', 'Profile'));
  const signOutBtn = node('button', null, 'profile-menu-item profile-menu-logout');
  signOutBtn.type = 'button';
  signOutBtn.setAttribute('role', 'menuitem');
  const signOutText = node('span', 'Sign out');
  signOutBtn.append(algonixIcon('logout'), signOutText);
  signOutBtn.addEventListener('click', async () => {
   signOutBtn.disabled = true;
   signOutText.textContent = 'Signing out…';
   try {
    const session = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (session.status === 401) { try { localStorage.removeItem('algoprix-home-cache'); } catch {} location.replace('/'); return; }
    const identity = await session.json();
    const response = await fetch('/api/auth/logout', {
     method: 'POST',
     credentials: 'same-origin',
     headers: { 'X-CSRF-Token': identity.csrfToken }
    });
    if (!response.ok) {
     const detail = await response.json().catch(() => ({}));
     throw new Error(detail.error || 'Could not sign out.');
    }
    try { localStorage.removeItem('algoprix-home-cache'); } catch {}
    location.replace('/');
   } catch (error) {
    signOutBtn.disabled = false;
    signOutText.textContent = 'Sign out';
    signOutBtn.title = error.message;
    alert(error.message);
   }
  });
  menu.append(header, node('div', null, 'profile-menu-sep'), profileLink, signOutBtn);
  wrap.append(menu);
  const setOpen = open => {
   menu.hidden = !open;
   trigger.setAttribute('aria-expanded', String(open));
  };
  trigger.addEventListener('click', event => {
   if (!trigger.dataset.profileMenuReady) return;
   event.stopImmediatePropagation();
   setOpen(menu.hidden);
  });
  document.addEventListener('click', event => {
   if (!menu.hidden && !wrap.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
   if (event.key === 'Escape' && !menu.hidden) {
    const wasInside = wrap.contains(document.activeElement);
    setOpen(false);
    if (wasInside) trigger.focus();
   }
  });
  menu.addEventListener('keydown', event => {
   const items = [...menu.querySelectorAll('[role="menuitem"]')].filter(item => !item.hidden);
   const idx = items.indexOf(document.activeElement);
   if (event.key === 'ArrowDown') { event.preventDefault(); items[(idx + 1) % items.length]?.focus(); }
   else if (event.key === 'ArrowUp') { event.preventDefault(); items[(idx - 1 + items.length) % items.length]?.focus(); }
  });
 }
 menu.querySelector('.profile-menu-name').textContent = user.name?.trim() || 'AlgoPrix Learner';
 menu.querySelector('a[href="/profile"]').hidden = user.role === 'tpo';
 const emailEl = menu.querySelector('.profile-menu-email');
 const emailText = user.email || '';
 emailEl.textContent = emailText;
 emailEl.hidden = !emailText;
 menu.hidden = true;
 trigger.dataset.profileMenuReady = '1';
 trigger.setAttribute('aria-haspopup', 'menu');
 trigger.setAttribute('aria-expanded', 'false');
 trigger.setAttribute('aria-controls', menu.id);
}

const programmes = [
 {name:'Basic',badge:'Beginner',symbol:'</>',subtitle:'Build your foundations.',color:'gp-theme-mint',groups:[['DSA Training','DSA Fundamentals','Core Problem-Solving Techniques','Guided Coding Practice','Assignments & Assessments'],['Soft Skills','Communication & Spoken English','Confidence Building','Public Speaking','Presentations & Group Discussions']]},
 {name:'Intermediate',badge:'Intermediate',symbol:'</>',subtitle:'Become an independent problem solver.',color:'gp-theme-blue',groups:[['DSA Training','Intermediate Problem Solving','Pattern Recognition & Application','Independent Coding Practice','Optimisation Techniques','Introduction to Competitive Programming'],['Soft Skills','Effective Communication','Structured Speaking','Technical Explanation','Presentations & Group Discussions']]},
 {name:'Advanced',badge:'Advanced',symbol:'⌘',subtitle:'Prepare for competitive programming and system design.',color:'gp-theme-purple',groups:[['DSA & Competitive Programming','Advanced Problem Solving','Competitive Programming Training','Complex Coding Challenges','Timed Coding Contests','Advanced Techniques & Optimisation'],['System Design','High-Level Design (HLD)','System Architecture Fundamentals','Common System Design Problems'],['Soft Skills','Advanced Communication','Technical Presentations','Group Discussions','Interview Communication']]},
 {name:'Expert',badge:'Expert',symbol:'★',subtitle:'Train for high-level competitive programming and software design.',color:'gp-theme-gold',groups:[['Competitive Programming','Contest-Focused Training','Complex Problem-Solving Techniques','Advanced Tricks & Tactics','High-Difficulty Coding Contests','Contest Strategy & Performance Analysis'],['System Design','Low-Level Design (LLD)','Object-Oriented Design','Design Patterns','Class & Component Design','Practical Design Problems'],['Soft Skills','Advanced Technical Communication','Explaining Complex Solutions','Technical Discussions & Presentations']]}
];
function node(tag, text, cls) { const n=document.createElement(tag); if(text)n.textContent=text; if(cls)n.className=cls; return n; }
function link(text,href,cls) { const a=node('a',text,cls);a.href=href;return a; }

const overviewMeta = {
 Basic: {
  levelNum: 1,
  tag: 'BASIC PROGRAMME',
  lead: 'Build your ',
  accent: 'foundations.',
  desc: 'Get comfortable with the essentials — DSA fundamentals and the confidence to solve problems on your own.',
  tracks: [
   { icon: '</>', title: 'DSA Training', sub: 'with Guided Practice' },
   { icon: '◎', title: 'Soft Skills', sub: 'for Real-World Impact' }
  ],
  specials: [
   'Learn DSA the right way, from the ground up',
   'Build confidence in problem-solving',
   'Start your journey towards better opportunities'
  ],
  journey: [
   ['Understand', 'Learn the basics with clear explanations.'],
   ['Learn to Apply', 'Solve guided problems with confidence.'],
   ['Practise Independently', 'Tackle problems on your own.'],
   ['Show What You Know', 'Complete unit tasks and assessments.']
  ],
  benefits: [
   'Structured unit curriculum',
   'Guided practice questions',
   'Assignments & assessments',
   'Soft-skills activities',
   'Hints & complexity notes'
  ],
  destination: 'Build a strong foundation in DSA and communication — the perfect launchpad for higher programmes.',
  nextName: 'Intermediate',
  nextCopy: 'Go deeper into pattern recognition and independent problem-solving.'
 },
 Intermediate: {
  levelNum: 2,
  tag: 'INTERMEDIATE PROGRAMME',
  lead: 'Become an ',
  accent: 'independent solver.',
  desc: 'Bridge core fundamentals to repeatable patterns, independent coding practice, and clean runtime optimisation.',
  tracks: [
   { icon: '</>', title: 'DSA Training', sub: 'with Pattern Application' },
   { icon: '◎', title: 'Soft Skills', sub: 'for Structured Speaking' }
  ],
  specials: [
   'Turn fundamentals into repeatable patterns',
   'Optimise brute-force ideas into clean solutions',
   'Explain your reasoning clearly in technical reviews'
  ],
  journey: [
   ['Recognise Patterns', 'Map new challenges to proven DSA templates.'],
   ['Solve Independently', 'Implement working solutions without scaffolding.'],
   ['Optimise Complexity', 'Improve runtime and memory step by step.'],
   ['Introduce Contests', 'Build speed with timed problem-solving habits.']
  ],
  benefits: [
   'Pattern-driven unit roadmap',
   'Independent coding challenges',
   'Optimisation drills & reviews',
   'Technical speaking exercises',
   'Time & space guidance'
  ],
  destination: 'Transition from guided exercises to solving unseen interview and contest problems independently.',
  nextName: 'Advanced',
  nextCopy: 'Step up to timed coding contests and high-level system design.'
 },
 Advanced: {
  levelNum: 3,
  tag: 'ADVANCED PROGRAMME',
  lead: 'Prepare for ',
  accent: 'contests & design.',
  desc: 'Sharpen algorithmic depth for competitive programming while mastering high-level system architecture.',
  tracks: [
   { icon: '</>', title: 'DSA & CP', sub: 'with Timed Contests' },
   { icon: '⌘', title: 'System Design', sub: 'High-Level Architecture' },
   { icon: '◎', title: 'Soft Skills', sub: 'Technical Presentations' }
  ],
  specials: [
   'Master complex algorithms under contest pressure',
   'Architect scalable high-level backend systems',
   'Communicate design trade-offs in group reviews'
  ],
  journey: [
   ['Deepen Algorithms', 'Tackle multi-concept graph, DP, and tree problems.'],
   ['Architect HLD', 'Design scalable services, caches, and data flows.'],
   ['Race the Clock', 'Practise speed and accuracy in timed contests.'],
   ['Defend Designs', 'Present architectures and justify trade-offs.']
  ],
  benefits: [
   'Competitive coding curriculum',
   'High-level design modules',
   'Timed contest simulations',
   'System architecture drills',
   'Structured trade-off guides'
  ],
  destination: 'Gain competitive speed alongside real-world system architecture fluency for senior technical tracks.',
  nextName: 'Expert',
  nextCopy: 'Train at expert difficulty with low-level design and contest strategy.'
 },
 Expert: {
  levelNum: 4,
  tag: 'EXPERT PROGRAMME',
  lead: 'Train at ',
  accent: 'expert mastery.',
  desc: 'Push into high-difficulty competitive programming, clean low-level OOP design, and executive technical communication.',
  tracks: [
   { icon: '★', title: 'Competitive CP', sub: 'High-Difficulty Rounds' },
   { icon: '⌘', title: 'System Design', sub: 'LLD & Design Patterns' },
   { icon: '◎', title: 'Soft Skills', sub: 'Complex Explanations' }
  ],
  specials: [
   'Solve high-difficulty contest problems strategically',
   'Design extensible classes with proven LLD patterns',
   'Explain deep architectures with crystal clarity'
  ],
  journey: [
   ['Master Tactics', 'Apply advanced tricks for tough contest bottlenecks.'],
   ['Design Classes', 'Model clean objects, interfaces, and patterns.'],
   ['Analyse Rounds', 'Audit contest performance and close weak spots.'],
   ['Lead Briefings', 'Present complex solutions with full authority.']
  ],
  benefits: [
   'High-difficulty contest track',
   'Low-level design workshops',
   'Design pattern blueprints',
   'Post-contest analysis guides',
   'Executive tech briefings'
  ],
  destination: 'Complete the full AlgoPrix progression path with championship-grade problem solving and software design.',
  nextName: 'Basic',
  nextCopy: 'All four levels unlocked — revisit foundational modules anytime.'
 }
};

function ovPalette(colorClass) {
 switch (colorClass) {
  case 'gp-theme-blue': return { accent: '#56cdff', accent2: '#3d8bff', deep: '#0e2852', glow: '#2b7fff' };
  case 'gp-theme-purple': return { accent: '#c290ff', accent2: '#8a6cff', deep: '#24144a', glow: '#935cff' };
  case 'gp-theme-gold': return { accent: '#f8d76b', accent2: '#f0a63b', deep: '#2f210d', glow: '#d99626' };
  default: return { accent: '#42f4cf', accent2: '#4e8dff', deep: '#0c2944', glow: '#22d9bd' };
 }
}

function buildOverviewHeroArt(p) {
 const pal = ovPalette(p.color);
 const id = 'ov-' + p.name.toLowerCase();
 const defs = svgEl('defs', {},
  svgEl('radialGradient', { id: id + '-halo', cx: '50%', cy: '48%', r: '48%' },
   svgEl('stop', { offset: '0%', 'stop-color': pal.accent, 'stop-opacity': '0.32' }),
   svgEl('stop', { offset: '55%', 'stop-color': pal.glow, 'stop-opacity': '0.12' }),
   svgEl('stop', { offset: '100%', 'stop-color': '#050d22', 'stop-opacity': '0' })),
  svgEl('linearGradient', { id: id + '-body', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
   svgEl('stop', { offset: '0%', 'stop-color': '#5575ff' }),
   svgEl('stop', { offset: '55%', 'stop-color': pal.accent2 }),
   svgEl('stop', { offset: '100%', 'stop-color': pal.deep })),
  svgEl('linearGradient', { id: id + '-ped', x1: '0%', y1: '0%', x2: '100%', y2: '0%' },
   svgEl('stop', { offset: '0%', 'stop-color': '#0d263e' }),
   svgEl('stop', { offset: '50%', 'stop-color': pal.accent, 'stop-opacity': '0.55' }),
   svgEl('stop', { offset: '100%', 'stop-color': '#0b1838' }))
 );
 let centerpiece;
 if (p.name === 'Basic') {
  centerpiece = svgEl('g', {},
   svgEl('polygon', { points: '132,74 242,60 226,154 118,162', fill: '#12214b', stroke: pal.accent, 'stroke-width': '2.5' }),
   svgEl('polygon', { points: '138,81 234,68 220,147 125,154', fill: '#0b193d' }),
   svgEl('path', { d: 'M165 134 L182 88 L196 132 M171 118 L190 116', fill: 'none', stroke: pal.accent, 'stroke-width': '5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
   svgEl('polygon', { points: '118,162 226,154 252,182 140,192', fill: 'url(#' + id + '-body)', stroke: '#8cb3ff', 'stroke-width': '1.2' }),
   svgEl('polygon', { points: '132,166 218,159 232,174 146,181', fill: '#0f1f4a', opacity: '0.75' })
  );
 } else if (p.name === 'Intermediate') {
  centerpiece = svgEl('g', {},
   svgEl('rect', { x: '112', y: '146', width: '44', height: '38', rx: '6', fill: '#142956', stroke: pal.accent, 'stroke-width': '2' }),
   svgEl('rect', { x: '158', y: '116', width: '44', height: '68', rx: '6', fill: '#163268', stroke: pal.accent, 'stroke-width': '2' }),
   svgEl('rect', { x: '204', y: '82', width: '44', height: '102', rx: '6', fill: 'url(#' + id + '-body)', stroke: pal.accent, 'stroke-width': '2.2' }),
   svgEl('path', { d: 'M128 134 L176 102 L226 66', fill: 'none', stroke: pal.accent, 'stroke-width': '3.5', 'stroke-linecap': 'round' }),
   svgEl('polygon', { points: '226,66 212,68 223,80', fill: pal.accent })
  );
 } else if (p.name === 'Advanced') {
  centerpiece = svgEl('g', {},
   svgEl('line', { x1: '180', y1: '68', x2: '126', y2: '124', stroke: pal.accent, 'stroke-width': '2.4', opacity: '0.75' }),
   svgEl('line', { x1: '180', y1: '68', x2: '234', y2: '124', stroke: pal.accent, 'stroke-width': '2.4', opacity: '0.75' }),
   svgEl('line', { x1: '126', y1: '124', x2: '180', y2: '166', stroke: pal.accent2, 'stroke-width': '2.4', opacity: '0.8' }),
   svgEl('line', { x1: '234', y1: '124', x2: '180', y2: '166', stroke: pal.accent2, 'stroke-width': '2.4', opacity: '0.8' }),
   svgEl('circle', { cx: '180', cy: '68', r: '22', fill: 'url(#' + id + '-body)', stroke: pal.accent, 'stroke-width': '2.5' }),
   svgEl('circle', { cx: '126', cy: '124', r: '17', fill: '#161b48', stroke: pal.accent, 'stroke-width': '2' }),
   svgEl('circle', { cx: '234', cy: '124', r: '17', fill: '#161b48', stroke: pal.accent, 'stroke-width': '2' }),
   svgEl('rect', { x: '152', y: '148', width: '56', height: '32', rx: '9', fill: '#14234a', stroke: pal.accent, 'stroke-width': '2' }),
   svgEl('text', { x: '180', y: '75', 'text-anchor': 'middle', fill: '#ffffff', 'font-size': '18', 'font-weight': '700' }, '⌘')
  );
 } else {
  centerpiece = svgEl('g', {},
   svgEl('polygon', { points: '124,158 134,88 164,122 180,68 196,122 226,88 236,158', fill: 'url(#' + id + '-body)', stroke: pal.accent, 'stroke-width': '2.5', 'stroke-linejoin': 'round' }),
   svgEl('rect', { x: '124', y: '158', width: '112', height: '20', rx: '6', fill: '#2c2312', stroke: pal.accent, 'stroke-width': '2' }),
   svgEl('circle', { cx: '180', cy: '64', r: '8', fill: pal.accent }),
   svgEl('circle', { cx: '134', cy: '86', r: '6', fill: pal.accent }),
   svgEl('circle', { cx: '226', cy: '86', r: '6', fill: pal.accent })
  );
 }
 return svgEl('svg', { viewBox: '0 0 360 250', class: 'gp-ov-hero-svg', 'aria-hidden': 'true' },
  defs,
  svgEl('ellipse', { cx: '180', cy: '128', rx: '155', ry: '105', fill: 'url(#' + id + '-halo)' }),
  svgEl('ellipse', { cx: '180', cy: '132', rx: '122', ry: '58', fill: 'none', stroke: pal.accent, 'stroke-width': '1.8', opacity: '0.45', transform: 'rotate(-14 180 132)' }),
  svgEl('ellipse', { cx: '180', cy: '198', rx: '92', ry: '20', fill: '#081b30', stroke: pal.accent, 'stroke-width': '1.6', opacity: '0.9' }),
  svgEl('ellipse', { cx: '180', cy: '186', rx: '74', ry: '15', fill: 'url(#' + id + '-ped)', stroke: pal.accent, 'stroke-width': '1.4' }),
  centerpiece,
  svgEl('g', { transform: 'translate(42,66) rotate(-8)' },
   svgEl('rect', { width: '50', height: '42', rx: '10', fill: '#12294a', stroke: pal.accent, 'stroke-width': '1.6' }),
   svgEl('text', { x: '25', y: '27', 'text-anchor': 'middle', fill: pal.accent, 'font-size': '15', 'font-weight': '700' }, '</>')
  ),
  svgEl('g', { transform: 'translate(264,36) rotate(8)' },
   svgEl('rect', { width: '48', height: '44', rx: '10', fill: '#1d1e4f', stroke: pal.accent2, 'stroke-width': '1.6' }),
   svgEl('circle', { cx: '24', cy: '19', r: '8', fill: 'none', stroke: '#c9b7ff', 'stroke-width': '2' }),
   svgEl('line', { x1: '20', y1: '31', x2: '28', y2: '31', stroke: '#c9b7ff', 'stroke-width': '2.4', 'stroke-linecap': 'round' })
  ),
  svgEl('g', { transform: 'translate(268,128)' },
   svgEl('rect', { width: '48', height: '44', rx: '10', fill: '#102447', stroke: pal.accent, 'stroke-width': '1.4', opacity: '0.92' }),
   svgEl('rect', { x: '11', y: '25', width: '6', height: '10', rx: '2', fill: pal.accent }),
   svgEl('rect', { x: '21', y: '18', width: '6', height: '17', rx: '2', fill: pal.accent }),
   svgEl('rect', { x: '31', y: '11', width: '6', height: '24', rx: '2', fill: pal.accent2 })
  )
 );
}

function buildBookArt(colorClass) {
 const pal = ovPalette(colorClass);
 return svgEl('svg', { viewBox: '0 0 120 96', class: 'gp-ov-mini-svg', 'aria-hidden': 'true' },
  svgEl('ellipse', { cx: '60', cy: '76', rx: '46', ry: '12', fill: pal.accent, opacity: '0.16' }),
  svgEl('path', { d: 'M14 34 L58 44 L58 80 L14 68 Z', fill: '#3554b3', stroke: pal.accent, 'stroke-width': '1.5' }),
  svgEl('path', { d: 'M106 34 L62 44 L62 80 L106 68 Z', fill: '#28439a', stroke: pal.accent, 'stroke-width': '1.5' }),
  svgEl('path', { d: 'M18 30 L58 40 L58 73 L18 62 Z', fill: '#dbe8ff' }),
  svgEl('path', { d: 'M102 30 L62 40 L62 73 L102 62 Z', fill: '#bfd3fb' }),
  svgEl('path', { d: 'M26 40 L50 46 M26 48 L50 54 M26 56 L46 61 M70 46 L94 40 M70 54 L94 48 M74 61 L94 56', stroke: '#4c67b8', 'stroke-width': '2', 'stroke-linecap': 'round' })
 );
}

function buildChartArt(colorClass) {
 const pal = ovPalette(colorClass);
 return svgEl('svg', { viewBox: '0 0 120 96', class: 'gp-ov-mini-svg', 'aria-hidden': 'true' },
  svgEl('rect', { x: '16', y: '56', width: '14', height: '26', rx: '3', fill: '#193b6b' }),
  svgEl('rect', { x: '36', y: '44', width: '14', height: '38', rx: '3', fill: '#215394' }),
  svgEl('rect', { x: '56', y: '32', width: '14', height: '50', rx: '3', fill: pal.accent2 }),
  svgEl('rect', { x: '76', y: '18', width: '16', height: '64', rx: '3', fill: pal.accent }),
  svgEl('path', { d: 'M18 46 Q52 40 88 12', fill: 'none', stroke: pal.accent, 'stroke-width': '3', 'stroke-linecap': 'round' }),
  svgEl('polygon', { points: '94,8 82,11 90,20', fill: pal.accent })
 );
}

function buildArrowsArt(colorClass) {
 const pal = ovPalette(colorClass);
 return svgEl('svg', { viewBox: '0 0 110 100', class: 'gp-ov-mini-svg', 'aria-hidden': 'true' },
  svgEl('ellipse', { cx: '58', cy: '86', rx: '40', ry: '9', fill: pal.accent, opacity: '0.18' }),
  svgEl('polygon', { points: '34,46 50,60 40,60 40,82 28,82 28,60 18,60', fill: '#6c5ce7', opacity: '0.88' }),
  svgEl('polygon', { points: '70,12 96,38 80,38 80,82 60,82 60,38 44,38', fill: pal.accent, opacity: '0.92' })
 );
}
async function programmeStats(container, id) {
 container.textContent='Loading curriculum…';
 try {
  const response=await fetch('/api/practice/cohorts/'+id);
  if(!response.ok)throw new Error('Unavailable');
  const {cohort,problems}=await response.json();
  container.replaceChildren(node('span',`${cohort.modules.length} units`,'gp-stat-chip'),node('span',`${problems.length} coding questions`,'gp-stat-chip'));
  const activities=(cohort.trainingAreas||[]).flatMap(a=>a.activities).length+(cohort.softSkills||[]).flatMap(a=>a.activities).length+(cohort.designAreas ? cohort.designAreas.flatMap(a=>a.activities).length : (cohort.systemDesign||[]).length);
  container.append(node('span',`${activities} activities & scenarios`,'gp-stat-chip'));
 }catch{container.textContent='Explore to view curriculum details.';}
}
function disclosure(title, cls) { const d=node('details',null,cls);d.append(node('summary',title));return d; }
function makeActivityCard(task, badgeText) {
 const card=node('article',null,'gp-exp-activity');
 if(badgeText) card.append(node('span',badgeText,'gp-exp-mini-badge'));
 card.append(node('h4',task.title),node('p',task.prompt,'gp-exp-activity-prompt'));
 const review=disclosure('Review checklist','gp-exp-disclosure');
 review.append(node('p',task.review));
 card.append(review);
 return card;
}
function makeQuestionCard(p, index, isAssigned, programmeId) {
 const item=node('div',null,'gp-exp-q-item');
 const card=node('details',null,'gp-exp-q-card');
 card.id='gp-q-'+p.id;
 const summary=node('summary',null,'gp-exp-q-summary');
 const left=node('div',null,'gp-exp-q-left');
 left.append(node('span',String(index+1).padStart(2,'0'),'gp-exp-q-num'),node('span',p.title,'gp-exp-q-title'));
 const meta=node('div',null,'gp-exp-q-meta');
 const diff=p.difficulty||'Medium';
 meta.append(node('span',diff,'gp-exp-diff gp-diff-'+diff.toLowerCase()));
 if(p.guided) meta.append(node('span','Guided','gp-exp-tag gp-tag-guided'));
 if(isAssigned) meta.append(node('span','Assigned','gp-exp-tag gp-tag-assigned'));
 meta.append(node('span','⌄','gp-exp-q-chevron'));
 summary.append(left,meta);
 const solveHref=solveProblemUrl(p.id,{cohortId:programmeId,from:'/learn'});
 const solveRowLink=link('</> Solve',solveHref,'gp-exp-solve-btn');
 solveRowLink.setAttribute('aria-label',`Solve ${p.title} on compiler page`);
 const body=node('div',null,'gp-exp-q-body');
 let populated=false;
 function populate(){
  if(populated)return;
  populated=true;
  body.append(node('p',p.statement,'gp-exp-q-statement'));
  if(p.constraints?.length){
   const cBox=node('div',null,'gp-exp-q-block');
   cBox.append(node('h4','Constraints'));
   const bounds=node('ul');
   p.constraints.forEach(text=>bounds.append(node('li',text)));
   cBox.append(bounds);
   body.append(cBox);
  }
  if(p.examples?.length){
   const exGrid=node('div',null,'gp-exp-examples');
   p.examples.forEach((example,i)=>{
    const ex=node('div',null,'gp-exp-example');
    ex.append(node('h4',`Example ${i+1}`),node('pre',`Input: ${example.input}\nOutput: ${example.output}`));
    if(example.why) ex.append(node('p',example.why,'gp-exp-example-why'));
    exGrid.append(ex);
   });
   body.append(exGrid);
  }
  const helpers=node('div',null,'gp-exp-q-helpers');
  const hint=disclosure('Hint','gp-exp-disclosure');
  hint.append(node('p',p.hint));
  const solution=disclosure('Solution direction & complexity','gp-exp-disclosure');
  solution.append(node('p',p.approach),node('p',p.complexity,'gp-exp-complexity'));
  helpers.append(hint,solution);
  const actionRow=node('div',null,'qc-solve-wrap');
  actionRow.append(link('</> Solve in inbuilt compiler →',solveHref,'qc-solve-btn'));
  body.append(helpers,actionRow);
 }
 card.addEventListener('toggle',()=>{if(card.open)populate();});
 card.append(summary,body);
 item.append(card,solveRowLink);
 return item;
}
async function loadCurriculum(container, programmeId = 'basic-dsa', statsTarget = null) {
 container.replaceChildren(node('div','Loading programme content…','gp-exp-loading'));
 try {
  const response=await fetch('/api/practice/cohorts/' + encodeURIComponent(programmeId));
  if(!response.ok)throw new Error('Unavailable');
  const data=await response.json(), byId=new Map(data.problems.map(p=>[p.id,p]));
  const trainingCount=(data.cohort.trainingAreas||[]).flatMap(a=>a.activities).length;
  const designCount=(data.cohort.designAreas ? data.cohort.designAreas.flatMap(a=>a.activities) : data.cohort.systemDesign||[]).length;
  const softCount=(data.cohort.softSkills||[]).flatMap(u=>u.activities).length;
  if(statsTarget){
   statsTarget.replaceChildren(
    node('span',`${data.problems.length} Coding Questions`,'gp-exp-stat'),
    node('span',`${data.cohort.modules.length} DSA Units`,'gp-exp-stat'),
    node('span',`${softCount} Soft Skills Activities`,'gp-exp-stat')
   );
   if(trainingCount) statsTarget.append(node('span',`${trainingCount} Training Activities`,'gp-exp-stat'));
   if(designCount) statsTarget.append(node('span',`${designCount} System Design Exercises`,'gp-exp-stat'));
  }

  const tabsBar=node('div',null,'gp-exp-tabs');
  tabsBar.setAttribute('role','tablist');
  const panelsWrap=node('div',null,'gp-exp-panels');
  const tabDefs=[];

  // 1. DSA Curriculum workspace (unit rail + unit detail panel)
  const dsaPanel=node('div',null,'gp-exp-workspace');
  const unitNav=node('div',null,'gp-exp-unit-nav');
  unitNav.setAttribute('aria-label','DSA Units');
  const unitStage=node('div',null,'gp-exp-unit-stage');

  function renderUnit(unit, index) {
   for(const btn of unitNav.children) btn.classList.toggle('gp-exp-unit-active', btn.dataset.unitId === unit.id);
   const assignedSet=new Set(unit.assignmentIds||[]);
   const unitTitleClean=unit.title.replace(/^Unit\s+\d+\s*·\s*/i,'');
   const header=node('div',null,'gp-exp-unit-head');
   const headTop=node('div',null,'gp-exp-unit-head-top');
   headTop.append(node('span',`Unit ${index+1} of ${data.cohort.modules.length}`,'gp-exp-mini-badge'),node('span',`${unit.problemIds.length} questions`,'gp-exp-unit-count'));
   header.append(headTop,node('h3',unitTitleClean),node('p',unit.outcome,'gp-exp-unit-outcome'));

   const assess=node('details',null,'gp-exp-assessment');
   const assessSum=node('summary',null);
   assessSum.append(node('span','Assignment & self-assessment'),node('span',`${unit.assignmentIds.length} assigned`,'gp-exp-mini-badge'));
   assess.append(assessSum,node('p',unit.assessment));
   const chipWrap=node('div',null,'gp-exp-assign-chips');
   for(const id of unit.assignmentIds){
    const prob=byId.get(id);
    if(!prob) continue;
    const chip=node('button',prob.title,'gp-exp-assign-chip');
    chip.type='button';
    chip.addEventListener('click',()=>{
     const targetCard=unitStage.querySelector('#gp-q-'+CSS.escape(id));
     if(targetCard){const row=targetCard.closest('.gp-exp-q-item');if(row)row.hidden=false;targetCard.open=true;targetCard.scrollIntoView({behavior:'smooth',block:'nearest'});}
    });
    chipWrap.append(chip);
   }
   assess.append(chipWrap);

   const filterBar=node('div',null,'gp-exp-filter-bar');
   const qSearch=node('input',null,'gp-exp-q-search');
   qSearch.type='search';
   qSearch.placeholder='Filter questions in this unit…';
   qSearch.setAttribute('aria-label','Filter questions in this unit');
   const pills=node('div',null,'gp-exp-filter-pills');
   let activeFilter='all';
   const unitDiffs=new Set(unit.problemIds.map(id=>byId.get(id)?.difficulty||'Medium'));
   const filterModes=[['all','All'],['assigned','Assigned'],...['Easy','Medium','Hard'].filter(d=>unitDiffs.has(d)).map(d=>[d,d])];
   const pillBtns=filterModes.map(([key,label])=>{
    const b=node('button',label,'gp-exp-filter-pill'+(key==='all'?' gp-pill-active':''));
    b.type='button';
    b.addEventListener('click',()=>{
     activeFilter=key;
     pillBtns.forEach(x=>x.classList.toggle('gp-pill-active',x===b));
     applyFilter();
    });
    pills.append(b);
    return b;
   });
   filterBar.append(qSearch,pills);

   const sectionsWrap=node('div',null,'gp-exp-sections');
   let qCounter=0;
   const sectionEls=[];
   for(const section of unit.sections){
    const sec=node('section',null,'gp-exp-topic-group');
    const secHead=node('div',null,'gp-exp-topic-head');
    secHead.append(node('h4',section.title),node('span',`${section.problemIds.length} questions`,'gp-exp-topic-count'));
    const list=node('div',null,'gp-exp-q-list');
    const cards=[];
    for(const id of section.problemIds){
     const p=byId.get(id);
     if(!p) continue;
     const card=makeQuestionCard(p, qCounter++, assignedSet.has(id), programmeId);
     card.dataset.diff=p.difficulty||'Medium';
     card.dataset.assigned=assignedSet.has(id)?'1':'0';
     card.dataset.search=(p.title+' '+section.title+' '+(p.difficulty||'')).toLowerCase();
     list.append(card);
     cards.push(card);
    }
    sec.append(secHead,list);
    sectionsWrap.append(sec);
    sectionEls.push({sec,cards});
   }
   const emptyMsg=node('p','No matching questions in this unit.','gp-exp-empty');
   emptyMsg.hidden=true;
   function applyFilter(){
    const term=qSearch.value.trim().toLowerCase();
    let visibleTotal=0;
    for(const {sec,cards} of sectionEls){
     let secVisible=0;
     for(const card of cards){
      const matchFilter=activeFilter==='all'||(activeFilter==='assigned'&&card.dataset.assigned==='1')||card.dataset.diff===activeFilter;
      const matchTerm=!term||card.dataset.search.includes(term);
      const show=matchFilter&&matchTerm;
      card.hidden=!show;
      if(show){secVisible++;visibleTotal++;}
     }
     sec.hidden=secVisible===0;
    }
    emptyMsg.hidden=visibleTotal>0;
   }
   qSearch.addEventListener('input',applyFilter);
   unitStage.replaceChildren(header,assess,filterBar,sectionsWrap,emptyMsg);
  }

  data.cohort.modules.forEach((unit,index)=>{
   const btn=node('button',null,'gp-exp-unit-btn');
   btn.type='button';
   btn.dataset.unitId=unit.id;
   const clean=unit.title.replace(/^Unit\s+\d+\s*·\s*/i,'');
   const topRow=node('span',null,'gp-exp-unit-btn-top');
   topRow.append(node('small',`UNIT ${index+1}`),node('span',`${unit.problemIds.length}`,'gp-exp-unit-badge'));
   btn.append(topRow,node('strong',clean));
   btn.addEventListener('click',()=>renderUnit(unit,index));
   unitNav.append(btn);
  });
  dsaPanel.append(unitNav,unitStage);
  renderUnit(data.cohort.modules[0],0);
  tabDefs.push({id:'dsa',label:`DSA Curriculum (${data.problems.length})`,panel:dsaPanel});

  // 2. DSA Practice & Training Activities (Intermediate / Advanced / Expert)
  if(data.cohort.trainingAreas?.length){
   const trainPanel=node('div',null,'gp-exp-track-stack');
   for(const area of data.cohort.trainingAreas){
    const sec=node('section',null,'gp-exp-track-section');
    sec.append(node('div',null,'gp-exp-track-head'));
    sec.firstChild.append(node('h3',area.title),node('span',`${area.activities.length} activities`,'gp-exp-topic-count'));
    const grid=node('div',null,'gp-exp-card-grid');
    area.activities.forEach((task,i)=>grid.append(makeActivityCard(task,`Activity ${i+1}`)));
    sec.append(grid);
    trainPanel.append(sec);
   }
   tabDefs.push({id:'training',label:`DSA Training (${trainingCount})`,panel:trainPanel});
  }

  // 3. System Design (Advanced / Expert)
  if(data.cohort.systemDesign?.length || data.cohort.designAreas?.length){
   const designPanel=node('div',null,'gp-exp-track-stack');
   if(data.cohort.designAreas?.length){
    for(const area of data.cohort.designAreas){
     const sec=node('section',null,'gp-exp-track-section');
     const head=node('div',null,'gp-exp-track-head');
     head.append(node('h3',area.title),node('span',`${area.activities.length} exercises`,'gp-exp-topic-count'));
     const grid=node('div',null,'gp-exp-card-grid');
     area.activities.forEach((task,i)=>grid.append(makeActivityCard(task,`Scenario ${i+1}`)));
     sec.append(head,grid);
     designPanel.append(sec);
    }
   } else {
    const sec=node('section',null,'gp-exp-track-section');
    const grid=node('div',null,'gp-exp-card-grid');
    (data.cohort.systemDesign||[]).forEach((task,i)=>grid.append(makeActivityCard(task,`Scenario ${i+1}`)));
    sec.append(grid);
    designPanel.append(sec);
   }
   tabDefs.push({id:'design',label:`System Design (${designCount})`,panel:designPanel});
  }

  // 4. Soft Skills
  if(data.cohort.softSkills?.length){
   const softPanel=node('div',null,'gp-exp-track-stack');
   for(const unit of data.cohort.softSkills){
    const sec=node('section',null,'gp-exp-track-section');
    const head=node('div',null,'gp-exp-track-head');
    head.append(node('h3',unit.title),node('span',`${unit.activities.length} activities`,'gp-exp-topic-count'));
    sec.append(head);
    if(unit.outcome) sec.append(node('p',unit.outcome,'gp-exp-track-outcome'));
    const grid=node('div',null,'gp-exp-card-grid');
    unit.activities.forEach(activity=>grid.append(makeActivityCard(activity,activity.type)));
    sec.append(grid);
    softPanel.append(sec);
   }
   tabDefs.push({id:'soft',label:`Soft Skills (${softCount})`,panel:softPanel});
  }

  tabDefs.forEach((tab,idx)=>{
   const btn=node('button',tab.label,'gp-exp-tab'+(idx===0?' gp-exp-tab-active':''));
   btn.type='button';
   btn.setAttribute('role','tab');
   btn.setAttribute('aria-selected',idx===0?'true':'false');
   tab.panel.hidden=idx!==0;
   btn.addEventListener('click',()=>{
    tabDefs.forEach((t,j)=>{
     const active=j===idx;
     t.btn.classList.toggle('gp-exp-tab-active',active);
     t.btn.setAttribute('aria-selected',active?'true':'false');
     t.panel.hidden=!active;
    });
   });
   tab.btn=btn;
   tabsBar.append(btn);
   panelsWrap.append(tab.panel);
  });

  const note=node('p','ⓘ  Activities and assessments use self-review. Responses are not saved here; code execution remains paused.','gp-exp-footnote');
  container.replaceChildren(tabsBar,panelsWrap,note);
 }catch{
  container.replaceChildren(node('p','Could not load programme content.','gp-exp-empty'));
  const retry=node('button','Retry','gp-cta');
  retry.type='button';
  retry.addEventListener('click',()=>loadCurriculum(container, programmeId, statsTarget));
  container.append(retry);
 }
}
function setSidebarActive(key) {
 document.querySelectorAll('.gp-sidebar [data-nav-key]').forEach(a => {
  const active = a.dataset.navKey === key;
  a.classList.toggle('gp-active', active);
  if (active) a.setAttribute('aria-current', 'page');
  else a.removeAttribute('aria-current');
 });
}
function makeOvHead(icon, title, extra) {
 const head = node('div', null, 'gp-ov-card-head');
 const badge = node('span', icon, 'gp-ov-head-icon');
 badge.setAttribute('aria-hidden', 'true');
 head.append(badge, node('h3', title));
 if (extra) head.append(extra);
 return head;
}

function makeCheckRow(text) {
 const row = node('li', null, 'gp-ov-check-row');
 const tick = node('span', '✓', 'gp-ov-tick');
 tick.setAttribute('aria-hidden', 'true');
 row.append(tick, node('span', text));
 return row;
}

function renderEnrolledQuestions(p, container, topBar, cohortId, adminPreview = false) {
 setSidebarActive('code');
 const expHero=node('section',null,'gp-exp-hero');
 const heroText=node('div',null,'gp-exp-hero-copy');
 const badges=node('div',null,'gp-exp-admin-badges');badges.append(node('span',p.badge,'gp-level-badge'));if(adminPreview)badges.append(node('span','ADMIN PREVIEW','gp-admin-preview-badge'));
 heroText.append(badges,node('h2',p.name+' Programme'),node('p',adminPreview?'Full curriculum preview. Your Admin account can inspect every unit, question, activity, and assessment.':p.subtitle,'gp-exp-subtitle'));
 const stats=node('div',null,'gp-exp-stats');
 heroText.append(stats);
 const emblem=node('div',null,'gp-exp-emblem');emblem.setAttribute('aria-hidden','true');
 emblem.append(node('span',p.symbol,'gp-exp-symbol'));
 expHero.append(heroText,emblem);

 const body=node('div',null,'gp-preview-body');body.setAttribute('aria-live','polite');
 container.replaceChildren(topBar,expHero,body);
 loadCurriculum(body, cohortId, stats);
}

function renderProgrammeOverview(p, container, topBar, cohortId, authCtx) {
 setSidebarActive('learn');
 const meta = overviewMeta[p.name] || overviewMeta.Basic;

 const hero = node('section', null, 'gp-ov-hero');
 const left = node('div', null, 'gp-ov-left');
 const badges = node('div', null, 'gp-ov-badges');
 badges.append(
  node('span', meta.tag, 'gp-ov-tag'),
  node('span', 'Level ' + meta.levelNum + ' of ' + programmes.length, 'gp-ov-level-pill')
 );
 const headline = node('h2', null, 'gp-ov-headline');
 headline.append(document.createTextNode(meta.lead), node('span', meta.accent, 'gp-ov-accent'));
 const desc = node('p', meta.desc, 'gp-ov-desc');

 const tracks = node('div', null, 'gp-ov-tracks');
 for (const tr of meta.tracks) {
  const tile = node('div', null, 'gp-ov-track-tile');
  const ico = node('span', tr.icon, 'gp-ov-track-ico');
  ico.setAttribute('aria-hidden', 'true');
  const txt = node('div', null, 'gp-ov-track-copy');
  txt.append(node('strong', tr.title), node('small', tr.sub));
  tile.append(ico, txt);
  tracks.append(tile);
 }

 left.append(badges, headline, desc, tracks);

 const artWrap = node('div', null, 'gp-ov-art-wrap');
 artWrap.append(buildOverviewHeroArt(p));

 const special = node('aside', null, 'gp-ov-card gp-ov-special');
 special.append(makeOvHead('✦', 'What makes it special?'));
 const specialList = node('ul', null, 'gp-ov-check-list');
 for (const item of meta.specials) specialList.append(makeCheckRow(item));
 special.append(specialList);

 hero.append(left, artWrap, special);

 const mid = node('section', null, 'gp-ov-mid');
 const learnCard = node('article', null, 'gp-ov-card gp-ov-learn-card');
 const livePill = node('span', '', 'gp-ov-live-pill');
 livePill.hidden = true;
 learnCard.append(makeOvHead('🎓', "What you'll learn", livePill));
 const cols = node('div', null, 'gp-ov-learn-cols' + (p.groups.length >= 3 ? ' gp-ov-cols-3' : ''));
 const groupIcons = ['</>', '⌘', '◎'];
 p.groups.forEach(([title, ...items], idx) => {
  const col = node('div', null, 'gp-ov-learn-col');
  const colHead = node('div', null, 'gp-ov-subhead');
  const sIco = node('span', groupIcons[idx % groupIcons.length], 'gp-ov-subico');
  sIco.setAttribute('aria-hidden', 'true');
  colHead.append(sIco, node('h4', title));
  const ul = node('ul', null, 'gp-ov-check-list gp-ov-compact-list');
  for (const item of items) ul.append(makeCheckRow(item));
  col.append(colHead, ul);
  cols.append(col);
 });
 learnCard.append(cols);

 fetch('/api/practice/cohorts/' + encodeURIComponent(cohortId))
  .then(r => r.ok ? r.json() : null)
  .then(data => {
   if (!data || !Array.isArray(data.units)) return;
   const qTotal = data.units.reduce((sum, u) => sum + (u.dsaTraining?.questions?.length || 0), 0);
   livePill.textContent = data.units.length + ' units · ' + qTotal + ' challenges';
   livePill.hidden = false;
  }).catch(() => {});

 const journeyCard = node('article', null, 'gp-ov-card gp-ov-journey-card');
 journeyCard.append(makeOvHead('★', 'Your Learning Journey'));
 const jTrack = node('ol', null, 'gp-ov-journey-track');
 meta.journey.forEach(([title, sub], idx) => {
  const step = node('li', null, 'gp-ov-j-step');
  step.append(node('span', String(idx + 1), 'gp-ov-j-num'), node('strong', title), node('p', sub));
  jTrack.append(step);
 });
 journeyCard.append(jTrack);
 mid.append(learnCard, journeyCard);

 const bottom = node('section', null, 'gp-ov-bottom');

 const getCard = node('article', null, 'gp-ov-card gp-ov-get-card');
 getCard.append(makeOvHead('🎁', 'What you get'));
 const getBody = node('div', null, 'gp-ov-split-art');
 const getUl = node('ul', null, 'gp-ov-check-list gp-ov-compact-list');
 for (const item of meta.benefits) getUl.append(makeCheckRow(item));
 const bookArt = node('div', null, 'gp-ov-mini-art');
 bookArt.append(buildBookArt(p.color));
 getBody.append(getUl, bookArt);
 getCard.append(getBody);

 const takesCard = node('article', null, 'gp-ov-card gp-ov-takes-card');
 takesCard.append(makeOvHead('🏆', 'Where this takes you'));
 const takesBody = node('div', null, 'gp-ov-split-art');
 const takesLeft = node('div', null, 'gp-ov-takes-copy');
 takesLeft.append(node('p', meta.destination, 'gp-ov-card-desc'));
 const pathPills = node('div', null, 'gp-ov-path-pills');
 const nextLevels = programmes.slice(meta.levelNum);
 const targetList = nextLevels.length ? nextLevels : programmes.slice(0, 3);
 targetList.forEach((lvl, idx) => {
  const btn = node('button', lvl.name, 'gp-ov-path-pill ' + lvl.color);
  btn.type = 'button';
  btn.addEventListener('click', () => explore(lvl, container, authCtx));
  pathPills.append(btn);
  if (idx < targetList.length - 1) pathPills.append(node('span', '→', 'gp-ov-path-arrow'));
 });
 takesLeft.append(pathPills);
 const chartArt = node('div', null, 'gp-ov-mini-art');
 chartArt.append(buildChartArt(p.color));
 takesBody.append(takesLeft, chartArt);
 takesCard.append(takesBody);

 const nextProg = programmes.find(item => item.name === meta.nextName) || programmes[0];
 const nextTitle = p.name === 'Expert' ? 'All Levels Complete' : 'Next Step: ' + meta.nextName;
 const nextBtnLabel = p.name === 'Expert' ? 'Revisit Basic  →' : 'Explore ' + meta.nextName + '  →';
 const nextCard = node('article', null, 'gp-ov-card gp-ov-next-card');
 nextCard.append(makeOvHead('↗', nextTitle));
 const nextBody = node('div', null, 'gp-ov-split-art');
 const nextCopy = node('div', null, 'gp-ov-next-copy');
 nextCopy.append(node('p', meta.nextCopy, 'gp-ov-card-desc'));
 const nextBtn = node('button', nextBtnLabel, 'gp-ov-next-btn');
 nextBtn.type = 'button';
 nextBtn.addEventListener('click', () => explore(nextProg, container, authCtx));
 nextCopy.append(nextBtn);
 const arrowsArt = node('div', null, 'gp-ov-mini-art');
 arrowsArt.append(buildArrowsArt(p.color));
 nextBody.append(nextCopy, arrowsArt);
 nextCard.append(nextBody);

 bottom.append(getCard, takesCard, nextCard);
 container.replaceChildren(topBar, hero, mid, bottom);
}

function explore(p,container,authCtx={}){
 const grid=document.querySelector('.gp-grid'), hero=document.querySelector('.gp-learn-hero'), tabs=document.querySelector('.gp-learn-tabs'), note=document.querySelector('.gp-access-note'), footer=document.querySelector('.gp-footer');
 for(const element of [grid,hero,tabs,note,footer]) if(element)element.hidden=true;
 const empty=document.querySelector('.gp-empty');if(empty)empty.hidden=true;
 container.className='gp-programme-preview '+p.color;

 const topBar=node('div',null,'gp-exp-topbar');
 const back=node('button','← Back to programmes','gp-exp-back');back.type='button';
 back.addEventListener('click',()=>{setSidebarActive('learn');container.hidden=true;for(const element of [grid,hero,tabs,note,footer])if(element)element.hidden=false;const search=document.querySelector('.gp-top input');if(search){search.value='';for(const card of grid.children)card.hidden=false;}document.querySelector('.gp-card button')?.focus();});
 const switcher=node('div',null,'gp-exp-switcher');
 switcher.setAttribute('aria-label','Switch programme level');
 for(const item of programmes){
  const lvl=node('button',item.name,'gp-exp-switch-btn '+item.color+(item.name===p.name?' gp-exp-switch-active':''));
  lvl.type='button';
  lvl.addEventListener('click',()=>explore(item,container,authCtx));
  switcher.append(lvl);
 }
 topBar.append(back,switcher);

 const cohortId = p.name === 'Basic' ? 'basic-dsa' : p.name.toLowerCase();
 const adminPreview = Boolean(authCtx.permissions?.has('cohorts.manage'));
 const enrolled = adminPreview || Boolean(authCtx.enrolledIds?.has(cohortId) || authCtx.enrolledIds?.has(p.name));
 if (enrolled) renderEnrolledQuestions(p, container, topBar, cohortId, adminPreview);
 else renderProgrammeOverview(p, container, topBar, cohortId, authCtx);
 container.hidden=false;container.focus();container.scrollIntoView({behavior:'auto',block:'start'});
}
function svgEl(tag,attrs,...children){const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs||{}))el.setAttribute(k,String(v));el.append(...children);return el;}
function buildLearnMountains(){
 const defs=svgEl('defs',{},
  svgEl('radialGradient',{id:'gp-learn-sky-glow',cx:'84%',cy:'58%',r:'48%'},
   svgEl('stop',{offset:'0%','stop-color':'#2360b8','stop-opacity':'0.62'}),
   svgEl('stop',{offset:'36%','stop-color':'#143574','stop-opacity':'0.38'}),
   svgEl('stop',{offset:'75%','stop-color':'#091738','stop-opacity':'0.14'}),
   svgEl('stop',{offset:'100%','stop-color':'#050d22','stop-opacity':'0'})),
  svgEl('radialGradient',{id:'gp-learn-moon-haze',cx:'68%',cy:'70%',r:'32%'},
   svgEl('stop',{offset:'0%','stop-color':'#2b6fd0','stop-opacity':'0.26'}),
   svgEl('stop',{offset:'100%','stop-color':'#091632','stop-opacity':'0'})),
  svgEl('linearGradient',{id:'gp-learn-far-peak',x1:'0',y1:'0',x2:'0',y2:'1'},
   svgEl('stop',{offset:'0%','stop-color':'#1d3e7a','stop-opacity':'0.9'}),
   svgEl('stop',{offset:'55%','stop-color':'#10244e','stop-opacity':'0.85'}),
   svgEl('stop',{offset:'100%','stop-color':'#07122b','stop-opacity':'0.95'})),
  svgEl('linearGradient',{id:'gp-learn-mid-dark',x1:'0.2',y1:'0',x2:'0.8',y2:'1'},
   svgEl('stop',{offset:'0%','stop-color':'#132a57'}),
   svgEl('stop',{offset:'45%','stop-color':'#0a1736'}),
   svgEl('stop',{offset:'100%','stop-color':'#050d21'})),
  svgEl('linearGradient',{id:'gp-learn-lit-slope',x1:'0',y1:'0',x2:'0.85',y2:'1'},
   svgEl('stop',{offset:'0%','stop-color':'#4b8fe8'}),
   svgEl('stop',{offset:'26%','stop-color':'#2a5aa6'}),
   svgEl('stop',{offset:'65%','stop-color':'#142e61'}),
   svgEl('stop',{offset:'100%','stop-color':'#08142e'})),
  svgEl('linearGradient',{id:'gp-learn-dark-slope',x1:'0.1',y1:'0',x2:'0.9',y2:'1'},
   svgEl('stop',{offset:'0%','stop-color':'#0e2047'}),
   svgEl('stop',{offset:'50%','stop-color':'#08132d'}),
   svgEl('stop',{offset:'100%','stop-color':'#040b1c'})),
  svgEl('linearGradient',{id:'gp-learn-mist',x1:'0',y1:'0',x2:'0',y2:'1'},
   svgEl('stop',{offset:'0%','stop-color':'#245fb5','stop-opacity':'0'}),
   svgEl('stop',{offset:'52%','stop-color':'#1a468c','stop-opacity':'0.46'}),
   svgEl('stop',{offset:'100%','stop-color':'#081736','stop-opacity':'0.88'})),
  svgEl('linearGradient',{id:'gp-learn-mist-soft',x1:'0',y1:'0',x2:'0',y2:'1'},
   svgEl('stop',{offset:'0%','stop-color':'#44a4ff','stop-opacity':'0'}),
   svgEl('stop',{offset:'55%','stop-color':'#2564bd','stop-opacity':'0.26'}),
   svgEl('stop',{offset:'100%','stop-color':'#0a1b3f','stop-opacity':'0'})),
  svgEl('linearGradient',{id:'gp-learn-fade-grad',x1:'0',y1:'0',x2:'1',y2:'0'},
   svgEl('stop',{offset:'34%','stop-color':'#000000'}),
   svgEl('stop',{offset:'56%','stop-color':'#ffffff'})),
  svgEl('mask',{id:'gp-learn-mountain-mask'},
   svgEl('rect',{x:0,y:0,width:1200,height:210,fill:'url(#gp-learn-fade-grad)'})),
  svgEl('filter',{id:'gp-learn-blur-sm',x:'-10%',y:'-10%',width:'120%',height:'120%'},
   svgEl('feGaussianBlur',{stdDeviation:'2.4'})),
  svgEl('filter',{id:'gp-learn-blur-lg',x:'-15%',y:'-30%',width:'130%',height:'160%'},
   svgEl('feGaussianBlur',{stdDeviation:'11'})));
 const stars=[[590,46,0.9,0.35],[642,30,1.1,0.55],[708,54,0.85,0.4],[775,24,1.2,0.62],[854,42,0.95,0.45],[934,20,1.15,0.52],[1138,34,1.05,0.5],[1176,68,0.9,0.4],[1088,24,0.85,0.45]].map(([cx,cy,r,op])=>svgEl('circle',{cx,cy,r,fill:'#9ce2ff',opacity:op}));
 return svgEl('svg',{class:'gp-learn-mountains',viewBox:'0 0 1200 210',preserveAspectRatio:'xMaxYMax slice','aria-hidden':'true'},
  defs,
  svgEl('rect',{x:0,y:0,width:1200,height:210,fill:'url(#gp-learn-sky-glow)'}),
  svgEl('rect',{x:540,y:40,width:660,height:170,fill:'url(#gp-learn-moon-haze)'}),
  ...stars,
  svgEl('g',{mask:'url(#gp-learn-mountain-mask)'},
   // Far atmospheric range with subtle softness
   svgEl('path',{d:'M470 210 518 184 548 189 586 164 622 174 662 142 695 154 736 122 778 140 818 104 866 128 920 82 968 112 1022 66 1072 102 1126 74 1172 102 1200 94 1200 210Z',fill:'url(#gp-learn-far-peak)',filter:'url(#gp-learn-blur-sm)',opacity:'0.78'}),
   // Valley haze behind mid peaks
   svgEl('ellipse',{cx:840,cy:176,rx:290,ry:42,fill:'url(#gp-learn-mist-soft)',filter:'url(#gp-learn-blur-lg)'}),
   // Left foothills (craggy, gradually emerging from mist)
   svgEl('path',{d:'M508 210 552 178 576 184 612 152 638 140 656 156 674 172 698 186 716 210Z',fill:'url(#gp-learn-dark-slope)'}),
   svgEl('path',{d:'M638 140 654 152 668 158 690 176 726 210 660 210 662 184 650 166Z',fill:'url(#gp-learn-lit-slope)',opacity:'0.72'}),
   svgEl('path',{d:'M638 140 656 154 678 168',fill:'none',stroke:'#5da7f2','stroke-width':'1.1',opacity:'0.45'}),
   // Prominent sharp alpine peak left-of-robot (like hero peak in reference)
   svgEl('path',{d:'M662 210 698 172 724 146 748 122 768 98 784 82 794 98 806 128 796 168 784 210Z',fill:'url(#gp-learn-dark-slope)'}),
   svgEl('path',{d:'M718 164 742 138 758 146 768 132 784 82 770 116 754 138 738 158Z',fill:'#152f63',opacity:'0.75'}),
   svgEl('path',{d:'M784 82 802 98 824 118 844 132 868 156 894 186 912 210 784 210 798 166 804 134 794 102Z',fill:'url(#gp-learn-lit-slope)'}),
   svgEl('path',{d:'M784 82 804 104 818 128 804 138 794 104Z',fill:'#69b8ff',opacity:'0.42'}),
   svgEl('path',{d:'M824 118 848 138 864 162 842 154 818 130Z',fill:'#3574c7',opacity:'0.52'}),
   svgEl('path',{d:'M784 82 802 98 824 118 844 132 868 156',fill:'none',stroke:'#84d8ff','stroke-width':'1.4',opacity:'0.68'}),
   // Misty cleft between hero peak and robot range
   svgEl('ellipse',{cx:885,cy:174,rx:115,ry:32,fill:'#2463bd',opacity:'0.22',filter:'url(#gp-learn-blur-lg)'}),
   // Main mountain mass behind the robot
   svgEl('path',{d:'M836 210 878 162 904 136 926 104 948 76 962 64 976 82 992 122 978 168 960 210Z',fill:'url(#gp-learn-mid-dark)'}),
   svgEl('path',{d:'M962 64 984 84 1008 106 1034 128 1064 156 1094 210 960 210 980 166 990 124 976 84Z',fill:'url(#gp-learn-lit-slope)',opacity:'0.92'}),
   svgEl('path',{d:'M962 64 988 92 1004 116 986 124 974 86Z',fill:'#69beff',opacity:'0.36'}),
   svgEl('path',{d:'M962 64 984 84 1008 106 1034 128',fill:'none',stroke:'#7fd4ff','stroke-width':'1.2',opacity:'0.55'}),
   // Right-edge jagged ridge
   svgEl('path',{d:'M1022 210 1054 164 1086 132 1114 104 1138 86 1158 108 1170 148 1152 210Z',fill:'url(#gp-learn-dark-slope)'}),
   svgEl('path',{d:'M1138 86 1164 108 1188 124 1200 134 1200 210 1152 210 1168 150 1156 110Z',fill:'url(#gp-learn-lit-slope)',opacity:'0.84'}),
   // Foreground dark crag silhouettes + glowing bottom valley mist
   svgEl('path',{d:'M552 210 604 184 640 194 686 168 726 186 764 166 806 190 848 174 892 192 940 170 982 190 1034 176 1084 192 1142 172 1200 190 1200 210Z',fill:'#07122a',opacity:'0.75'}),
   svgEl('rect',{x:450,y:134,width:750,height:76,fill:'url(#gp-learn-mist)'})));
}
function buildLearnRobot(){
 const defs=svgEl('defs',{},
  svgEl('radialGradient',{id:'gp-learn-robot-halo',cx:'50%',cy:'52%',r:'50%'},
   svgEl('stop',{offset:'0%','stop-color':'#3beeff','stop-opacity':'0.34'}),
   svgEl('stop',{offset:'42%','stop-color':'#1d68d1','stop-opacity':'0.18'}),
   svgEl('stop',{offset:'100%','stop-color':'#06122b','stop-opacity':'0'})),
  svgEl('radialGradient',{id:'gp-learn-shell',cx:'32%',cy:'24%',r:'78%'},
   svgEl('stop',{offset:'0%','stop-color':'#ffffff'}),
   svgEl('stop',{offset:'38%','stop-color':'#eaf2ff'}),
   svgEl('stop',{offset:'72%','stop-color':'#a9c4eb'}),
   svgEl('stop',{offset:'92%','stop-color':'#7395cb'}),
   svgEl('stop',{offset:'100%','stop-color':'#5677b0'})),
  svgEl('radialGradient',{id:'gp-learn-bounce',cx:'42%',cy:'94%',r:'60%'},
   svgEl('stop',{offset:'0%','stop-color':'#56f4ff','stop-opacity':'0.42'}),
   svgEl('stop',{offset:'55%','stop-color':'#2cc2ff','stop-opacity':'0.14'}),
   svgEl('stop',{offset:'100%','stop-color':'#2cc2ff','stop-opacity':'0'})),
  svgEl('linearGradient',{id:'gp-learn-visor',x1:'0.1',y1:'0',x2:'0.9',y2:'1'},
   svgEl('stop',{offset:'0%','stop-color':'#0e2144'}),
   svgEl('stop',{offset:'45%','stop-color':'#050d1e'}),
   svgEl('stop',{offset:'100%','stop-color':'#081b38'})),
  svgEl('linearGradient',{id:'gp-learn-visor-sheen',x1:'0',y1:'0',x2:'0.4',y2:'1'},
   svgEl('stop',{offset:'0%','stop-color':'#ffffff','stop-opacity':'0.22'}),
   svgEl('stop',{offset:'45%','stop-color':'#8fd8ff','stop-opacity':'0.06'}),
   svgEl('stop',{offset:'100%','stop-color':'#ffffff','stop-opacity':'0'})),
  svgEl('linearGradient',{id:'gp-learn-cap-top',x1:'0',y1:'0',x2:'1',y2:'1'},
   svgEl('stop',{offset:'0%','stop-color':'#3d5e99'}),
   svgEl('stop',{offset:'55%','stop-color':'#223863'}),
   svgEl('stop',{offset:'100%','stop-color':'#152445'})),
  svgEl('linearGradient',{id:'gp-learn-cap-base',x1:'0',y1:'0',x2:'1',y2:'1'},
   svgEl('stop',{offset:'0%','stop-color':'#2a4478'}),
   svgEl('stop',{offset:'65%','stop-color':'#162647'}),
   svgEl('stop',{offset:'100%','stop-color':'#0d1830'})),
  svgEl('linearGradient',{id:'gp-learn-torso',x1:'0.18',y1:'0',x2:'0.9',y2:'1'},
   svgEl('stop',{offset:'0%','stop-color':'#f6faff'}),
   svgEl('stop',{offset:'45%','stop-color':'#c2d8f5'}),
   svgEl('stop',{offset:'82%','stop-color':'#7e9fd3'}),
   svgEl('stop',{offset:'100%','stop-color':'#5674aa'})),
  svgEl('linearGradient',{id:'gp-learn-arm-r',x1:'0.2',y1:'0',x2:'0.9',y2:'1'},
   svgEl('stop',{offset:'0%','stop-color':'#ffffff'}),
   svgEl('stop',{offset:'55%','stop-color':'#bdd4f4'}),
   svgEl('stop',{offset:'100%','stop-color':'#6f90c7'})),
  svgEl('linearGradient',{id:'gp-learn-page-l',x1:'0',y1:'0',x2:'1',y2:'0.8'},
   svgEl('stop',{offset:'0%','stop-color':'#f6fbff'}),
   svgEl('stop',{offset:'65%','stop-color':'#c9e8ff'}),
   svgEl('stop',{offset:'100%','stop-color':'#7ec3f2'})),
  svgEl('linearGradient',{id:'gp-learn-page-r',x1:'0',y1:'0.2',x2:'1',y2:'0.9'},
   svgEl('stop',{offset:'0%','stop-color':'#eef8ff'}),
   svgEl('stop',{offset:'55%','stop-color':'#a9dbfb'}),
   svgEl('stop',{offset:'100%','stop-color':'#68b2e6'})),
  svgEl('radialGradient',{id:'gp-learn-book-glow',cx:'50%',cy:'90%',r:'68%'},
   svgEl('stop',{offset:'0%','stop-color':'#6bf7ff','stop-opacity':'0.5'}),
   svgEl('stop',{offset:'55%','stop-color':'#2cc7ff','stop-opacity':'0.2'}),
   svgEl('stop',{offset:'100%','stop-color':'#2cc7ff','stop-opacity':'0'})),
  svgEl('filter',{id:'gp-learn-eye-glow',x:'-60%',y:'-60%',width:'220%',height:'220%'},
   svgEl('feGaussianBlur',{stdDeviation:'3.2',result:'blur1'}),
   svgEl('feGaussianBlur',{stdDeviation:'1.2',result:'blur2'}),
   svgEl('feMerge',{},svgEl('feMergeNode',{in:'blur1'}),svgEl('feMergeNode',{in:'blur2'}),svgEl('feMergeNode',{in:'SourceGraphic'}))),
  svgEl('filter',{id:'gp-learn-soft-shadow',x:'-30%',y:'-30%',width:'160%',height:'160%'},
   svgEl('feGaussianBlur',{stdDeviation:'3.2'})));
 return svgEl('svg',{class:'gp-learn-robot',viewBox:'0 0 250 205','aria-hidden':'true'},
  defs,
  svgEl('circle',{cx:134,cy:112,r:100,fill:'url(#gp-learn-robot-halo)'}),
  svgEl('ellipse',{cx:128,cy:192,rx:62,ry:9,fill:'#030816',opacity:'0.78',filter:'url(#gp-learn-soft-shadow)'}),
  // Upper-left neon accent streaks matching reference
  svgEl('path',{d:'M27 48 56 68',stroke:'#55ffe6','stroke-width':'3.4','stroke-linecap':'round',filter:'url(#gp-learn-eye-glow)'}),
  svgEl('path',{d:'M46 27 66 47',stroke:'#4ac4ff','stroke-width':'2.4','stroke-linecap':'round',filter:'url(#gp-learn-eye-glow)',opacity:'0.95'}),
  svgEl('circle',{cx:24,cy:96,r:1.8,fill:'#6bf4ff',opacity:'0.88'}),
  svgEl('circle',{cx:207,cy:45,r:1.6,fill:'#9ae0ff',opacity:'0.8'}),
  svgEl('circle',{cx:214,cy:105,r:1.9,fill:'#55f6df',opacity:'0.75'}),
  svgEl('circle',{cx:48,cy:134,r:1.5,fill:'#6bf4ff',opacity:'0.75'}),
  // Far-left arm reaching to left edge of book
  svgEl('path',{d:'M97 125C79 130 71 142 78 156',fill:'none',stroke:'url(#gp-learn-arm-r)','stroke-width':'15','stroke-linecap':'round'}),
  svgEl('circle',{cx:78,cy:154,r:8.5,fill:'#c8dff9',stroke:'#6d90c7','stroke-width':'1'}),
  // Torso with specular & neck shadow
  svgEl('path',{d:'M96 121C94 113 176 113 174 121L168 172C162 188 104 188 98 172Z',fill:'url(#gp-learn-torso)'}),
  svgEl('path',{d:'M98 124C108 118 160 118 170 124L165 170C156 182 110 182 101 170Z',fill:'url(#gp-learn-bounce)'}),
  svgEl('ellipse',{cx:135,cy:119,rx:27,ry:8,fill:'#162646',opacity:'0.85'}),
  // Left ear-pod (partially behind head in 3/4 view)
  svgEl('rect',{x:80,y:68,width:14,height:30,rx:7,fill:'#273d66',stroke:'#6385be','stroke-width':'1.2'}),
  svgEl('rect',{x:83,y:74,width:4.5,height:18,rx:2.2,fill:'#58f3ff',filter:'url(#gp-learn-eye-glow)'}),
  // 3D Head shell + cyan bounce light + specular forehead highlight
  svgEl('rect',{x:88,y:39,width:94,height:79,rx:37,fill:'url(#gp-learn-shell)'}),
  svgEl('rect',{x:88,y:39,width:94,height:79,rx:37,fill:'url(#gp-learn-bounce)'}),
  svgEl('ellipse',{cx:116,cy:49,rx:22,ry:7,fill:'#ffffff',opacity:'0.45',transform:'rotate(-12 116 49)'}),
  // Contact shadow from mortarboard onto top of helmet
  svgEl('path',{d:'M94 50C114 42 154 42 175 49L170 57C150 51 116 51 97 58Z',fill:'#1c3158',opacity:'0.45',filter:'url(#gp-learn-soft-shadow)'}),
  // Dark glossy visor bezel & glass screen
  svgEl('rect',{x:93,y:54,width:73,height:51,rx:21,fill:'#1e3257'}),
  svgEl('rect',{x:95,y:55,width:69,height:49,rx:19,fill:'url(#gp-learn-visor)',stroke:'#5c7fb8','stroke-width':'1.2'}),
  svgEl('path',{d:'M100 66C101 58 112 57 148 58C156 58 160 63 160 70C144 65 117 65 100 72Z',fill:'url(#gp-learn-visor-sheen)'}),
  // Glowing cyan eyes & smile
  svgEl('g',{filter:'url(#gp-learn-eye-glow)'},
   svgEl('rect',{x:108,y:68,width:10.5,height:17.5,rx:5.25,fill:'#88fcff'}),
   svgEl('rect',{x:135,y:68,width:12,height:18.5,rx:6,fill:'#88fcff'}),
   svgEl('path',{d:'M120 90Q128 95.5 135 90',fill:'none',stroke:'#6ef7ff','stroke-width':'2.7','stroke-linecap':'round'})),
  // Right ear-pod (chunky 3D headphone cup)
  svgEl('ellipse',{cx:181,cy:83,rx:13,ry:19,fill:'#8aaad9',stroke:'#e6f1ff','stroke-width':'1.2'}),
  svgEl('ellipse',{cx:182,cy:83,rx:9.5,ry:15,fill:'#24395f'}),
  svgEl('ellipse',{cx:183,cy:83,rx:6.5,ry:10.5,fill:'#101e38'}),
  svgEl('path',{d:'M181 73A7 10 0 0 1 181 93',fill:'none',stroke:'#5bf4ff','stroke-width':'2.6','stroke-linecap':'round',filter:'url(#gp-learn-eye-glow)'}),
  // Graduation cap (3D skullcap + beveled diamond board + tassel)
  svgEl('path',{d:'M96 42C105 26 164 25 174 40L170 52C149 46 117 46 98 53Z',fill:'url(#gp-learn-cap-base)'}),
  svgEl('path',{d:'M67 28 136 8 205 26 134 48Z',fill:'#0e1a33'}),
  svgEl('path',{d:'M67 26 136 7 205 24 134 45Z',fill:'url(#gp-learn-cap-top)',stroke:'#6c96db','stroke-width':'1.2'}),
  svgEl('path',{d:'M69 27 134 45 203 25',fill:'none',stroke:'#476aa8','stroke-width':'1.6'}),
  svgEl('ellipse',{cx:136,cy:26,rx:5,ry:2.5,fill:'#88b1f2'}),
  svgEl('path',{d:'M136 26Q171 26 190 36L193 64',fill:'none',stroke:'#65d8ff','stroke-width':'2.3','stroke-linecap':'round'}),
  svgEl('path',{d:'M193 62 188 76M193 62 193 77M193 62 198 76',fill:'none',stroke:'#7ce8ff','stroke-width':'2','stroke-linecap':'round'}),
  // Volumetric light glow radiating up from open book
  svgEl('path',{d:'M64 136 112 150 162 131 154 96 74 98Z',fill:'url(#gp-learn-book-glow)'}),
  // Open 3D Book (hardcover, fanned page thickness, curved luminous sheets)
  svgEl('path',{d:'M63 139 112 153 110 189 65 173Z',fill:'#12284d',stroke:'#2c518a','stroke-width':'1'}),
  svgEl('path',{d:'M112 153 162 134 157 170 110 189Z',fill:'#193769',stroke:'#3663a6','stroke-width':'1'}),
  // Page stack thickness edges
  svgEl('path',{d:'M67 166Q89 170 110 183L111 177Q90 164 68 160Z',fill:'#5c95c9'}),
  svgEl('path',{d:'M110 183Q133 168 155 163L154 157Q132 162 111 177Z',fill:'#4d84b8'}),
  // Curved glowing top sheets
  svgEl('path',{d:'M68 133Q91 134 112 148L110 179Q90 166 68 162Z',fill:'url(#gp-learn-page-l)'}),
  svgEl('path',{d:'M112 148Q134 130 158 128L154 160Q132 164 110 179Z',fill:'url(#gp-learn-page-r)'}),
  svgEl('path',{d:'M112 148 110 185',stroke:'#7cf4ff','stroke-width':'2.4','stroke-linecap':'round',filter:'url(#gp-learn-eye-glow)'}),
  svgEl('path',{d:'M76 143 102 151M76 150 101 158M77 157 96 163M120 149 147 140M119 156 146 147M119 163 141 155',stroke:'#4789c2','stroke-width':'1.5','stroke-linecap':'round',opacity:'0.45'}),
  // Foreground right arm + joint + rounded mitt supporting the right side of the book
  svgEl('path',{d:'M170 127C184 138 175 157 150 160',fill:'none',stroke:'url(#gp-learn-arm-r)','stroke-width':'16','stroke-linecap':'round'}),
  svgEl('path',{d:'M166 131C177 139 171 152 154 156',fill:'none',stroke:'#ffffff','stroke-width':'4','stroke-linecap':'round',opacity:'0.35'}),
  svgEl('circle',{cx:174,cy:143,r:5.8,fill:'#273e69'}),
  svgEl('ellipse',{cx:149,cy:160,rx:10,ry:8.5,fill:'#e3efff',stroke:'#7ea2d9','stroke-width':'1.1'}));
}
const sidebarIconPaths={
 home:'M3 10 12 3l9 7M5 9v12h5v-7h4v7h5V9',
 learn:'M12 5v16M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2ZM6 8v5m12-5v5',
 code:'m8 8-4 4 4 4m8-8 4 4-4 4m-3-10-2 20',
 vault:'M3 6c0-5 18-5 18 0s-18 5-18 0Zm0 0v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0',
 mentor:'M12 2v4M8 2h4M7 7h10a4 4 0 0 1 4 4v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-7a4 4 0 0 1 4-4Zm1 6v2m8-2v2M1 12v5m22-5v5',
 people:'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM1 21v-3a6 6 0 0 1 12 0v3Zm15-17a4 4 0 0 1 0 8m0 3a6 6 0 0 1 6 6',
 career:'M8 6V3h8v3M3 7h18v14H3ZM3 10l9 5 9-5m-11 4h4',
 projects:'M2 7V4h7l3 3h9v14H2ZM2 10h21l-3 11H2',
 interview:'M8 5a4 4 0 0 1 8 0v7a4 4 0 0 1-8 0ZM5 10v2a7 7 0 0 0 14 0v-2m-7 9v4m-4 0h8',
 events:'M3 5h18v16H3ZM7 2v6m10-6v6M3 10h18m-14 4h2m4 0h2m-8 4h2m4 0h2',
 admin:'M4 21V9l8-6 8 6v12M9 21v-6h6v6M8 10h1m6 0h1',
 more:'M3 12h1m7 0h1m7 0h1',
 help:'M9 8a3 3 0 1 1 5 2l-2 2v2m0 3v1M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20',
 analytics:'M4 20V11m5 9V5m5 15v-7m5 7V8',
 reports:'M7 3h7l5 5v13H7ZM14 3v5h5M10 13h6m-6 4h4m-4-8h1',
 ai:'M12 3v3m0 12v3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M3 12h3m12 0h3M5.6 18.4l2.1-2.1m8.6-8.6 2.1-2.1M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
 college:'M3 10h18M5 10v9m4-9v9m6-9v9m4-9v9M2 19h20M12 3 3 8h18Z'
};
function buildAlgonixSidebar({ activeKey = '', themeTarget = document.body } = {}) {
 const side=node('aside',null,'gp-sidebar');side.setAttribute('aria-label','AlgoPrix sidebar');
 const brand=link('','/','gp-brand');const mark=node('span',null,'gp-logo');const logo=document.createElement('img');logo.src='/algonix-logo.png?v=20261210';logo.alt='AlgoPrix';mark.append(logo);brand.append(mark);side.append(brand);
 function icon(name){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',sidebarIconPaths[name]);svg.append(path);return svg;}
 function navItem(name,title,url){const active=name===activeKey;const a=link('',url,active?'gp-active':'');a.dataset.navKey=name;a.append(icon(name),node('span',title));if(active)a.setAttribute('aria-current','page');return a;}
 const nav=node('nav');nav.setAttribute('aria-label','Main navigation');
 const adminItem=navItem('admin','Admin Dashboard','/admin');adminItem.hidden=true;adminItem.classList.add('gp-admin-dashboard-link');nav.append(adminItem);
 for(const [name,title,url] of [['home','Home','/'],['learn','Learn','/learn'],['code','Practice','/practice/dsa'],['vault','Pattern Vault','/patterns'],['mentor','AI Mentor','/mentor'],['people','Community','/community'],['career','Career Hub','/career'],['projects','Projects','/projects'],['interview','Interview Room','/interviews'],['events','Events','/events']])nav.append(navItem(name,title,url));
 nav.append(node('div',null,'gp-nav-divider'),navItem('more','More','/help'));side.append(nav);
 const bottom=node('div',null,'gp-sidebar-bottom');const rewards=link('','/rewards','gp-rewards');const rewardTop=node('div',null,'gp-rewards-top');const rewardCoin=node('span',null,'gp-reward-coin');rewardCoin.append(algonixCoin());rewardTop.append(rewardCoin);const rewardText=node('div');const rewardStrong=node('strong','AlgoCoins');const rewardSmall=node('small','Sign in to earn');rewardText.append(rewardStrong,rewardSmall);rewardTop.append(rewardText);rewards.append(rewardTop,node('span','View Rewards →','gp-rewards-link'));bottom.append(rewards);
 const utility=node('nav');utility.setAttribute('aria-label','Help');utility.append(navItem('help','Help','/help'));bottom.append(utility);
 const theme=node('button',null,'gp-theme-control');theme.type='button';theme.append(node('span','☾'),node('span','Dark'),node('span','⌄'));
 function applyTheme(light){themeTarget.classList.toggle('gp-light',light);theme.children[0].textContent=light?'☀':'☾';theme.children[1].textContent=light?'Light':'Dark';theme.setAttribute('aria-pressed',String(light));theme.setAttribute('aria-label',light?'Switch to dark theme':'Switch to light theme');}
 try{applyTheme(localStorage.getItem('algonix-theme')==='light');}catch{applyTheme(false);}
 theme.addEventListener('click',()=>{const light=!themeTarget.classList.contains('gp-light');applyTheme(light);try{localStorage.setItem('algonix-theme',light?'light':'dark');}catch{}});bottom.append(theme);side.append(bottom);
 return { side, rewardStrong, rewardSmall, revealAdmin(){adminItem.hidden=false;} };
}
function routeSidebarKey(path) {
 if(path==='/') return 'home';
 if(path==='/learn') return 'learn';
 if(path.startsWith('/practice') || path.startsWith('/cohorts/basic-dsa') || path==='/playground') return 'code';
 if(path==='/patterns') return 'vault';
 const map={'/mentor':'mentor','/community':'people','/career':'career','/projects':'projects','/interviews':'interview','/events':'events','/admin':'admin','/help':'help'};
 return map[path] || '';
}
/**
 * Apply TPO navigation links and bottom college badge inside the student-styled sidebar.
 */
export function setCollegeNavigation(side, { collegeName, activeTab } = {}) {
 side.classList.add('college-sidebar');
 if (!side) return;
 if (collegeName) side.dataset.collegeName = collegeName;
 if (activeTab) side.dataset.tpoTab = activeTab;
 const resolvedCollege = side.dataset.collegeName || 'AlgoPrix Demo College';
 side.querySelector('.gp-brand')?.setAttribute('href', '/college');
 function tpoIcon(name){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',sidebarIconPaths[name]||sidebarIconPaths.home);svg.append(p);return svg;}
 const mainNav = side.querySelector('nav[aria-label="Main navigation"]');
 const onCollege = location.pathname.replace(/\/$/, '') === '/college';
 const currentKey = side.dataset.tpoTab || (onCollege ? (location.hash.slice(1) || 'dashboard') : '');
 if (mainNav) {
  const items = [
   ['dashboard', 'home', 'Dashboard', '/college'],
   ['students', 'people', 'Students', '/college#students'],
   ['cohorts', 'learn', 'Cohorts', '/college#cohorts'],
   ['jobs', 'career', 'Jobs & Hiring', '/college#jobs'],
   ['analytics', 'analytics', 'Analytics', '/college#analytics'],
   ['reports', 'reports', 'Reports', '/college#reports'],
   ['ai', 'ai', 'AI Insights', '/college#ai']
  ];
  mainNav.replaceChildren(...items.map(([key, iconName, title, href]) => {
   const isCurrent = onCollege && currentKey === key;
   const a = link('', href, isCurrent ? 'gp-active' : '');
   a.dataset.navKey = key;
   a.append(tpoIcon(iconName), node('span', title));
   if (isCurrent) a.setAttribute('aria-current', 'page');
   return a;
  }));
 }
 const bottom = side.querySelector('.gp-sidebar-bottom');
 if (bottom) {
  const existing = bottom.querySelector('.tpo-college-card');
  if (existing) {
   existing.querySelector('strong').textContent = resolvedCollege;
   existing.setAttribute('aria-label', resolvedCollege + ' · College Admin');
   return;
  }
  bottom.querySelector('.gp-rewards')?.remove();
  const card = node('button', null, 'gp-rewards tpo-college-card');
  card.type = 'button';
  card.setAttribute('aria-label', resolvedCollege + ' · College Admin');
  const top = node('div', null, 'gp-rewards-top');
  const badge = node('span', null, 'tpo-college-icon');
  badge.append(tpoIcon('college'));
  const text = node('div', null, 'tpo-college-copy');
  text.append(node('strong', resolvedCollege), node('small', 'College Admin'));
  top.append(badge, text);
  card.append(top);
  if (!onCollege) card.addEventListener('click', () => { location.href = '/college#college'; });
  bottom.prepend(card);
 }
}
/**
 * Mount the locked AlgoPrix sidebar and shared shell on section pages outside Home/Learn programmes.
 */
export function mountAlgonixSidebar() {
 if (!document.querySelector('link[href^="/guest-programmes.css"]')) {
  const stylesheet=document.createElement('link');
  stylesheet.rel='stylesheet';stylesheet.href='/guest-programmes.css';
  document.head.append(stylesheet);
 }
 if(document.querySelector('.gp-sidebar')) return;
 const { side, rewardStrong, rewardSmall, revealAdmin } = buildAlgonixSidebar({ activeKey: routeSidebarKey(location.pathname), themeTarget: document.body });
 document.body.prepend(side);
 document.body.classList.add('algonix-shell');
 const header=document.querySelector('body > header');
 if(header && !header.querySelector('.algonix-menu-btn')){
  const menu=node('button','☰','algonix-menu-btn');
  menu.type='button';
  menu.setAttribute('aria-label','Toggle navigation');
  menu.setAttribute('aria-expanded','false');
  menu.addEventListener('click',()=>{const open=side.classList.toggle('gp-open');menu.setAttribute('aria-expanded',String(open));});
  document.addEventListener('click',e=>{if(side.classList.contains('gp-open') && !side.contains(e.target) && e.target!==menu){side.classList.remove('gp-open');menu.setAttribute('aria-expanded','false');}});
  header.prepend(menu);
 }
 fetch('/api/platform/me?summary=1').then(r=>r.ok?r.json():null).then(data=>{
  if(!data)return;
  if(data.user?.role==='tpo')setCollegeNavigation(side);
  rewardStrong.textContent=data.coins+' AlgoCoins';
  rewardSmall.textContent='Earned from milestones';
  if(data.permissions?.includes('analytics.manage'))revealAdmin();
 }).catch(()=>{}).finally(()=>{side.dataset.authReady='1';});
}
async function init(){
 const params=new URLSearchParams(location.search);
 if(location.pathname!=='/learn' || location.hash || params.has('signin') || params.has('signup') || params.has('next'))return;
 let signedInUser=null, platformData=null;
 try {
  if(params.get('signedout')==='1'){
   const response=await fetch('/api/auth/me');
   if(response.ok){
    const identity=await response.json();
    const logoutReq=await fetch('/api/auth/logout',{method:'POST',headers:{'X-CSRF-Token':identity.csrfToken}});
    if(!logoutReq.ok)throw new Error('Sign out failed');
    try{localStorage.removeItem('algoprix-home-cache');}catch{}
    location.replace(location.pathname);return;
   }
  } else {
   const response=await fetch('/api/platform/me?summary=1');
   if(response.ok){
    platformData=await response.json();
    signedInUser=platformData.user;
   } else if(response.status===503){
    const authRes=await fetch('/api/auth/me');
    if(authRes.ok)signedInUser=(await authRes.json()).user;
    else if(authRes.status!==401 && authRes.status!==503)return;
   } else if(response.status!==401)return;
  }
 } catch { return; }
 if(signedInUser?.role==='tpo'){location.replace('/college');return;}
 const root=node('div',null,'gp-root');
 const { side, rewardStrong, rewardSmall, revealAdmin } = buildAlgonixSidebar({ activeKey: 'learn', themeTarget: root });
 if(signedInUser?.role==='tpo')setCollegeNavigation(side);
 const main=node('main',null,'gp-main');const top=node('div',null,'gp-top');const search=node('input');search.type='search';search.placeholder='Search for a question, topic, or help…';search.setAttribute('aria-label','Search programmes');top.append(search);
 if(signedInUser){const notification=node('button',null,'gp-notification');notification.type='button';notification.setAttribute('aria-label','Notifications');const dot=node('span',null,'gp-notification-dot');dot.hidden=true;notification.append(algonixIcon('bell'),dot);notification.addEventListener('click',()=>location.href='/notifications');const avatar=node('button',(signedInUser.name||signedInUser.email||'U').trim().charAt(0).toUpperCase(),'gp-user-avatar');avatar.type='button';avatar.setAttribute('aria-label','Profile');top.append(notification,avatar);setProfileMenu(avatar,signedInUser);}else top.append(link('Sign in','/learn?signin=1'),link('Create account','/learn?signup=1','gp-signup'));main.append(top);
 const hero=node('section',null,'gp-learn-hero');const heading=node('div',null,'gp-learn-heading');heading.append(node('h1','Learn'),node('p',signedInUser?'Discover programmes and access your enrolled learning.':'Discover programmes and choose the right learning path.'));
 hero.append(buildLearnMountains(),heading,buildLearnRobot());main.append(hero);
 const tabs=node('div',null,'gp-learn-tabs');const exploreTab=node('button','◉  Explore All','gp-learn-tab gp-tab-active');exploreTab.type='button';tabs.append(exploreTab);let purchasedTab=null;if(signedInUser){purchasedTab=node('button','✓  Purchased','gp-learn-tab');purchasedTab.type='button';tabs.append(purchasedTab);}main.append(tabs);
 const accessNote=node('p','ⓘ   All programmes offered by AlgoPrix, regardless of your current access.','gp-access-note');main.append(accessNote);
 const grid=node('section',null,'gp-grid');grid.setAttribute('aria-label','Programmes');
 const enrolledIds = new Set(Array.isArray(signedInUser?.enrolledProgrammes) ? signedInUser.enrolledProgrammes : []);
 const authCtx = { signedInUser, enrolledIds, permissions: new Set(signedInUser?.permissions || []) };
 for(const p of programmes){
  const card=node('article',null,'gp-card gp-reference-card '+p.color);if(p.name==='Advanced'||p.name==='Expert')card.classList.add('gp-dense-card');
  const artwork=node('div',null,'gp-coded-art');artwork.setAttribute('aria-hidden','true');
  const screen=node('div',null,'gp-coded-screen');screen.append(node('span',p.name==='Expert'?'★':'‹/›'));for(let i=0;i<3;i++)screen.append(node('i'));artwork.append(screen,node('div',null,'gp-coded-base'),node('div',null,'gp-coded-book'));
  const content=node('div',null,'gp-reference-content');content.append(node('span',p.badge,'gp-level-badge'),node('h2',p.name),node('p',p.subtitle,'gp-card-description'));
  const contents=node('div',null,'gp-reference-topics');contents.setAttribute('aria-label','What you’ll learn in '+p.name);
  for(const [title,...items] of p.groups){const group=node('section');group.append(node('h3',title));const list=node('ul');items.forEach(text=>list.append(node('li',text)));group.append(list);contents.append(group);}
  content.append(contents);
  const button=node('button','Explore Programme  →','gp-cta');button.type='button';button.setAttribute('aria-label','Explore '+p.name+' programme');button.addEventListener('click',()=>explore(p,preview,authCtx));
  card.append(artwork,content,button);grid.append(card);
 }
 const preview=node('section',null,'gp-programme-preview');preview.tabIndex=-1;preview.hidden=true;preview.setAttribute('aria-label','Programme content');
 const empty=node('p','No matching programmes. Try another topic.','gp-empty');empty.hidden=true;main.append(grid,empty,preview);
 exploreTab.addEventListener('click',()=>{exploreTab.classList.add('gp-tab-active');purchasedTab?.classList.remove('gp-tab-active');grid.hidden=false;empty.hidden=true;accessNote.textContent='ⓘ   All programmes offered by AlgoPrix, regardless of your current access.';});
 purchasedTab?.addEventListener('click',()=>{purchasedTab.classList.add('gp-tab-active');exploreTab.classList.remove('gp-tab-active');grid.hidden=true;empty.hidden=false;empty.textContent='Purchased programme tracking is not connected yet.';accessNote.textContent='ⓘ   Your purchased programmes will appear here when enrolment is enabled.';});
 search.addEventListener('input',()=>{let count=0;for(const card of grid.children){card.hidden=!card.textContent.toLowerCase().includes(search.value.trim().toLowerCase());if(!card.hidden)count++;}empty.hidden=count!==0;});
 const footer=node('section',null,'gp-footer gp-level-progress');const progressTitle=node('strong','◎  Progress through each level as your skills develop.');const progressTrack=node('div',null,'gp-progress-track');
 programmes.forEach((programme,index)=>{const level=node('button',programme.name,'gp-progress-level '+programme.color);level.type='button';level.setAttribute('aria-label','Explore '+programme.name+' programme');level.addEventListener('click',()=>explore(programme,preview,authCtx));progressTrack.append(level);if(index<programmes.length-1)progressTrack.append(node('span','→','gp-progress-arrow'));});footer.append(progressTitle,progressTrack);main.append(footer);
 const requestedProgramme=params.get('programme');
 if(requestedProgramme){const requested=programmes.find(item=>(item.name==='Basic'?'basic-dsa':item.name.toLowerCase())===requestedProgramme);if(requested)explore(requested,preview,authCtx);}
 if(signedInUser){
  if(platformData){
   rewardStrong.textContent=platformData.coins+' AlgoCoins';
   rewardSmall.textContent='Earned from milestones';
   if(platformData.permissions?.includes('analytics.manage'))revealAdmin();
   const notif=top.querySelector('.gp-notification');
   if(notif && platformData.notifications?.some(item=>!item.read)){notif.title='Unread notifications';const dot=notif.querySelector('.gp-notification-dot');if(dot)dot.hidden=false;}
  }
 }
 side.dataset.authReady='1';
 root.append(side,main);document.body.append(root);document.body.classList.add('gp-guest');document.title='Explore Programmes · AlgoPrix';
}
init();

let learnTransition = false;
let inlineLearnView = null;
document.addEventListener('click', async event => {
 const link = event.target.closest('a[href],button[data-feature="Learn"]');
 if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
 const url = new URL(link.matches('button') ? '/learn' : link.href, location.href);
 if (url.origin !== location.origin || url.pathname !== '/learn' || url.search || url.hash || link.target === '_blank') return;
 event.preventDefault();event.stopImmediatePropagation();
 if (learnTransition || (location.pathname === '/learn' && !location.search && !location.hash)) return;
 learnTransition = true;
 const origin = { url:location.href, title:document.title, classes:document.body.className, scroll:window.scrollY };
 try {
  if (!document.querySelector('link[href^="/guest-programmes.css"]')) {
   await new Promise((resolve,reject) => {
    const css=document.createElement('link');css.rel='stylesheet';css.href='/guest-programmes.css';
    css.onload=resolve;css.onerror=reject;document.head.append(css);
   });
  }
  history.pushState({inlineLearn:true},'', '/learn');
  if (inlineLearnView) {
   inlineLearnView.root.hidden=false;document.body.classList.add('gp-guest');
   document.title='Explore Programmes · AlgoPrix';
  } else {
   const before=new Set(document.querySelectorAll('.gp-root'));
   await init();
   const root=[...document.querySelectorAll('.gp-root')].find(item=>!before.has(item));
   if(!root)throw new Error('Unable to load Learn');
   inlineLearnView={root,origin};
  }
  window.scrollTo(0,0);
 } catch {
  history.replaceState(null,'',origin.url);
  location.assign('/learn');
 } finally {learnTransition=false;}
},true);
window.addEventListener('popstate',()=>{
 if(!inlineLearnView)return;
 const {root,origin}=inlineLearnView;
 if(location.href===origin.url){
  root.hidden=true;document.body.className=origin.classes;document.title=origin.title;
  window.scrollTo(0,origin.scroll);
 } else if(location.pathname==='/learn'&&!location.search&&!location.hash){
  root.hidden=false;document.body.classList.add('gp-guest');document.title='Explore Programmes · AlgoPrix';window.scrollTo(0,0);
 }
});
