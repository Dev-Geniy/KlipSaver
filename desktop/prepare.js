// Копирует интерфейс в desktop/app перед запуском или сборкой.
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(__dirname, 'app');
fs.rmSync(out, { recursive: true, force: true });
for (const e of ['index.html', 'manifest.webmanifest', 'css', 'js', 'vendor', 'icons']) fs.cpSync(path.join(root, e), path.join(out, e), { recursive: true });
fs.mkdirSync(path.join(__dirname, 'build'), { recursive: true });
fs.copyFileSync(path.join(root, 'icons', 'icon-512.png'), path.join(__dirname, 'build', 'icon.png'));
