/* Всё, что не зависит от Electron: проверка ссылок и аргументы yt-dlp. Покрыто тестами. */
'use strict';

const QUALITIES = ['max', '2160', '1080', '720', '480', 'audio'];

// Только обычные веб-ссылки: строка не должна превратиться в параметр yt-dlp или локальный файл.
function cleanUrl(text) {
  const s = String(text || '').trim();
  if (!s || s.length > 2000 || /\s/.test(s)) return null;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch (e) { return null; }
}

// klipsaver://download?url=… — ссылка с сайта. Только подставляет адрес, скачивание запускает человек.
function fromProtocol(text) {
  try {
    const u = new URL(text);
    return u.protocol === 'klipsaver:' ? cleanUrl(u.searchParams.get('url')) : null;
  } catch (e) { return null; }
}

function args({ url, quality, compat, dir, ffmpeg, node }) {
  const link = cleanUrl(url);
  if (!link) throw new Error('Это не похоже на ссылку');
  const q = QUALITIES.includes(quality) ? quality : 'max';
  const out = [
    '--ignore-config', '--no-playlist', '--newline', '--no-mtime', '--windows-filenames',
    '--progress', '--progress-template', 'download:KS|%(progress._percent_str)s|%(progress._speed_str)s|%(progress._eta_str)s',
    '--print', 'after_move:KSFILE|%(filepath)s',
    '-P', dir, '-o', '%(title).120B [%(id)s].%(ext)s',
  ];
  if (ffmpeg) out.push('--ffmpeg-location', ffmpeg);
  if (node) out.push('--js-runtimes', 'node:' + node);
  if (q === 'audio') {
    out.push('-f', 'ba/b', '-x', '--audio-format', 'mp3', '--audio-quality', '0');
  } else {
    // format_id "download" у TikTok — вариант с водяным знаком, его не берём.
    out.push('-f', 'bv*[format_id!=download]+ba/b[format_id!=download]');
    const sort = [];
    if (q !== 'max') sort.push('res:' + q); else sort.push('res');
    if (compat) sort.push('vcodec:h264', 'acodec:aac');
    out.push('-S', sort.join(','), '--merge-output-format', compat ? 'mp4' : 'mp4/mkv');
  }
  out.push('--', link);
  return out;
}

function parseLine(line) {
  if (line.startsWith('KSFILE|')) return { type: 'file', file: line.slice(7).trim() };
  if (!line.startsWith('KS|')) return null;
  const [, percent, speed, eta] = line.split('|').map((s) => s.trim());
  const n = parseFloat(percent);
  return { type: 'progress', percent: Number.isFinite(n) ? n : 0, speed, eta };
}

function explain(stderr) {
  const t = String(stderr);
  if (/Sign in to confirm|not a bot/i.test(t)) return 'Площадка просит подтвердить, что вы не бот. Попробуйте позже или из другой сети.';
  if (/private|login required|log in|empty media response/i.test(t)) return 'Видео закрытое или требует входа в аккаунт.';
  if (/Unsupported URL/i.test(t)) return 'Эта ссылка не поддерживается.';
  if (/DRM/i.test(t)) return 'Видео защищено DRM, его скачать нельзя.';
  const last = t.split('\n').filter((l) => l.startsWith('ERROR:')).pop();
  return last ? last.slice(7, 300) : 'Не получилось скачать. Нажмите «Обновить движок» и попробуйте ещё раз.';
}

const ENGINE = { win32: 'yt-dlp.exe', linux: 'yt-dlp_linux', darwin: 'yt-dlp_macos' };

module.exports = { QUALITIES, cleanUrl, fromProtocol, args, parseLine, explain, ENGINE };
