import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanSettings, translate } from '../public/settings.js';

test('preferences reject malformed values and clamp local volume', () => {
  assert.deepEqual(cleanSettings(null), {language:'ru', theme:'system', volume:100, voiceVolume:100, muted:false, nickname:''});
  assert.deepEqual(cleanSettings({language:'en', theme:'light', volume:151, voiceVolume:100, muted:true, nickname:''}),
    {language:'en', theme:'light', volume:100, voiceVolume:100, muted:true, nickname:''});
  assert.deepEqual(cleanSettings({language:'fr', theme:'broken', volume:-11, muted:1}),
    {language:'ru', theme:'system', volume:0, voiceVolume:100, muted:false, nickname:''});
  assert.equal(cleanSettings({volume:'42'}).volume,100);
});

test('English text keeps untranslated values and uses an own-key dictionary', () => {
  assert.equal(translate('ссылка на комнату','en'),'room link');
  assert.equal(translate('2 в комнате','en'),'2 in room');
  assert.equal(translate('ссылка на комнату','ru'),'ссылка на комнату');
  assert.equal(translate('constructor','en'),'constructor');
});
