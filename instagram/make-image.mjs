// Рисует картинку сторис 1080x1920 в стиле сайта (brand-цвета из tailwind.config.js).
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = { dark: '#1a1a1a', charcoal: '#2c2c2c', slate: '#3d3d3d', silver: '#c8c8c8', muted: '#8f8f8f' };
const FONT = "Arial, 'DejaVu Sans', 'Liberation Sans', sans-serif";

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export async function makeStory({ houseName, from, isToday, outFile }) {
  const [y, m, d] = from.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()].toUpperCase();
  const lead = 'СВОБОДНО';

  const W = 1080, H = 1920, LOGO = 280, LTOP = 300;
  const cx = W / 2, lcy = LTOP + LOGO / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="75%">
      <stop offset="0" stop-color="${C.slate}"/><stop offset="0.55" stop-color="${C.charcoal}"/><stop offset="1" stop-color="#121212"/>
    </radialGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.10"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="0.5" stop-color="${C.silver}"/><stop offset="1" stop-color="#8f8f8f"/>
    </linearGradient>
    <linearGradient id="line" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${C.silver}" stop-opacity="0"/><stop offset="0.5" stop-color="${C.silver}" stop-opacity="0.7"/><stop offset="1" stop-color="${C.silver}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect x="48" y="48" width="${W - 96}" height="${H - 96}" rx="44" fill="none" stroke="${C.silver}" stroke-opacity="0.22" stroke-width="2"/>
  <rect x="68" y="68" width="${W - 136}" height="${H - 136}" rx="32" fill="none" stroke="${C.silver}" stroke-opacity="0.08" stroke-width="1.5"/>
  <ellipse cx="${cx}" cy="${lcy}" rx="340" ry="340" fill="url(#glow)"/>
  <ellipse cx="${cx}" cy="1230" rx="520" ry="420" fill="url(#glow)"/>
  <circle cx="${cx}" cy="${lcy}" r="${LOGO / 2 + 18}" fill="none" stroke="${C.silver}" stroke-opacity="0.45" stroke-width="2"/>
  <circle cx="${cx}" cy="${lcy}" r="${LOGO / 2 + 42}" fill="none" stroke="${C.silver}" stroke-opacity="0.15" stroke-width="1.5"/>
  <text x="${cx}" y="770" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="58" letter-spacing="18" fill="url(#metal)">RESIDENCE</text>
  <text x="${cx}" y="828" text-anchor="middle" font-family="${FONT}" font-size="28" letter-spacing="11" fill="${C.muted}">БАЗА ОТДЫХА</text>
  <rect x="190" y="899" width="700" height="2" fill="url(#line)"/>
  <rect x="${cx - 9}" y="891" width="18" height="18" transform="rotate(45 ${cx} 900)" fill="${C.silver}" fill-opacity="0.8"/>
  <text x="${cx}" y="1030" text-anchor="middle" font-family="${FONT}" font-size="46" letter-spacing="14" fill="${C.silver}">${esc(lead)}</text>
  <text x="${cx}" y="${isToday ? 1290 : 1330}" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${isToday ? 170 : 330}" fill="url(#metal)">${isToday ? 'сегодня' : d}</text>
  ${isToday ? '' : `<text x="${cx}" y="1450" text-anchor="middle" font-family="${FONT}" font-size="104" fill="${C.silver}">${MONTHS[m - 1]}</text>`}
  <text x="${cx}" y="${isToday ? 1390 : 1535}" text-anchor="middle" font-family="${FONT}" font-size="36" letter-spacing="12" fill="${C.muted}">${isToday ? `${d} ${MONTHS[m - 1]} · ` : ''}${weekday}</text>
  <rect x="320" y="1650" width="440" height="84" rx="42" fill="none" stroke="${C.silver}" stroke-opacity="0.55" stroke-width="2"/>
  <text x="${cx}" y="1706" text-anchor="middle" font-family="${FONT}" font-size="38" letter-spacing="3" fill="${C.silver}">${esc(houseName)}</text>
  <text x="${cx}" y="1785" text-anchor="middle" font-family="${FONT}" font-size="28" letter-spacing="3" fill="${C.muted}">заезд с 14:00  ·  выезд до 11:00</text>
</svg>`;

  const logo = await sharp(path.join(root, 'public/logo.png'))
    .resize(LOGO, LOGO, { fit: 'cover' })
    .composite([{ input: Buffer.from(`<svg width="${LOGO}" height="${LOGO}"><circle cx="${LOGO / 2}" cy="${LOGO / 2}" r="${LOGO / 2}"/></svg>`), blend: 'dest-in' }])
    .png().toBuffer();

  await sharp(Buffer.from(svg))
    .composite([{ input: logo, left: (W - LOGO) / 2, top: LTOP }])
    .png().toFile(outFile);
}
