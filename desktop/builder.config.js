'use strict';
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const self = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'version.js'), 'utf8'), { self });

module.exports = {
  appId: 'io.github.devgeniy.klipsaver',
  productName: 'KlipSaver',
  extraMetadata: { version: self.KLIP_VERSION },
  directories: { output: 'dist' },
  files: ['main.js', 'preload.js', 'core.js', 'engine.js', 'app/**/*'],
  asarUnpack: ['node_modules/ffmpeg-static/**'],
  protocols: [{ name: 'KlipSaver', schemes: ['klipsaver'] }],
  publish: [{ provider: 'github', owner: 'Dev-Geniy', repo: 'KlipSaver', releaseType: 'release' }],
  releaseInfo: { releaseNotes: self.KLIP_NOTES.join('\n') },
  win: { target: 'nsis' },
  nsis: { oneClick: false, perMachine: false, allowToChangeInstallationDirectory: true, createDesktopShortcut: true, artifactName: 'KlipSaver-setup-${version}.${ext}', shortcutName: 'KlipSaver' },
  linux: { target: 'AppImage', category: 'Utility', artifactName: 'KlipSaver-${version}.${ext}' },
};
