import { mountAlgonixSidebar } from '/guest-programmes.js';
const learnParams = new URLSearchParams(location.search);
if (!location.hash) document.body.classList.add('learn-programmes-only');
if (location.hash || learnParams.has('signin') || learnParams.has('signup') || learnParams.has('next')) mountAlgonixSidebar();
const $ = selector => document.querySelector(selector);
let course, user = null, csrf = '', progress = { completed: [] }, signup = false, studentLogin = false, busy = false;
const emailLabel=document.querySelector('#email').closest('label'),collegeLabel=document.createElement('label'),registrationLabel=document.createElement('label'),collegeInput=document.createElement('input'),registrationInput=document.createElement('input'),studentMode=document.createElement('button');
const roleChoice=document.createElement('div'); roleChoice.className='role-choice'; roleChoice.setAttribute('aria-label','Choose account type');
const studentRole=document.createElement('button'), adminRole=document.createElement('button'); studentRole.type=adminRole.type='button'; studentRole.textContent='Student'; adminRole.textContent='Administrator'; roleChoice.append(studentRole,adminRole); document.querySelector('#auth-title').after(roleChoice);
collegeLabel.textContent='College code';collegeInput.maxLength=16;collegeInput.autocomplete='organization';collegeLabel.append(collegeInput);collegeLabel.hidden=true;
registrationLabel.textContent='Registration number';registrationInput.maxLength=50;registrationInput.autocomplete='username';registrationLabel.append(registrationInput);registrationLabel.hidden=true;
emailLabel.before(collegeLabel,registrationLabel);studentMode.type='button';studentMode.textContent='Use student login';$('#mode').after(studentMode);studentMode.hidden=true;$('#mode').hidden=true;
function chooseRole(student) { studentLogin=student; studentRole.classList.toggle('active',student); adminRole.classList.toggle('active',!student); collegeLabel.hidden=true; registrationLabel.hidden=!student; emailLabel.hidden=student; collegeInput.required=false; registrationInput.required=student; $('#email').required=!student; $('#auth-error').textContent=''; if(student) { signup=false; $('#auth-title').textContent='Student sign in'; $('#submit').textContent='Sign in'; } else $('#auth-title').textContent=signup?'Create administrator account':'Administrator sign in'; }
studentRole.addEventListener('click',()=>chooseRole(true)); adminRole.addEventListener('click',()=>chooseRole(false));
async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...options.headers } });
  const data = await response.json(); if (!response.ok) { const error = new Error(data.error || 'Request failed.'); error.status = response.status; throw error; } return data;
}
function el(tag, text, className) { const node = document.createElement(tag); if (text) node.textContent = text; if (className) node.className = className; return node; }
function selected() { return course.lessons.find(item => item.id === location.hash.slice(1)) || course.lessons[0]; }
function account() { $('#identity').textContent = user ? user.name : 'Guest learner'; $('#account').hidden = Boolean(user); $('#logout').hidden = !user; }
function render() {
  if (!course) return;
  const lesson = selected();
  $('#summary').textContent = user ? `${progress.completed.length} of ${course.lessons.length} lessons complete` : 'Browse freely. Sign in to save progress.';
  $('#progress').value = progress.completed.length / course.lessons.length * 100;
  $('#lessons').replaceChildren(...course.lessons.map((item, index) => { const link = el('a', `${progress.completed.includes(item.id) ? '✓' : index + 1}  ${item.title}`); link.href = `#${item.id}`; if (item.id === lesson.id) { link.className = 'selected'; link.setAttribute('aria-current', 'page'); } return link; }));
  const article = $('#lesson'); article.replaceChildren(el('p', `${lesson.topic.toUpperCase()} · ${lesson.minutes} MIN READ`, 'eyebrow'), el('h2', lesson.title), ...lesson.paragraphs.map(text => el('p', text)));
  const pre = el('pre'); pre.append(el('code', lesson.example)); article.append(pre);
  const field = el('fieldset'); field.append(el('legend', 'Check your understanding'), el('p', lesson.question)); const answers = el('div', '', 'answers'); const feedback = el('p'); feedback.setAttribute('role', 'status');
  lesson.options.forEach((option, index) => { const button = el('button', option); button.addEventListener('click', () => { answers.querySelectorAll('button').forEach((item, i) => { item.disabled = true; if (i === lesson.answer) item.className = 'correct'; }); if (index !== lesson.answer) button.className = 'wrong'; feedback.textContent = `${index === lesson.answer ? 'Correct.' : 'Not quite.'} ${lesson.explanation}`; }); answers.append(button); }); field.append(answers, feedback); article.append(field);
  const actions = el('div', '', 'lesson-actions'); const completed = progress.completed.includes(lesson.id); const save = el('button', user ? completed ? 'Mark as incomplete' : 'Mark lesson complete' : 'Sign in to save progress', 'primary'); save.disabled = busy;
  save.addEventListener('click', async () => {
    if (!user) { $('#auth').showModal(); return; }
    busy = true; save.disabled = true; $('#status').textContent = 'Saving…';
    try { progress = await api(`/api/learn/lessons/${lesson.id}`, { method: 'PUT', body: JSON.stringify({ completed: !completed }) }); $('#status').textContent = 'Progress saved to your account.'; }
    catch (error) { $('#status').textContent = error.message; if (error.status === 401) { user = null; csrf = ''; progress = { completed: [] }; try { localStorage.removeItem('algoprix-home-cache'); } catch {} account(); } }
    finally { busy = false; render(); }
  }); actions.append(save); const next = course.lessons[course.lessons.indexOf(lesson) + 1]; if (next) { const link = el('a', 'Next lesson'); link.href = `#${next.id}`; actions.append(link); } else actions.append(el('span', 'You’ve reached the final lesson.')); article.append(actions);
}
window.addEventListener('hashchange', render);
$('#account').addEventListener('click', () => $('#auth').showModal());
$('#cancel').addEventListener('click', () => $('#auth').close());
$('#mode').addEventListener('click', () => { signup = !signup; $('#auth-title').textContent = signup ? 'Create your account' : 'Welcome back'; $('#submit').textContent = signup ? 'Create account' : 'Sign in'; $('#mode').textContent = signup ? 'I already have an account' : 'Create an account'; $('#name-label').hidden = !signup; $('#name').required = signup; $('#password').minLength = signup ? 12 : 1; $('#password').autocomplete = signup ? 'new-password' : 'current-password'; $('#auth-error').textContent = ''; });
$('#auth-form').addEventListener('submit', async event => {
  event.preventDefault(); $('#submit').disabled = true; $('#auth-error').textContent = '';
  try { const result = await api(`/api/auth/${signup ? 'signup' : 'login'}`, { method: 'POST', body: JSON.stringify(studentLogin?{registrationNumber:registrationInput.value,password:$('#password').value}:{name:$('#name').value,email:$('#email').value,password:$('#password').value}) }); user = result.user; csrf = result.csrfToken; progress = { completed: [] }; try { localStorage.setItem('algoprix-home-cache', JSON.stringify({ user: { id: user.id, name: user.name, email: user.email, role: user.role } })); } catch {} account(); $('#password').value = ''; $('#auth').close(); if(user.mustChangePassword){location.href='/account-security?required=1';return;} if(user.role==='tpo'){location.replace('/college');return;} const destination = new URLSearchParams(location.search).get('next'); if (['cohorts/basic-dsa','practice','practice/dsa','projects','community','career','interviews','events','mentor','profile','settings','rewards','notifications','admin','help'].includes(destination)) { const problem = new URLSearchParams(location.search).get('problem'); location.href = '/' + destination + (['practice/dsa','cohorts/basic-dsa'].includes(destination) && /^[a-z][a-z0-9-]{0,79}$/.test(problem || '') ? '#' + problem : ''); return; } try { progress = await api('/api/learn/progress'); } catch (error) { $('#status').textContent = error.message; } render(); }
  catch (error) { $('#auth-error').textContent = error.message; } finally { $('#submit').disabled = false; }
});
$('#logout').addEventListener('click', async () => { $('#logout').disabled = true; try { await api('/api/auth/logout', { method: 'POST' }); user = null; csrf = ''; progress = { completed: [] }; try { localStorage.removeItem('algoprix-home-cache'); } catch {} account(); render(); $('#status').textContent = 'Signed out.'; } catch (error) { $('#status').textContent = error.message; } finally { $('#logout').disabled = false; } });
chooseRole(true);
async function init() {
  try { const result = await api('/api/auth/me'); user = result.user; csrf = result.csrfToken; if (user?.role === 'tpo') { location.replace('/college'); return; } } catch (error) { if (error.status === 401) { try { localStorage.removeItem('algoprix-home-cache'); } catch {} } else { $('#status').textContent = error.message; } }
  try { course = await api('/api/learn/course'); render(); } catch (error) { $('#lesson').textContent = 'Could not load lessons. Refresh to retry.'; $('#status').textContent = error.message; return; }
  if (user) { account(); try { progress = await api('/api/learn/progress'); } catch (error) { $('#status').textContent = error.message; } render(); }
}
init().finally(() => document.body.classList.add('session-ready'));
if (new URLSearchParams(location.search).get('signin') === '1') { chooseRole(true); $('#auth').showModal(); }
if (new URLSearchParams(location.search).get('signup') === '1') { $('#mode').click(); $('#auth').showModal(); }
