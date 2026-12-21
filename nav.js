/* Перемикач сторінок для супер-менеджера (index.html, store.html, contractor.html).
Смужку підключають лише там, де це доречно: на дашборді — коли сервер підтвердив рівень «супер»,
на сторінках магазину й кабінету — у режимі перегляду (?as=…). Сервер усе одно перевіряє рівень сам. */
(function () {
'use strict';
const P = new URLSearchParams(location.search);
const DEMO = P.has('demo');
const API = P.get('u') || '';
const tg = window.Telegram && Telegram.WebApp;
const FILES = { dash: 'index.html', store: 'store.html', firm: 'contractor.html' };
const KIND = { owner: ['👤', 'Керівник'], trust: ['🤝', 'Довірена особа'], worker: ['👷', 'Робітник'] };
const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let NAV = null, PAGE = 'dash', bar = null, ov = null, pending = null;

const CSS =
'#fnav{position:sticky;top:0;z-index:30;background:#1d2733;color:#fff;font:14px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:6px 8px}' +
'#fnav .r{display:flex;gap:6px}' +
'#fnav button{flex:1;min-width:0;border:0;border-radius:9px;padding:6px 2px 5px;font:inherit;background:rgba(255,255,255,.12);color:#fff;display:flex;flex-direction:column;align-items:center;gap:1px;cursor:pointer}' +
'#fnav button b{font-size:17px;font-weight:400;line-height:1.1}' +
'#fnav button span{font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}' +
'#fnav button[aria-current=page]{background:#fff;color:#1d2733;font-weight:650}' +
'#fnav .v{margin-top:6px;font-size:12.5px;background:#f5b942;color:#2b2100;border-radius:7px;padding:5px 9px}' +
'#fnav-ov{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}' +
'#fnav-ov .sh{background:var(--tg-theme-bg-color,#fff);color:var(--tg-theme-text-color,#191919);width:100%;max-width:560px;max-height:82vh;border-radius:16px 16px 0 0;display:flex;flex-direction:column;font:15px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
'#fnav-ov .hd{display:flex;align-items:center;gap:8px;padding:14px 14px 8px}' +
'#fnav-ov .hd b{flex:1;font-size:16px}' +
'#fnav-ov .hd button{border:0;background:none;color:var(--tg-theme-link-color,#257de0);font:inherit;padding:2px 4px}' +
'#fnav-ov input{margin:0 14px 8px;font:inherit;font-size:16px;padding:10px 12px;border-radius:10px;border:1px solid rgba(128,128,128,.35);background:var(--tg-theme-secondary-bg-color,#f2f2f0);color:inherit;outline:none}' +
'#fnav-ov .ls{overflow:auto;padding:0 8px 14px}' +
'#fnav-ov .it{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid rgba(128,128,128,.2);background:none;color:inherit;font:inherit;padding:12px 8px}' +
'#fnav-ov .it small{display:block;color:var(--tg-theme-hint-color,#707070);font-size:13px}' +
'#fnav-ov .nt{color:var(--tg-theme-hint-color,#707070);padding:14px 10px;font-size:14px}';

const DEMO_NAV = {
ok: true, owner_url: '',
stores: [{ id: '7', name: 'Аврора №7, м. Полтава' }, { id: '43', name: 'Аврора №43, м. Полтава' }, { id: '111', name: 'Аврора №111, м. Кременчук' }, { id: '289', name: 'Аврора №289, м. Миргород' }],
firms: [
{ id: '2001', name: 'ФОП Коваль', members: [{ id: '2001', name: 'Коваль Олег Петрович', role: 'owner' }, { id: '2102', name: 'Коваль Марія', role: 'trust' }, { id: '2101', name: 'Петро Сидоренко', role: 'worker' }] },
{ id: '3001', name: 'ТОВ Бондар', members: [{ id: '3001', name: 'Бондар Іван', role: 'owner' }] }
]
};

function url(page, extra) {
const u = new URL(FILES[page], location.href);
if (API) u.searchParams.set('u', API);
if (DEMO) u.searchParams.set('demo', '');
Object.keys(extra || {}).forEach(k => u.searchParams.set(k, extra[k]));
return u.toString();
}
function go(page, extra) { location.assign(url(page, extra)); }
function openExt(u) { if (tg && tg.openLink && !DEMO) { try { return tg.openLink(u); } catch (e) { } } window.open(u, '_blank'); }

async function loadNav() {
if (NAV) return NAV;
if (DEMO) return (NAV = DEMO_NAV);
try { const c = JSON.parse(sessionStorage.getItem('fuelNav') || 'null'); if (c && Date.now() - c.t < 120000) return (NAV = c.d); } catch (e) { }
const initData = tg && tg.initData;
if (!API || !initData) return { error: 'auth', message: 'Перемикач працює лише всередині Telegram.' };
try {
const r = await fetch(API + '?api=1', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ bot: 'store', initData: initData, action: 'nav' }) });
const j = await r.json();
if (j.ok) { NAV = j; try { sessionStorage.setItem('fuelNav', JSON.stringify({ t: Date.now(), d: j })); } catch (e) { } }
return j;
} catch (e) { return { error: 'net', message: 'Немає зв’язку із сервером.' }; }
}

