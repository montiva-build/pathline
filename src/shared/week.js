'use strict';
// Week model: weeks start on Saturday (Egypt). A week key is the Saturday's YYYY-MM-DD.
const DAY_NAMES = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function pad(n) { return String(n).padStart(2, '0'); }
function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function parseYmd(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d.getTime()) ? null : d;
}
// 0 = Saturday ... 6 = Friday
function dayIndex(d) { return (d.getDay() + 1) % 7; }

function startOfWeek(date) {
  const d = new Date(date.getTime());
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - dayIndex(d));
  return d;
}
function weekKeyOf(date) { return ymd(startOfWeek(date)); }
function weekDates(key) {
  const start = parseYmd(key) || startOfWeek(new Date());
  const out = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start.getTime());
    d.setDate(start.getDate() + i);
    out.push(d);
  }
  return out;
}
function shiftWeek(key, delta) {
  const start = parseYmd(key) || startOfWeek(new Date());
  start.setDate(start.getDate() + delta * 7);
  return ymd(start);
}
function weekLabel(key) {
  const dates = weekDates(key);
  const a = dates[0], b = dates[6];
  if (a.getMonth() === b.getMonth()) return a.getDate() + ' – ' + b.getDate() + ' ' + MONTHS[b.getMonth()] + ' ' + b.getFullYear();
  if (a.getFullYear() !== b.getFullYear()) {
    return a.getDate() + ' ' + MONTHS[a.getMonth()] + ' ' + a.getFullYear() + ' – ' + b.getDate() + ' ' + MONTHS[b.getMonth()] + ' ' + b.getFullYear();
  }
  return a.getDate() + ' ' + MONTHS[a.getMonth()] + ' – ' + b.getDate() + ' ' + MONTHS[b.getMonth()] + ' ' + b.getFullYear();
}
function dayLabel(key, i) {
  const d = weekDates(key)[i];
  return DAY_NAMES[i] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}
function shortDay(key, i) {
  const d = weekDates(key)[i];
  return { name: DAY_NAMES[i], date: d.getDate(), month: MONTHS[d.getMonth()], year: d.getFullYear(), iso: ymd(d) };
}
// "20:30" -> "8:30 م"
function formatTime(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  if (!m) return '';
  let h = Number(m[1]); const mm = m[2];
  const suffix = h < 12 ? 'ص' : 'م';
  h = h % 12; if (h === 0) h = 12;
  return h + ':' + mm + ' ' + suffix;
}
function normalizeTime(v) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '').trim());
  if (!m) return '';
  const h = Number(m[1]), mm = Number(m[2]);
  if (h < 0 || h > 23 || mm < 0 || mm > 59) return '';
  return pad(h) + ':' + pad(mm);
}

module.exports = { DAY_NAMES, MONTHS, ymd, parseYmd, dayIndex, startOfWeek, weekKeyOf, weekDates, shiftWeek, weekLabel, dayLabel, shortDay, formatTime, normalizeTime };
