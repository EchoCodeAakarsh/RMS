const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
};
const seed = [
  { name: 'Antwan Gobert', id: 'ST-1001', group: 'Science', marks: 92 },
  { name: 'Maria Lopez', id: 'ST-1002', group: 'Commerce', marks: 78 },
  { name: 'Rahul Verma', id: 'ST-1003', group: 'Science', marks: 54 },
  { name: 'Sara Khan', id: 'ST-1004', group: 'Arts', marks: 88 },
  { name: 'John Miller', id: 'ST-1005', group: 'Commerce', marks: 35 },
  { name: 'Priya Singh', id: 'ST-1006', group: 'Science', marks: 95 }
];
let students = store.get('emedley_students', seed);
let sortDesc = false, filter = '';
const status = m => m >= 60 ? ['Pass', 'p'] : m >= 40 ? ['Warning', 'w'] : ['Fail', 'f'];
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 1800) };
const saveStudents = () => store.set('emedley_students', students);

// ---------- header ----------
$('#date').textContent = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
function setTheme(t) { document.documentElement.dataset.theme = t; $('#theme').textContent = t === 'dark' ? '☀' : '☾'; store.set('emedley_theme', t) }
setTheme(store.get('emedley_theme', matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'));
$('#theme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

const notes = ['New student added to Class 10', 'Mentor meeting at 3:00 PM', 'Fee report for November is ready'];
$('#drop').innerHTML = notes.map(n => `<p>${n}</p>`).join('');
$('#bell').onclick = () => { $('#drop').hidden = !$('#drop').hidden; $('#badge')?.remove() };
document.addEventListener('click', e => { if (!e.target.closest('.rel')) $('#drop').hidden = true });

// ---------- router ----------
const titles = { dashboard: 'Dashboard', students: 'Students profile', mentors: 'Mentor info', financial: 'Financial', improvement: 'Improvement', resources: 'Course resources' };
function go(v) {
  if (!titles[v]) v = 'dashboard';
  $$('.view').forEach(s => s.hidden = s.id !== v);
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.view === v));
  $('#title').textContent = titles[v];
  history.replaceState(null, '', '#' + v);
}
$$('#nav a').forEach(a => a.onclick = () => go(a.dataset.view));

// ---------- dashboard ----------
function renderStats() {
  const n = students.length, avg = n ? Math.round(students.reduce((s, x) => s + x.marks, 0) / n) : 0;
  const fail = students.filter(s => s.marks < 40).length;
  const pass = n ? Math.round(students.filter(s => s.marks >= 60).length / n * 100) : 0;
  const cards = [['Total Student', n, '+' + n], ['Failing students', n ? Math.round(fail / n * 100) + '%' : '0%', 'Defaulter Rate'], ['Average marks', avg + '%', 'Attendance'], ['Pass rate', pass + '%', 'Teacher']];
  $('#stats').innerHTML = cards.map(c => `<div class="stat"><div class="t"><span class="dot"></span><span class="tag">${c[2]}</span></div><p>${c[0]}</p><h3>${c[1]}</h3></div>`).join('');
}
function drawChart(n) {
  let h = '';
  for (let g = 0; g <= 4; g++) { const y = 20 + g * 45; h += `<line x1="30" x2="630" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="4" y="${y + 3}" font-size="9" fill="var(--muted)">${60 - g * 10}</text>` }
  for (let i = 1; i <= n; i++) {
    const x = 30 + i * (600 / (n + 1)), o = 60 + Math.random() * 60, c = o + (Math.random() - .5) * 40;
    const hi = Math.min(o, c) - Math.random() * 25, lo = Math.max(o, c) + Math.random() * 25, col = c < o ? '#2f9e63' : '#e0884b';
    h += `<rect x="${x - 5}" y="${200 - Math.random() * 60}" width="10" height="${20 + Math.random() * 50}" fill="var(--line)" opacity=".6"/>`;
    h += `<line x1="${x}" x2="${x}" y1="${hi}" y2="${lo}" stroke="${col}"/><rect x="${x - 3}" y="${Math.min(o, c)}" width="6" height="${Math.abs(o - c) + 2}" fill="${col}"><title>Day ${i}: ${Math.round(c / 2)}</title></rect><text x="${x - 3}" y="216" font-size="8" fill="var(--muted)">${i}</text>`;
  }
  $('#chart').innerHTML = h;
}
$('#tabs').onclick = e => { const n = e.target.dataset.n; if (!n) return; $$('#tabs button').forEach(b => b.classList.remove('on')); e.target.classList.add('on'); drawChart(+n) };
const sub = store.get('emedley_sliders', { Academic: 60, Performance: 67, Availability: 45, 'To Do': 30 });
function renderSliders() {
  const avg = Math.round(Object.values(sub).reduce((a, b) => a + b, 0) / 4);
  $('#sliders').innerHTML = `<small>Subject wise Teachers</small><div class="big">${avg} <small style="color:var(--green)">▲ ${avg}%</small></div>` +
    Object.entries(sub).map(([k, v]) => `<div class="sl"><div><span>${k}</span><span>${v}</span></div><input type="range" min="0" max="100" value="${v}" data-k="${k}"></div>`).join('');
  $$('#sliders input').forEach(i => i.onchange = () => { sub[i.dataset.k] = +i.value; store.set('emedley_sliders', sub); renderSliders() });
  $$('#sliders input').forEach(i => i.oninput = () => i.previousElementSibling.lastElementChild.textContent = i.value);
}
function list() {
  let l = students.filter(s => Object.values(s).join(' ').toLowerCase().includes(filter));
  return sortDesc ? [...l].sort((a, b) => b.marks - a.marks) : l;
}
function renderTables() {
  const row = (s, del) => { const [t, c] = status(s.marks); return `<tr><td>${s.name}</td><td>${s.id}</td><td>${s.group}</td><td>${s.marks}%</td><td><span class="pill ${c}">${t}</span></td>${del ? `<td><button class="x" data-id="${s.id}">Delete</button></td>` : ''}</tr>` };
  $('#rows').innerHTML = list().map(s => row(s, false)).join('') || '<tr><td colspan="5">No students found</td></tr>';
  $('#srows').innerHTML = list().map(s => row(s, true)).join('') || '<tr><td colspan="6">No students found</td></tr>';
  $('#count').textContent = students.length + ' total';
  $$('.x').forEach(b => b.onclick = () => { students = students.filter(s => s.id !== b.dataset.id); saveStudents(); refresh(); toast('Student deleted') });
}
function refresh() { renderStats(); renderTables() }
$('#q').oninput = e => { filter = e.target.value.toLowerCase(); renderTables() };
$('#sort').onclick = () => { sortDesc = !sortDesc; $('#sort').textContent = sortDesc ? 'Original order' : 'Sort by marks'; renderTables() };
$('#access').onclick = e => { e.target.textContent = 'Access requested ✓'; toast('Access request sent') };
$('#approve').onclick = () => toast('Request approved');
$('#decline').onclick = () => toast('Request declined');
$('#logout').onclick = () => { try { localStorage.removeItem('emedley_session'); sessionStorage.removeItem('emedley_session') } catch {} location.replace('login.html') };
const me = store.get('emedley_session', null) || (() => { try { return JSON.parse(sessionStorage.getItem('emedley_session')) } catch { return null } })();
if (me) { $('.user b').textContent = me.name; $('.user span').textContent = me.email }
$('#reset').onclick = () => { students = structuredClone(seed); saveStudents(); refresh(); toast('Data reset') };

// ---------- students form ----------
$('#form').onsubmit = e => {
  e.preventDefault();
  const next = Math.max(1000, ...students.map(s => +s.id.split('-')[1])) + 1;
  students.push({ name: $('#fn').value.trim(), id: 'ST-' + next, group: $('#fg').value, marks: Math.min(100, Math.max(0, +$('#fm').value)) });
  saveStudents(); e.target.reset(); refresh(); toast('Student added');
};

// ---------- mentors ----------
const mentors = [['Dr. Anita Rao', 'Mathematics', 42], ['Mr. David Chen', 'Physics', 38], ['Ms. Fatima Noor', 'English', 51], ['Mr. Arjun Mehta', 'Computer Science', 36]];
$('#mgrid').innerHTML = mentors.map(m => `<div class="card"><div class="av"></div><h4>${m[0]}</h4><p>${m[1]} · ${m[2]} students</p><button class="btn" data-m="${m[0]}">Message</button></div>`).join('');
$$('#mgrid button').forEach(b => b.onclick = () => toast('Message sent to ' + b.dataset.m));

// ---------- financial ----------
const fees = [['Jul', 62], ['Aug', 74], ['Sep', 58], ['Oct', 81], ['Nov', 69], ['Dec', 90]];
$('#fstats').innerHTML = [['Collected', '₹4.34L'], ['Pending', '₹0.86L'], ['Scholarships', '₹0.40L'], ['Expenses', '₹2.10L']].map(c => `<div class="stat"><p>${c[0]}</p><h3>${c[1]}</h3></div>`).join('');
$('#fchart').innerHTML = fees.map((f, i) => { const x = 40 + i * 100, hgt = f[1] * 2; return `<rect x="${x}" y="${200 - hgt}" width="50" height="${hgt}" rx="6" fill="var(--green)"><title>${f[0]}: ₹${f[1]}k</title></rect><text x="${x + 12}" y="215" font-size="11" fill="var(--muted)">${f[0]}</text><text x="${x + 10}" y="${192 - hgt}" font-size="10" fill="var(--text)">₹${f[1]}k</text>` }).join('');

// ---------- improvement ----------
const imp = [['Mathematics', 72, 5], ['Science', 81, 8], ['English', 66, -2], ['Computer', 90, 12], ['History', 58, 3]];
$('#imp').innerHTML = '<div class="hd"><b>Subject improvement this term</b></div>' + imp.map(i => `<div class="imp"><div><span>${i[0]}</span><span style="color:${i[2] < 0 ? '#c0463a' : 'var(--green)'}">${i[2] > 0 ? '+' : ''}${i[2]}%</span></div><div class="prog"><i style="width:${i[1]}%"></i></div></div>`).join('');

// ---------- resources ----------
const courses = store.get('emedley_courses', [['Algebra Basics', 60], ['Intro to Python', 35], ['Essay Writing', 80], ['World History', 20]]);
function renderCourses() {
  $('#cgrid').innerHTML = courses.map((c, i) => `<div class="card"><h4>${c[0]}</h4><p>${c[1]}% complete</p><div class="prog"><i style="width:${c[1]}%"></i></div><button class="btn" data-i="${i}">Continue +10%</button></div>`).join('');
  $$('#cgrid button').forEach(b => b.onclick = () => { const c = courses[b.dataset.i]; c[1] = Math.min(100, c[1] + 10); store.set('emedley_courses', courses); renderCourses() });
}

// ---------- init ----------
refresh(); renderSliders(); drawChart(20); renderCourses();
go(location.hash.slice(1));