// ---------- Вибір магазину / фірми ----------
function closeSheet() { if (ov) { ov.remove(); ov = null; } }
function sheet(title, back) {
closeSheet();
ov = document.createElement('div'); ov.id = 'fnav-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
ov.innerHTML = '<div class="sh"><div class="hd">' + (back ? '<button data-back>←</button>' : '') + '<b>' + esc(title) + '</b><button data-x aria-label="Закрити">✕</button></div><div id="fnav-body"></div></div>';
ov.onclick = e => { if (e.target === ov) closeSheet(); };
ov.querySelector('[data-x]').onclick = closeSheet;
document.body.appendChild(ov);
return ov;
}
function note(text) { const b = document.getElementById('fnav-body'); if (b) b.innerHTML = '<div class="nt">' + esc(text) + '</div>'; }
function picker(title, items, render, onPick, hint) {
const b = document.getElementById('fnav-body');
b.innerHTML = '<input type="search" placeholder="' + esc(hint) + '" autocomplete="off"><div class="ls"></div>';
const inp = b.querySelector('input'), ls = b.querySelector('.ls');
const show = () => {
const q = inp.value.trim().toLowerCase();
const hit = items.filter(x => !q || (x.name + ' ' + x.id).toLowerCase().indexOf(q) >= 0);
ls.innerHTML = hit.slice(0, 60).map((x, i) => '<button class="it" data-i="' + i + '">' + render(x) + '</button>').join('') +
(hit.length > 60 ? '<div class="nt">Ще ' + (hit.length - 60) + ' — уточніть пошук.</div>' : '') + (hit.length ? '' : '<div class="nt">Нічого не знайдено.</div>');
ls.querySelectorAll('.it').forEach(el => el.onclick = () => onPick(hit[Number(el.dataset.i)]));
};
inp.oninput = show; show();
if (!/iPhone|iPad|Android/i.test(navigator.userAgent)) inp.focus();
}
async function pickStore() {
sheet('Магазин'); note('Завантаження…');
const n = await loadNav();
if (n.error) return note(n.message);
picker('Магазин', n.stores, x => esc(x.name), x => go('store', { as: 'store:' + x.id }), 'Номер або назва магазину');
}
async function pickFirm() {
sheet('Підрядник'); note('Завантаження…');
const n = await loadNav();
if (n.error) return note(n.message);
const firms = () => {
sheet('Підрядник');
picker('Підрядник', n.firms, x => esc(x.name) + '<small>' + x.members.length + ' в команді</small>', f => {
if (f.members.length <= 1) return go('firm', { as: 'firm:' + f.id });
sheet(f.name, true); ov.querySelector('[data-back]').onclick = firms;
picker(f.name, f.members, m => (KIND[m.role] || KIND.worker)[0] + ' ' + esc(m.name) + '<small>' + (KIND[m.role] || KIND.worker)[1] + '</small>',
m => go('firm', m.role === 'owner' ? { as: 'firm:' + f.id } : { as: 'firm:' + f.id, who: m.id }), 'Хто з команди');
}, 'Назва фірми');
};
if (!n.firms.length) return note('Активних фірм-підрядників ще немає.');
firms();
}
async function openOwner() {
sheet('Сторінка керування'); note('Завантаження…');
const n = await loadNav();
if (n.error) return note(n.message);
if (!n.owner_url) return note('Адресу сторінки керування не задано. Вставте її в налаштуваннях на самій сторінці керування (поле «Сторінка керування»).');
closeSheet();
openExt(n.owner_url);
}

// ---------- Смужка ----------
function view(v) {
if (!bar) { pending = v; return; }
const el = bar.querySelector('.v');
if (!v) { if (el) el.remove(); return; }
const html = '👁 Перегляд: <b>' + esc(v.label || '') + '</b> · лише читання';
if (el) el.innerHTML = html; else { const d = document.createElement('div'); d.className = 'v'; d.innerHTML = html; bar.appendChild(d); }
}
function mount() {
if (bar) return;
const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
bar = document.createElement('div'); bar.id = 'fnav';
const btn = (k, ico, t) => '<button data-n="' + k + '"' + (k === PAGE ? ' aria-current="page"' : '') + '><b>' + ico + '</b><span>' + t + '</span></button>';
bar.innerHTML = '<div class="r">' + btn('dash', '📊', 'Дашборд') + btn('store', '🛒', 'Магазин') + btn('firm', '🚚', 'Підрядник') + btn('own', '⚙️', 'Керування') + '</div>';
document.body.insertBefore(bar, document.body.firstChild);
bar.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
const k = b.dataset.n;
if (k === 'dash') return PAGE === 'dash' ? window.scrollTo(0, 0) : go('dash');
if (k === 'store') return pickStore();
if (k === 'firm') return pickFirm();
return openOwner();
});
if (P.get('as')) view({ label: P.get('as').replace(/^store:/, 'магазин ').replace(/^firm:/, 'фірма ') });
if (pending) { view(pending); pending = null; }
const setH = () => document.documentElement.style.setProperty('--navh', Math.ceil(bar.getBoundingClientRect().height) + 'px');
setH();
if (window.ResizeObserver) new ResizeObserver(setH).observe(bar);
loadNav(); // наперед, щоб списки відкривались одразу
}
window.FuelNav = {
init: function (o) { PAGE = (o && o.page) || 'dash'; if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount); },
view: view
};
})();
