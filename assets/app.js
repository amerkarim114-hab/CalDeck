import { monthGrid, weekNumber, eventsForDay, toICS, parseDate, isoDate, addMonths } from './calendar.js';

const $ = (s) => document.querySelector(s);
let lang = 'ar';
const STORE = 'caldeck.events.v1';
const WEEK_START = 6; // Saturday

const I18N = {
  ar: {
    role: 'باني المشروع', tagline: 'تقويم يحسب التواريخ فعلًا', docs: 'التوثيق',
    today: 'اليوم', exportIcs: 'صدّر ICS', tvMode: 'وضع التلفاز', close: 'إغلاق',
    dayTitle: 'اليوم المختار', addTitle: 'إضافة موعد',
    fTitle: 'العنوان', fDate: 'التاريخ', fTime: 'الوقت', fDur: 'المدة (دقيقة)', fRec: 'التكرار',
    rNone: 'مرة واحدة', rDaily: 'يوميًا', rWeekly: 'أسبوعيًا', rMonthly: 'شهريًا',
    add: 'أضف', foot: 'مشروع من مشاريع Eng Amer Karim', hub: 'الموقع الرئيسي',
    months: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    dows: ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'],
    noEvents: 'لا مواعيد في هذا اليوم', saved: 'تمت الإضافة', needTitle: 'اكتب عنوان الموعد',
    deleted: 'تم الحذف', week: 'أسبوع', exported: 'تم تصدير ملف ICS'
  },
  en: {
    role: 'Project author', tagline: 'A calendar that does the date maths', docs: 'Docs',
    today: 'Today', exportIcs: 'Export ICS', tvMode: 'TV mode', close: 'Close',
    dayTitle: 'Selected day', addTitle: 'Add an event',
    fTitle: 'Title', fDate: 'Date', fTime: 'Time', fDur: 'Duration (min)', fRec: 'Repeat',
    rNone: 'Once', rDaily: 'Daily', rWeekly: 'Weekly', rMonthly: 'Monthly',
    add: 'Add', foot: 'A project by Eng Amer Karim', hub: 'Main site',
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    dows: ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    noEvents: 'No events on this day', saved: 'Added', needTitle: 'Enter an event title',
    deleted: 'Deleted', week: 'Week', exported: 'ICS file exported'
  }
};
const T = (k) => I18N[lang][k];

let view = new Date();
let selected = isoDate(new Date());
let events = load();

function load() {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* seed below */ }
  const today = new Date();
  const d = (n) => isoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + n));
  return [
    { id: 'e1', title: lang === 'ar' ? 'مراجعة أسبوعية' : 'Weekly review', date: d(0), time: '09:00', duration: 45, recurrence: 'weekly' },
    { id: 'e2', title: lang === 'ar' ? 'مذاكرة فيزياء' : 'Physics study', date: d(1), time: '18:30', duration: 90, recurrence: 'none' },
    { id: 'e3', title: lang === 'ar' ? 'تمرين' : 'Workout', date: d(0), time: '07:00', duration: 30, recurrence: 'daily' }
  ];
}
function save() { localStorage.setItem(STORE, JSON.stringify(events)); }

function render() {
  const y = view.getFullYear();
  const m = view.getMonth();
  $('#cal-title').textContent = `${T('months')[m]} ${y}`;

  const dow = $('#dow');
  dow.innerHTML = T('dows').map((d) => `<div class="cal-dow">${d}</div>`).join('');

  const grid = $('#grid');
  grid.innerHTML = '';
  const todayIso = isoDate(new Date());
  for (const cell of monthGrid(y, m, WEEK_START)) {
    const div = document.createElement('div');
    div.className = 'cal-cell' + (cell.inMonth ? '' : ' out') + (cell.date === todayIso ? ' today' : '') + (cell.date === selected ? ' sel' : '');
    const evs = eventsForDay(events, cell.date);
    div.innerHTML = `<div class="cal-day">${cell.day}</div>` +
      evs.slice(0, 3).map((e) => `<div class="chip-ev ${e.recurrence !== 'none' ? 'rec' : ''}">${e.time ? e.time + ' ' : ''}${e.title}</div>`).join('') +
      (evs.length > 3 ? `<div class="cal-day">+${evs.length - 3}</div>` : '');
    div.onclick = () => { selected = cell.date; render(); };
    grid.appendChild(div);
  }
  renderAgenda();
}

