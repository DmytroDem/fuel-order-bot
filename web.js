// Вхід у браузері (офіс і підрядник): одноразове посилання з бота → сесія в localStorage.
// У Telegram нічого не змінюється: сторінка, як і раніше, працює за підписаним initData.
const Web = (() => {
const P = new URLSearchParams(location.search);
const API = P.get('u') || '';
const tg = window.Telegram && Telegram.WebApp;
const inTg = !!(tg && tg.initData);
const KEY = 'kanistra_session';
const get = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
const put = v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) { } };
let note = '', repaint = null;
// Обмін ключа k з адреси на сесію (робиться один раз; ключ одразу прибирається з адресного рядка)
const ready = (async () => {
const k = P.get('k');
if (!k || inTg || P.has('demo')) return;
try { const q = new URLSearchParams(location.search); q.delete('k'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q.toString() : '')); } catch (e) { }
try {
const r = await fetch(API + '?api=1', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'webSession', k }) });
const j = await r.json();
if (j && j.session) { put(j.session); note = ''; } else note = (j && j.message) || 'Не вдалося увійти.';
} catch (e) { note = 'Немає зв’язку із сервером. Оновіть сторінку.'; }
})();
const hint = 'Щоб працювати в браузері, надішліть боту команду /web і відкрийте одноразове посилання.';
return {
inTg, ready,
session: () => (inTg ? '' : get()),
// повідомлення, коли входу немає
noAuth: () => (note ? note + ' ' : '') + hint,
// сервер відхилив сесію — забуваємо її
expired: () => { put(''); note = 'Сесія завершилась.'; if (repaint) repaint(); },
// нижній рядок: у Telegram — відкрити в браузері; у браузері — вийти
mount(call, opts) {
if (P.has('demo') || (opts && opts.hide)) return;
const bar = document.createElement('div');
bar.style.cssText = 'text-align:center;font-size:12.5px;color:var(--hint,#707070);padding:6px 12px 74px';
document.body.appendChild(bar);
const paint = () => {
if (inTg) bar.innerHTML = '<button id="wb-guide" style="border:0;background:none;color:var(--link,#257de0);font:inherit;padding:6px">📖 Відео-інструкція</button> · <button id="wb-open" style="border:0;background:none;color:var(--link,#257de0);font:inherit;padding:6px">🌐 Відкрити в браузері</button>';
else if (get()) bar.innerHTML = '🌐 Режим браузера · <button id="wb-out" style="border:0;background:none;color:var(--link,#257de0);font:inherit;padding:6px">Вийти</button>';
else bar.innerHTML = '';
const o = bar.querySelector('#wb-open'), x = bar.querySelector('#wb-out'), g = bar.querySelector('#wb-guide');
if (g) g.onclick = async () => { const r = await call({ action: 'guide' }); const m = (r && r.message) || 'Готово'; if (window.toast) toast(m, !(r && r.ok)); else alert(m); };
if (o) o.onclick = async () => {
const r = await call({ action: 'webLink' });
if (!r || !r.url) { alert((r && r.message) || 'Не вдалося отримати посилання.'); return; }
try { tg.openLink(r.url, { try_browser: true }); } catch (e) { window.open(r.url, '_blank'); }
};
if (x) x.onclick = async () => { await call({ action: 'logout' }); put(''); note = 'Ви вийшли. ' ; location.reload(); };
};
repaint = paint; paint(); ready.then(paint);
}
};
})();
