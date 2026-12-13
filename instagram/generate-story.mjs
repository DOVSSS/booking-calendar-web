// Генерирует картинку сторис «Свободно такого-то числа». Ничего не публикует.
//
// Запуск:
//   node instagram/generate-story.mjs          — читает брони из Firestore (нужен ключ сервисного аккаунта)
//   node instagram/generate-story.mjs --demo   — тестовые данные, без Firestore
//
// Ключ сервисного аккаунта (JSON) берётся из переменной окружения FIREBASE_SERVICE_ACCOUNT
// (весь JSON одной строкой — так же будет в GitHub Secrets) или из файла по пути GOOGLE_APPLICATION_CREDENTIALS.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nearestFree, toDay } from './free-days.mjs';
import { makeStory } from './make-image.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outFile = path.join(here, 'out', 'story.png');
fs.mkdirSync(path.dirname(outFile), { recursive: true });

async function loadFromFirestore() {
  const { initializeApp, cert, applicationDefault } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.error('Нет ключа: задайте FIREBASE_SERVICE_ACCOUNT или GOOGLE_APPLICATION_CREDENTIALS.');
    process.exit(1);
  }
  initializeApp({ credential: raw ? cert(JSON.parse(raw)) : applicationDefault() });
  const db = getFirestore();
  const houses = (await db.collection('houses').get()).docs.map((d) => ({ id: d.id, ...d.data() }));
  const bookings = (await db.collection('bookings').get()).docs.map((d) => d.data());
  return { houses, bookings: bookings.map((b) => ({ houseId: b.houseId, startDate: b.startDate.toDate(), endDate: b.endDate.toDate() })) };
}

function demoData() {
  const day = (n) => new Date(Date.now() + n * 86400000);
  return {
    houses: [{ id: 'h1', name: 'Домик 1' }],
    bookings: [{ houseId: 'h1', startDate: day(-2), endDate: day(3) }, { houseId: 'h1', startDate: day(3), endDate: day(5) }, { houseId: 'h1', startDate: day(9), endDate: day(12) }],
  };
}

const { houses, bookings } = process.argv.includes('--demo') ? demoData() : await loadFromFirestore();
const only = (process.env.STORY_HOUSES || '').split(',').map((x) => x.trim()).filter(Boolean);
if (only.length) houses.splice(0, houses.length, ...houses.filter((h) => only.includes(h.name) || only.includes(h.id)));
if (!houses.length) { console.error('В базе нет домиков.'); process.exit(1); }

// Сейчас домик один; если станет больше — берём тот, у которого свободная дата ближе всего.
const results = houses
  .map((h) => ({ house: h, free: nearestFree(bookings.filter((b) => b.houseId === h.id)) }))
  .filter((r) => r.free)
  .sort((a, b) => a.free.from.localeCompare(b.free.from));
if (!results.length) { console.error('Свободных дат в ближайший год нет — сторис не нужна.'); process.exit(2); }

const { house, free } = results[0];
await makeStory({ houseName: house.name || 'Домик', ...free, outFile });
console.log(`Готово: ${outFile}\n${house.name}: свободно с ${free.from}${free.nights ? `, ${free.nights} ноч.` : ''} (сегодня ${toDay(new Date())})`);
