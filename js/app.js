(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const desktop = window.klipDesktop;
  const say = (text, error) => { $('status').textContent = text || ''; $('status').className = error ? 'err' : ''; };
  const store = {
    get: (k) => { try { return localStorage.getItem('klipsaver:' + k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem('klipsaver:' + k, v); } catch (e) {} },
  };
  const validUrl = (s) => { try { const u = new URL(s.trim()); return /^https?:$/.test(u.protocol) && !/\s/.test(s.trim()) ? u.href : null; } catch (e) { return null; } };

  let theme = store.get('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  $('btnTheme').onclick = () => { theme = theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = theme; store.set('theme', theme); };
  $('ver').textContent = '· версия ' + self.KLIP_VERSION;

  for (const w of self.KLIP_CONFIG.wallets) {
    const box = document.createElement('div'); box.className = 'wallet';
    const code = window.qrcode(0, 'M'); code.addData(w.address); code.make();
    const img = new Image(); img.src = code.createDataURL(4, 8); img.alt = 'QR-код кошелька';
    const info = document.createElement('div');
    const title = document.createElement('b'); title.textContent = w.label + ' · ' + w.network;
    const address = document.createElement('code'); address.textContent = w.address;
    const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'chip'; copy.textContent = 'Копировать адрес';
    copy.onclick = () => navigator.clipboard.writeText(w.address).then(() => { copy.textContent = 'Скопировано'; }, () => getSelection().selectAllChildren(address));
    info.append(title, address, copy); box.append(img, info); $('wallets').append(box);
  }
  const welcome = () => { if (!$('welcome').open) $('welcome').showModal(); };
  $('btnDonate').onclick = welcome;

  const busy = (on) => { $('go').disabled = on; $('btnCancel').hidden = !on; $('bar').hidden = !on; };

  $('form').onsubmit = async (e) => {
    e.preventDefault();
    const url = validUrl($('url').value);
    if (!url) return say('Вставьте ссылку, которая начинается с https://', true);
    if (!desktop) {
      location.href = 'klipsaver://download?url=' + encodeURIComponent(url);
      return say('Открываю в программе KlipSaver. Если ничего не произошло, сначала установите её.');
    }
    $('btnShow').hidden = true; $('bar').removeAttribute('value'); busy(true); say('Начинаю…');
    const result = await desktop.download({ url, quality: $('quality').value, compat: $('compat').checked }).catch((err) => ({ error: err.message }));
    busy(false);
    if (result.error) return say(result.error, true);
    if (result.cancelled) return say('Отменено');
    say('Готово: ' + result.name);
    $('btnShow').hidden = false;
  };

  $('btnPaste').onclick = async () => {
    try { $('url').value = (await (desktop ? desktop.paste() : navigator.clipboard.readText())).trim(); }
    catch (e) { say('Браузер не дал доступ к буферу: вставьте через Ctrl+V', true); }
    $('url').focus();
  };

  if (desktop) {
    document.querySelectorAll('.web').forEach((el) => el.remove());
    document.querySelector('.desktop').hidden = false;
    $('logo').removeAttribute('href');
    const setLink = (url) => { if (url) { $('url').value = url; say('Ссылка получена. Проверьте и нажмите «Скачать».'); } };
    desktop.onLink(setLink); desktop.pending().then(setLink);
    desktop.onStatus((t) => say(t));
    desktop.onProgress((p) => { $('bar').value = p.percent; say('Загрузка ' + Math.round(p.percent) + '% · ' + p.speed + ' · осталось ' + p.eta); });
    desktop.onUpdate((v) => { $('btnUpdate').hidden = false; $('btnUpdate').textContent = 'Обновить до ' + v; });
    desktop.folder().then((d) => { $('folder').textContent = d; });
    $('btnFolder').onclick = async () => { $('folder').textContent = await desktop.chooseFolder(); };
    $('btnEngine').onclick = async () => { $('btnEngine').disabled = true; say('Обновляю движок…'); say(await desktop.updateEngine()); $('btnEngine').disabled = false; };
    $('btnUpdate').onclick = () => { say('Скачиваю обновление…'); desktop.installUpdate(); };
    $('btnCancel').onclick = () => desktop.cancel();
    $('btnShow').onclick = () => desktop.showFile();
  }
  welcome();
})();
