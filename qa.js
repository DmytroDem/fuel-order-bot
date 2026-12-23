/* Питання / відповіді — спільний блок для застосунків магазину, підрядника й офісу.
Сторінка підключає qa.js, викликає QA.setup({call, toast, redraw}), QA.load(), потім у draw() вставляє QA.html()
і після малювання викликає QA.bind(). Сторінка має ті самі класи (.card, .btn, .chip, .st, .hint, .warnbox, .row, .f). */
(function () {
const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const Q = { d: null, open: null, form: null, text: '', busy: false, cfg: null, err: '' };
const $ = s => document.querySelector(s);

const CSS = '.qa{font-size:15px}.qa *{box-sizing:border-box}.qa .qc{background:var(--bg);border-radius:12px;padding:14px;margin-bottom:12px}.qa .qh{display:flex;gap:8px;align-items:baseline}.qa .qh b{font-size:16px}.qa .qsp{flex:1}' +
'.qa .qm{color:var(--hint);font-size:13px;margin-top:4px}.qa .qst{font-size:12px;border-radius:10px;padding:2px 9px;border:1px solid var(--line);white-space:nowrap}.qa .qst.new{color:var(--hint)}.qa .qst.del{color:#b26a00;border-color:#b26a00}.qa .qst.conf{color:var(--btn);border-color:var(--btn)}' +
'.qa .qbtn{width:100%;border:0;border-radius:12px;padding:13px;font:inherit;font-weight:600;background:var(--btn);color:var(--btn-text)}.qa .qbtn.sec{background:var(--bg2);color:var(--text)}.qa .qbtn:disabled{opacity:.5}' +
'.qa .qrow{display:flex;gap:8px}.qa .qrow>*{flex:1}.qa .qchips{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 0}.qa .qchip{border:1px solid var(--line);background:var(--bg);color:var(--text);border-radius:18px;padding:7px 13px;font:inherit;font-size:14px}.qa .qchip[aria-pressed="true"]{background:var(--btn);color:var(--btn-text);border-color:var(--btn)}' +
'.qa .qlbl{display:block;font-size:13px;color:var(--hint);margin:10px 0 4px}.qa textarea{width:100%;min-height:84px;font:inherit;color:var(--text);background:var(--bg2);border:1px solid var(--line);border-radius:10px;padding:10px 12px;resize:vertical}' +
'.qa .qb{margin-top:10px;padding:9px 11px;border-radius:12px;background:var(--bg2);margin-right:24px;overflow-wrap:anywhere}.qa .qb.me{background:rgba(37,125,224,.13);margin-right:0;margin-left:24px}.qa .qb .qmh{font-size:12px;color:var(--hint);margin-bottom:2px}.qa .qempty{text-align:center;color:var(--hint);padding:26px 10px}';
if (!document.getElementById('qa-css')) { const st = document.createElement('style'); st.id = 'qa-css'; st.textContent = CSS; document.head.appendChild(st); }

Q.setup = cfg => { Q.cfg = cfg; };
Q.load = async function () {
const r = await Q.cfg.call({ action: 'qState' });
if (r && r.ok) { Q.d = r; Q.err = ''; } else Q.err = (r && r.message) || 'Не вдалося завантажити питання.';
return r;
};
/** Скільки розмов потребують уваги: для офісу/ТМ — що чекають відповіді; для магазину/підрядника — з новою відповіддю */
Q.badge = function () {
if (!Q.d) return 0;
return Q.d.threads.filter(t => !t.closed && (Q.d.asker ? (t.msgs.length && !t.msgs[t.msgs.length - 1].mine) : t.wait)).length;
};
Q.focus = async function (id) { if (!Q.d) await Q.load(); Q.open = Number(id) || null; Q.form = null; };
Q.forOrder = async function (orderId) { if (!Q.d) await Q.load(); Q.form = { order: Number(orderId) || 0, to: 'O' }; Q.open = null; Q.text = ''; };

const stClass = t => t.closed ? 'new' : t.wait ? 'del' : 'conf';
const stText = t => t.closed ? 'Закрито' : t.wait ? 'Очікує відповіді' : 'Є відповідь';

Q.html = function () {
if (Q.err && !Q.d) return '<div class="qa"><div class="qempty">' + esc(Q.err) + '</div></div>';
if (!Q.d) return '<div class="qa"><div class="qempty">Завантаження…</div></div>';
const d = Q.d;
let h;
if (Q.form) h = formHtml(d);
else if (Q.open && d.threads.some(x => x.id === Q.open)) h = threadHtml(d.threads.find(x => x.id === Q.open), d);
else {
Q.open = null; h = '';
if (d.asker) h += '<button class="qbtn" id="qaNew" style="margin-bottom:12px">✍️ Нове питання</button>';
if (!d.threads.length) h += '<div class="qempty">Питань ще немає.</div>';
h += d.threads.map(t => {
const last = t.msgs[t.msgs.length - 1] || {};
return '<div class="qc" data-qopen="' + t.id + '" style="cursor:pointer"><div class="qh"><b>№' + t.id + ' · ' + esc(t.store || t.from) + '</b><span class="qsp"></span><span class="qst ' + stClass(t) + '">' + stText(t) + '</span></div>' +
'<div class="qm">' + (t.order ? 'Замовлення №' + esc(t.order) + ' · ' : '') + (t.to ? 'кому: ' + esc(t.to) + ' · ' : '') + esc(t.last) + '</div>' +
'<div class="qm" style="color:var(--text)">' + esc((last.mine ? 'Ви: ' : (last.name ? last.name + ': ' : '')) + (last.text || '').slice(0, 140)) + '</div></div>';
}).join('');
}
return '<div class="qa">' + h + '</div>';
};
function threadHtml(t, d) {
let h = '<button class="qchip" id="qaBack" style="margin-bottom:10px">← Усі питання</button>';
h += '<div class="qc"><div class="qh"><b>Питання №' + t.id + '</b><span class="qsp"></span><span class="qst ' + stClass(t) + '">' + stText(t) + '</span></div>' +
'<div class="qm">' + esc(t.store || t.from) + (t.order ? ' · замовлення №' + esc(t.order) : '') + (t.to ? ' · кому: ' + esc(t.to) : '') + '</div>';
h += t.msgs.map(m => '<div class="qb' + (m.mine ? ' me' : '') + '"><div class="qmh">' + esc(m.name) + ' (' + esc(m.role) + ') · ' + esc(m.at) + '</div><div style="white-space:pre-wrap">' + esc(m.text) + '</div></div>').join('');
h += '</div><div class="qc"><label class="qlbl" for="qaText" style="margin-top:0">' + (t.closed ? 'Нове повідомлення (розмова знову відкриється)' : 'Ваша відповідь') + '</label><textarea id="qaText" maxlength="2000" placeholder="Напишіть повідомлення">' + esc(Q.text) + '</textarea>' +
'<div style="height:8px"></div><div class="qrow"><button class="qbtn" id="qaReply"' + (Q.busy ? ' disabled' : '') + '>Надіслати</button>' + (t.closed ? '' : '<button class="qbtn sec" id="qaClose">✅ Закрити</button>') + '</div></div>';
return h;
}
function formHtml(d) {
const f = Q.form;
let h = '<button class="qchip" id="qaBack" style="margin-bottom:10px">← Назад</button><div class="qc"><b>Нове питання</b>';
if (d.targets && d.targets.length > 1) {
h += '<label class="qlbl">Кому</label><div class="qchips" style="margin-top:0">' + d.targets.map(x => '<button class="qchip" data-qto="' + x.k + '" aria-pressed="' + (f.to === x.k) + '">' + esc(x.label) + '</button>').join('') + '</div>';
} else h += '<div class="qm">Питання піде в офіс.</div>';
h += '<label class="qlbl">До якого замовлення</label><div class="qchips" style="margin-top:0"><button class="qchip" data-qord="0" aria-pressed="' + (!f.order) + '">Загальне питання</button>' +
d.orders.map(o => '<button class="qchip" data-qord="' + o.id + '" aria-pressed="' + (f.order === o.id) + '">' + esc(o.label) + '</button>').join('') + '</div>';
h += '<label class="qlbl" for="qaText">Текст питання</label><textarea id="qaText" maxlength="2000" placeholder="Що потрібно уточнити?">' + esc(Q.text) + '</textarea>' +
'<div style="height:8px"></div><button class="qbtn" id="qaSend"' + (Q.busy ? ' disabled' : '') + '>Надіслати</button></div>';
return h;
}

async function act(body, okReset) {
Q.busy = true; Q.cfg.redraw();
const r = await Q.cfg.call(body);
Q.busy = false;
if (r && r.ok) { Q.d = r; if (okReset) okReset(); }
Q.cfg.toast((r && r.message) || (r && r.error ? 'Помилка' : 'Готово'), !r || !!r.warn || !!r.error);
Q.cfg.redraw();
}
Q.bind = function () {
const tx = $('#qaText'); if (tx) tx.oninput = () => { Q.text = tx.value; };
document.querySelectorAll('[data-qopen]').forEach(b => b.onclick = () => { Q.open = Number(b.dataset.qopen); Q.text = ''; Q.cfg.redraw(); });
const nw = $('#qaNew'); if (nw) nw.onclick = () => { Q.form = { order: 0, to: 'O' }; Q.text = ''; Q.cfg.redraw(); };
const bk = $('#qaBack'); if (bk) bk.onclick = () => { Q.open = null; Q.form = null; Q.text = ''; Q.cfg.redraw(); };
document.querySelectorAll('[data-qto]').forEach(b => b.onclick = () => { Q.form.to = b.dataset.qto; Q.cfg.redraw(); });
document.querySelectorAll('[data-qord]').forEach(b => b.onclick = () => { Q.form.order = Number(b.dataset.qord); Q.cfg.redraw(); });
const sd = $('#qaSend'); if (sd) sd.onclick = () => {
if (!Q.text.trim()) { Q.cfg.toast('Напишіть текст питання.', true); return; }
act({ action: 'qNew', text: Q.text.trim(), order: Q.form.order || undefined, to: Q.form.to }, () => { Q.form = null; Q.text = ''; });
};
const rp = $('#qaReply'); if (rp) rp.onclick = () => {
if (!Q.text.trim()) { Q.cfg.toast('Напишіть текст повідомлення.', true); return; }
act({ action: 'qReply', qid: Q.open, text: Q.text.trim() }, () => { Q.text = ''; });
};
const cl = $('#qaClose'); if (cl) cl.onclick = () => act({ action: 'qClose', qid: Q.open }, () => { Q.open = null; });
};
window.QA = Q;
})();
