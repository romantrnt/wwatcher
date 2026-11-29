import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanSettings, translate } from '../public/settings.js';

test('preferences reject malformed values and clamp local volume', () => {
  assert.deepEqual(cleanSettings(null), {language:'ru', theme:'dark', volume:100, voiceVolume:100, muted:false, nickname:''});
  assert.deepEqual(cleanSettings({language:'en', theme:'light', volume:151, voiceVolume:100, muted:true, nickname:''}),
    {language:'en', theme:'light', volume:100, voiceVolume:100, muted:true, nickname:''});
  assert.deepEqual(cleanSettings({language:'fr', theme:'broken', volume:-11, muted:1}),
    {language:'ru', theme:'dark', volume:0, voiceVolume:100, muted:false, nickname:''});
  assert.equal(cleanSettings({volume:'42'}).volume,100);
});

test('English text keeps untranslated values and uses an own-key dictionary', () => {
  assert.equal(translate('ссылка на комнату','en'),'Room link');
  assert.equal(translate('2 в комнате','en'),'2 in room');
  assert.equal(translate('ссылка на комнату','ru'),'Ссылка на комнату');
  assert.equal(translate('constructor','en'),'Constructor');
});

 test('Chinese preferences, room controls and invitation counts are localized',()=>{
  assert.equal(cleanSettings({language:'zh'}).language,'zh');
  assert.equal(translate('Настройки комнаты','zh'),'房间设置');
  assert.equal(translate('Войти в комнату','zh'),'加入房间');
  assert.equal(translate('3 в комнате','zh'),'3 人在房间');
  assert.equal(translate('constructor','zh'),'constructor');
 });

test('sentence-case room labels retain their English translations',()=>{
 assert.equal(translate('Чат','en'),'Chat');
 assert.equal(translate('Очередь','en'),'Queue');
 assert.equal(translate('Люди','en'),'People');
});
