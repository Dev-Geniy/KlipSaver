'use strict';
const test = require('node:test');
const assert = require('assert');
const core = require('../desktop/core.js');

test('принимаются только веб-ссылки', () => {
  assert.ok(core.cleanUrl(' https://youtu.be/abc '));
  for (const bad of ['--exec=calc', 'file:///etc/passwd', 'javascript:alert(1)', 'https://a b', '']) assert.strictEqual(core.cleanUrl(bad), null);
});
test('ссылка из протокола проверяется', () => {
  assert.strictEqual(core.fromProtocol('klipsaver://download?url=' + encodeURIComponent('https://x.com/v?a=1&b=2')), 'https://x.com/v?a=1&b=2');
  assert.strictEqual(core.fromProtocol('klipsaver://download?url=file%3A%2F%2F%2Fx'), null);
});
test('адрес идёт после --, водяной вариант исключён', () => {
  const a = core.args({ url: 'https://youtu.be/abc', quality: '720', compat: true, dir: '/tmp' });
  assert.deepStrictEqual(a.slice(-2), ['--', 'https://youtu.be/abc']);
  assert.ok(a[a.indexOf('-f') + 1].includes('format_id!=download'));
  assert.ok(a[a.indexOf('-S') + 1].startsWith('res:720'));
});
test('прогресс разбирается', () => {
  assert.strictEqual(core.parseLine('KS| 42.5%|1MiB/s|00:03').percent, 42.5);
  assert.strictEqual(core.parseLine('KSFILE|/a/b.mp4').file, '/a/b.mp4');
});
