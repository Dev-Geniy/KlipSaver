/* Движок yt-dlp: скачивается при первом запуске из официального релиза и проверяется по SHA-256. */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ENGINE } = require('./core.js');

const BASE = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/';

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Не удалось скачать движок: HTTP ' + res.status);
  return Buffer.from(await res.arrayBuffer());
}

async function install(dir) {
  const name = ENGINE[process.platform];
  if (!name) throw new Error('Эта система пока не поддерживается');
  const [sums, body] = await Promise.all([get(BASE + 'SHA2-256SUMS'), get(BASE + name)]);
  const line = sums.toString().split('\n').find((l) => l.trim().split(/\s+/)[1] === name);
  const hash = crypto.createHash('sha256').update(body).digest('hex');
  if (!line || line.trim().split(/\s+/)[0] !== hash) throw new Error('Контрольная сумма движка не совпала, попробуйте ещё раз');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name);
  fs.writeFileSync(file + '.part', body, { mode: 0o755 });
  fs.renameSync(file + '.part', file);
  return file;
}

module.exports = { install, file: (dir) => path.join(dir, ENGINE[process.platform] || 'yt-dlp') };
