const $ = s => document.querySelector(s);
const USERS = 'emedley_users', SESSION = 'emedley_session', LOCK = 'emedley_lock';
const read = (st, k) => { try { return JSON.parse(st.getItem(k)) } catch { return null } };
const write = (st, k, v) => { try { st.setItem(k, JSON.stringify(v)) } catch {} };
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2200) };

async function hash(p) {
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('emedley:' + p));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch { return 'x:' + btoa(unescape(encodeURIComponent(p))) }
}
async function getUsers() {
  let u = read(localStorage, USERS);
  if (!u) { u = [{ name: 'Maruf Hossen', email: 'admin@emedley.com', pass: await hash('admin123') }]; write(localStorage, USERS, u) }
  return u;
}

// already signed in? go straight to the dashboard
if (read(localStorage, SESSION) || read(sessionStorage, SESSION)) location.replace('index.html');

let mode = 'login';
function setMode(m) {
  mode = m;
  const reg = m === 'register';
  $('#head').textContent = reg ? 'Create account' : 'Welcome back';
  $('#sub').textContent = reg ? 'Register to use the dashboard' : 'Sign in to open your dashboard';
  $('#nameRow').hidden = !reg;
  $('#forgot').hidden = reg;
  $('#hint').hidden = reg;
  $('#submit').textContent = reg ? 'Create account' : 'Sign in';
  $('#swText').textContent = reg ? 'Already have an account?' : 'New here?';
  $('#swLink').textContent = reg ? 'Sign in' : 'Create an account';
  $('#pass').autocomplete = reg ? 'new-password' : 'current-password';
  $('#err').textContent = '';
}
$('#swLink').onclick = () => setMode(mode === 'login' ? 'register' : 'login');
$('#eye').onclick = () => { const p = $('#pass'), show = p.type === 'password'; p.type = show ? 'text' : 'password'; $('#eye').textContent = show ? 'Hide' : 'Show' };
$('#forgot').onclick = () => toast('Password reset is not available in this demo');

function lockLeft() { const l = read(localStorage, LOCK); return l && l.until > Date.now() ? Math.ceil((l.until - Date.now()) / 1000) : 0 }
function fail(msg) {
  $('#err').textContent = msg;
  if (mode !== 'login') return;
  const l = read(localStorage, LOCK) || { n: 0 };
  l.n = (l.until && l.until < Date.now() ? 0 : l.n) + 1;
  if (l.n >= 5) { l.until = Date.now() + 30000; l.n = 0; $('#err').textContent = 'Too many attempts. Try again in 30 seconds.' }
  write(localStorage, LOCK, l);
}

$('#form').onsubmit = async e => {
  e.preventDefault();
  const email = $('#email').value.trim().toLowerCase(), pass = $('#pass').value, name = $('#name').value.trim();
  $('#err').textContent = '';
  if (!/^\S+@\S+\.\S+$/.test(email)) return ($('#err').textContent = 'Enter a valid email address.');
  if (pass.length < 6) return ($('#err').textContent = 'Password must be at least 6 characters.');
  const wait = lockLeft(); if (mode === 'login' && wait) return ($('#err').textContent = `Too many attempts. Try again in ${wait}s.`);
  $('#submit').disabled = true;
  const users = await getUsers(), h = await hash(pass);
  if (mode === 'register') {
    if (!name) { $('#submit').disabled = false; return ($('#err').textContent = 'Please enter your name.') }
    if (users.some(u => u.email === email)) { $('#submit').disabled = false; return ($('#err').textContent = 'An account with this email already exists.') }
    users.push({ name, email, pass: h }); write(localStorage, USERS, users);
    toast('Account created — signing you in…');
  } else {
    const u = users.find(u => u.email === email && u.pass === h);
    if (!u) { $('#submit').disabled = false; return fail('Incorrect email or password.') }
  }
  const user = users.find(u => u.email === email);
  localStorage.removeItem(LOCK);
  write($('#remember').checked ? localStorage : sessionStorage, SESSION, { name: user.name, email: user.email });
  setTimeout(() => location.replace('index.html'), mode === 'register' ? 700 : 0);
};