function renderAgenda() {
  const d = parseDate(selected);
  const title = `${d.getDate()} ${T('months')[d.getMonth()]} ${d.getFullYear()} · ${T('week')} ${weekNumber(d)}`;
  $('#day-title').textContent = title;
  $('#in-date').value = selected;
  const list = eventsForDay(events, selected);
  const ul = $('#agenda');
  if (!list.length) {
    ul.innerHTML = `<li class="muted">${T('noEvents')}</li>`;
  } else {
    ul.innerHTML = list.map((e) => `
      <li data-id="${e.id}">
        <time>${e.time || '—'}</time>
        <div class="t">${e.title}<div class="meta">${e.duration || 60} ${lang === 'ar' ? 'دقيقة' : 'min'}${e.recurrence !== 'none' ? ' · ' + T('r' + e.recurrence[0].toUpperCase() + e.recurrence.slice(1)) : ''}</div></div>
        <button data-act="del" title="delete">✕</button>
      </li>`).join('');
    ul.querySelectorAll('button[data-act="del"]').forEach((b) => {
      b.onclick = () => {
        const id = b.closest('li').dataset.id;
        events = events.filter((x) => x.id !== id);
        save();
        render();
        $('#hint').textContent = T('deleted');
      };
    });
  }
}

function addEvent() {
  const title = $('#in-title').value.trim();
  if (!title) {
    $('#hint').textContent = T('needTitle');
    return;
  }
  events.push({
    id: 'e' + Date.now(),
    title,
    date: $('#in-date').value || selected,
    time: $('#in-time').value,
    duration: Number($('#in-dur').value) || 60,
    recurrence: $('#in-rec').value
  });
  save();
  $('#in-title').value = '';
  $('#hint').textContent = T('saved');
  selected = $('#in-date').value || selected;
  render();
}

function exportICS() {
  const blob = new Blob([toICS(events, 'CalDeck')], { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'caldeck.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  $('#hint').textContent = T('exported');
}

/* ---------------- TV mode ---------------- */
let tvTimer = null;
function openTv() {
  const tv = $('#tv');
  tv.classList.add('on');
  const tick = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    $('#tv-clock').textContent = `${hh}:${mm}`;
    const d = isoDate(now);
    $('#tv-date').textContent = `${T('dows')[(now.getDay() + 6) % 7]} ${now.getDate()} ${T('months')[now.getMonth()]} ${now.getFullYear()}`;
    const list = eventsForDay(events, d);
    $('#tv-list').innerHTML = list.length
      ? list.map((e) => `<div class="item"><b>${e.title}</b><span>${e.time || ''}</span></div>`).join('')
      : `<div class="item"><b>${T('noEvents')}</b></div>`;
  };
  tick();
  tvTimer = setInterval(tick, 15000);
}
function closeTv() {
  $('#tv').classList.remove('on');
  if (tvTimer) clearInterval(tvTimer);
  tvTimer = null;
}

/* ---------------- wiring ---------------- */
function applyLang(next) {
  lang = next;
  document.documentElement.lang = next;
  document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const v = I18N[lang][el.dataset.i18n];
    if (typeof v === 'string') el.textContent = v;
  });
  $('#btn-lang').textContent = next === 'ar' ? 'EN' : 'ع';
  document.title = next === 'ar' ? 'CalDeck — Eng Amer Karim | تقويم بمواعيد متكرّرة'
                                 : 'CalDeck — Eng Amer Karim | A calendar with real recurrence';
  render();
}

function init() {
  applyLang('ar');
  $('#btn-lang').onclick = () => applyLang(lang === 'ar' ? 'en' : 'ar');
  $('#btn-theme').onclick = () => {
    document.body.dataset.theme = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
    $('#btn-theme').textContent = document.body.dataset.theme === 'dark' ? '☾' : '☀';
  };
  $('#btn-prev').onclick = () => { view = addMonths(view, -1); render(); };
  $('#btn-next').onclick = () => { view = addMonths(view, 1); render(); };
  $('#btn-today').onclick = () => { view = new Date(); selected = isoDate(new Date()); render(); };
  $('#btn-add').onclick = addEvent;
  $('#btn-ics').onclick = exportICS;
  $('#btn-tv').onclick = openTv;
  $('#btn-tv-close').onclick = closeTv;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTv(); });
  render();
}

init();
