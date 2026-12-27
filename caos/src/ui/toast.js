let timer;
export function toast(msg, kind = '') {
  const el = document.getElementById('toast');
  el.className = `toast show ${kind}`;
  el.textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), 2600);
}
