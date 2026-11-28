import test from 'node:test';
import assert from 'node:assert/strict';
import {detectedProvider} from '../public/source-picker.js';
test('source picker follows a valid pasted link and leaves ambiguous input alone',()=>{
  for(const [url,provider] of [
    ['https://youtu.be/M7lc1UVf-VE','youtube'],
    ['https://rutube.ru/video/62e86d1b2150c29bc46d8115604633ef/','rutube'],
    ['https://vkvideo.ru/video-233135040_456239150','vk'],
    ['https://drive.google.com/file/d/1v7T9tGRQznTzXe2TMceW2TA3lni8JZTe/view','drive'],
    ['https://media.example/film.m3u8','direct'],
    ['https://media.example/film.mp4','direct'],
    ['youtube','bad'],['https://youtube.com.evil.example/','bad'],
  ]) assert.equal(detectedProvider(url),provider==='bad'?null:provider);
});
