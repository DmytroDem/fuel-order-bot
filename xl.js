// Вивантаження в Excel (офіс і підрядник): вибір періоду й кнопка «Завантажити».
// У Telegram файл надсилає бот у чат, у браузері він завантажується одразу.
const Xl = (() => {
const P = [['today', 'Сьогодні'], ['week', 'Тиждень'], ['month', 'Місяць'], ['prev', 'Минулий місяць']];
const st = { p: 'month', from: '', to: '', busy: false };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inp = 'width:100%;font:inherit;color:var(--text);background:var(--bg2);border:1px solid transparent;border-radius:10px;padding:10px 12px;box-sizing:border-box';
function html(note) {
return '<div class="card"><div class="h"><b>📥 Вивантажити в Excel</b></div>' +
'<div class="m" style="font-size:13px;color:var(--hint);margin-top:2px">' + esc(note || 'Заявки за обраний період (за датою доставки).') + '</div>' +
'<div class="chips" style="margin-top:8px">' + P.map(p => '<button class="chip" data-xp="' + p[0] + '" aria-pressed="' + (!st.from && !st.to && st.p === p[0]) + '">' + p[1] + '</button>').join('') + '</div>' +
'<div style="display:flex;gap:8px;margin-top:8px"><div style="flex:1"><label class="f" for="xl-from" style="font-size:12px;color:var(--hint)">З дати</label><input id="xl-from" type="date" style="' + inp + '" value="' + esc(st.from) + '"></div>' +
'<div style="flex:1"><label class="f" for="xl-to" style="font-size:12px;color:var(--hint)">По дату</label><input id="xl-to" type="date" style="' + inp + '" value="' + esc(st.to) + '"></div></div>' +
'<div class="row" style="margin-top:10px"><button class="btn" id="xl-go" style="width:100%">📥 Завантажити Excel</button></div></div>';
}
function save(r) {
const bin = atob(r.b64), u = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
const url = URL.createObjectURL(new Blob([u], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
const a = document.createElement('a'); a.href = url; a.download = r.name || 'export.xlsx';
document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
// o: { call, toast, redraw, demo }
function bind(o) {
document.querySelectorAll('[data-xp]').forEach(b => b.onclick = () => { st.p = b.dataset.xp; st.from = st.to = ''; o.redraw(); });
const f = document.getElementById('xl-from'), t = document.getElementById('xl-to');
if (f) f.onchange = () => { st.from = f.value; if (st.from && !st.to) st.to = st.from; if (st.to && st.to < st.from) st.to = st.from; o.redraw(); };
if (t) t.onchange = () => { st.to = t.value; if (st.to && !st.from) st.from = st.to; if (st.from && st.to < st.from) st.from = st.to; o.redraw(); };
const go = document.getElementById('xl-go');
if (go) go.onclick = async () => {
if (st.busy) return;
if (o.demo) { o.toast('У демо-режимі файл не формується.', false); return; }
st.busy = true; go.disabled = true;
const body = st.from && st.to ? { action: 'export', from: st.from, to: st.to } : { action: 'export', period: st.p };
const r = await o.call(body);
st.busy = false; go.disabled = false;
if (!r || r.error || r.ok === false) { o.toast((r && r.message) || 'Не вдалося сформувати файл.', true); return; }
if (r.b64) { try { save(r); } catch (e) { o.toast('Не вдалося зберегти файл.', true); return; } }
o.toast(r.b64 ? '📥 Файл завантажено: ' + (r.name || '') : (r.message || 'Файл надіслано в чат із ботом.'), false);
};
}
return { html, bind };
})();
