// Публикует instagram/out/story.png как сторис: Cloudinary (публичная ссылка) -> Instagram Graph API.
//
// БЕЗ флага --publish ничего не отправляется (только проверка настроек).
//   node --env-file=.env instagram/publish-story.mjs            — проверка
//   node --env-file=.env instagram/publish-story.mjs --publish  — реальная публикация
//
// Переменные: INSTAGRAM_ACCESS_TOKEN, INSTAGRAM_ACCOUNT_ID, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out', 'story.png');
const need = ['INSTAGRAM_ACCESS_TOKEN', 'INSTAGRAM_ACCOUNT_ID', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
const missing = need.filter((k) => !process.env[k]);
if (missing.length) { console.error('Не заданы переменные:', missing.join(', ')); process.exit(1); }
if (!fs.existsSync(file)) { console.error('Нет картинки. Сначала: node instagram/generate-story.mjs'); process.exit(1); }
if (!process.argv.includes('--publish')) { console.log('Настройки на месте, картинка есть. Для публикации добавьте --publish.'); process.exit(0); }

const E = process.env;
// Токен EAA... (Facebook login) работает через graph.facebook.com, токен IGAA... (Instagram login) через graph.instagram.com
const API = process.env.INSTAGRAM_ACCESS_TOKEN.startsWith('EAA') ? 'https://graph.facebook.com/v21.0' : 'https://graph.instagram.com/v21.0';

async function upload() {
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { overwrite: 'true', public_id: 'residence-story', timestamp }; // всегда один и тот же файл, перезаписывается
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&');
  const signature = crypto.createHash('sha1').update(toSign + E.CLOUDINARY_API_SECRET).digest('hex');
  const form = new FormData();
  form.append('file', new Blob([fs.readFileSync(file)], { type: 'image/png' }), 'story.png');
  for (const [k, v] of Object.entries(params)) form.append(k, String(v));
  form.append('api_key', E.CLOUDINARY_API_KEY);
  form.append('signature', signature);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${E.CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body: form });
  const j = await r.json();
  if (!r.ok) throw new Error('Cloudinary: ' + (j.error?.message || r.status));
  return j.secure_url + '?v=' + timestamp; // версия, чтобы Instagram не взял старую копию из кэша
}

async function ig(pathPart, body) {
  const r = await fetch(`${API}/${pathPart}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${E.INSTAGRAM_ACCESS_TOKEN}` },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Instagram: ' + (j.error?.message || r.status));
  return j;
}

const imageUrl = await upload();
console.log('Картинка загружена.');
const { id } = await ig(`${E.INSTAGRAM_ACCOUNT_ID}/media`, { image_url: imageUrl, media_type: 'STORIES' });

for (let i = 0; i < 20; i++) { // ждём, пока Instagram обработает
  const r = await fetch(`${API}/${id}?fields=status_code`, { headers: { Authorization: `Bearer ${E.INSTAGRAM_ACCESS_TOKEN}` } });
  const s = (await r.json()).status_code;
  if (s === 'FINISHED') break;
  if (s === 'ERROR' || s === 'EXPIRED') throw new Error('Instagram не смог обработать картинку: ' + s);
  await new Promise((res) => setTimeout(res, 3000));
}
const pub = await ig(`${E.INSTAGRAM_ACCOUNT_ID}/media_publish`, { creation_id: id });
console.log('Сторис опубликована, id:', pub.id);
