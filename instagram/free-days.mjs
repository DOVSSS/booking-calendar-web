// Поиск ближайшей свободной ночи по броням. Работает с датами "ГГГГ-ММ-ДД" в часовом поясе базы.
export const TZ = process.env.STORY_TZ || 'Europe/Moscow';

const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });

export const toDay = (date) => fmt.format(date); // "2026-12-12"

const dayNum = (s) => Math.floor(Date.parse(s + 'T00:00:00Z') / 86400000);
const numDay = (n) => new Date(n * 86400000).toISOString().slice(0, 10);

/**
 * bookings: [{ startDate: Date, endDate: Date }] для одного домика.
 * Ночь D занята, если заезд <= D < выезд (день выезда свободен для нового заезда).
 * Возвращает { from, nights } — первая свободная ночь не раньше сегодня и сколько ночей подряд свободно
 * (nights = null, если дальше броней нет).
 */
export function nearestFree(bookings, today = toDay(new Date()), horizonDays = 365) {
  const busy = new Set();
  for (const b of bookings) {
    for (let d = dayNum(toDay(b.startDate)); d < dayNum(toDay(b.endDate)); d++) busy.add(d);
  }
  const t = dayNum(today);
  let d = t;
  while (busy.has(d) && d < t + horizonDays) d++;
  if (busy.has(d)) return null;
  let n = 0;
  while (!busy.has(d + n) && n < horizonDays) n++;
  return { from: numDay(d), nights: n >= horizonDays ? null : n, isToday: d === t };
}
