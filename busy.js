/* Індикатор «годинник»: поки запит іде до сервера, користувач бачить, що застосунок не завис.
Читання — «Завантажуємо…» (екран не блокується), дії — «Зберігаємо…» (повторні тапи блокуються).
Підключення: <script src="busy.js"></script>, далі у сторінці: const call = Busy.wrap(callRaw); */
(function () {
var READS = /^(state|qState|fuelState|stats|nav|order|oEligible|oCities|webLink|export)$/;
var CSS = '' +
'#busyBar{position:fixed;left:0;right:0;top:0;height:3px;z-index:9998;overflow:hidden;display:none;background:rgba(128,128,128,.18)}' +
'#busyBar i{position:absolute;top:0;bottom:0;width:38%;background:var(--btn,#257de0);border-radius:2px;animation:busyRun 1.1s ease-in-out infinite}' +
'@keyframes busyRun{0%{left:-40%}100%{left:102%}}' +
'#busyPill{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);width:max-content;z-index:9999;display:none;align-items:center;gap:9px;' +
'background:var(--bg,#fff);color:var(--text,#191919);border:1px solid var(--line,rgba(128,128,128,.35));border-radius:22px;padding:8px 15px 8px 11px;' +
'font:600 14px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.18);max-width:92vw}' +
'#busyPill.sub{font-weight:500}' +
'#busyShield{position:fixed;inset:0;z-index:9997;display:none;background:rgba(127,127,127,.12);cursor:progress}' +
'.busyClock{position:relative;width:20px;height:20px;border:2px solid var(--btn,#257de0);border-radius:50%;flex:none}' +
'.busyClock:before,.busyClock:after{content:"";position:absolute;left:50%;bottom:50%;width:2px;background:var(--btn,#257de0);border-radius:1px;transform-origin:50% 100%}' +
'.busyClock:before{height:6px;margin-left:-1px;animation:busySpin 6s linear infinite}' +
'.busyClock:after{height:8px;margin-left:-1px;animation:busySpin 1s linear infinite}' +
'@keyframes busySpin{to{transform:rotate(360deg)}}' +
'@media (prefers-reduced-motion:reduce){#busyBar i,.busyClock:before,.busyClock:after{animation-duration:4s}}';

var n = 0, saving = 0, slow = null, showT = null, bar, pill, shield, label;

function ensure() {
if (bar) return;
var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
bar = document.createElement('div'); bar.id = 'busyBar'; bar.innerHTML = '<i></i>';
shield = document.createElement('div'); shield.id = 'busyShield';
pill = document.createElement('div'); pill.id = 'busyPill';
pill.setAttribute('role', 'status'); pill.setAttribute('aria-live', 'polite');
pill.innerHTML = '<span class="busyClock"></span><span id="busyTxt"></span>';
document.body.appendChild(bar); document.body.appendChild(shield); document.body.appendChild(pill);
label = pill.querySelector('#busyTxt');
}
function text() { return saving ? 'Зберігаємо…' : 'Завантажуємо…'; }
function render(slowNow) {
ensure();
var on = n > 0;
bar.style.display = on ? 'block' : 'none';
shield.style.display = on && saving ? 'block' : 'none';
pill.style.display = on ? 'flex' : 'none';
pill.className = slowNow ? 'sub' : '';
label.textContent = slowNow ? text().replace('…', '') + ' — сервер відповідає повільніше, зачекайте…' : text();
}
function start(isSave) {
n++; if (isSave) saving++;
if (n === 1) {
// читання показуємо з невеликою затримкою, щоб швидкі відповіді не мигали
clearTimeout(showT);
if (isSave) render(false); else showT = setTimeout(function () { if (n > 0) render(false); }, 250);
clearTimeout(slow); slow = setTimeout(function () { if (n > 0) render(true); }, 7000);
} else if (isSave) { render(false); }
}
function stop(isSave) {
n = Math.max(0, n - 1); if (isSave) saving = Math.max(0, saving - 1);
if (n === 0) { clearTimeout(showT); clearTimeout(slow); if (bar) render(false); }
else if (bar) render(false);
}
function wrap(fn) {
return function (body) {
var isSave = !(body && READS.test(String(body.action || '')));
start(isSave);
var p;
try { p = Promise.resolve(fn.apply(this, arguments)); } catch (e) { stop(isSave); throw e; }
return p.then(function (r) { stop(isSave); return r; }, function (e) { stop(isSave); throw e; });
};
}
window.Busy = { wrap: wrap, active: function () { return n > 0; } };
})();
