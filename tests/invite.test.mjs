import assert from 'node:assert/strict';
import test from 'node:test';
import {invitationPath} from '../public/invite.js';
const origin='https://170.168.16.240', path='/r/abcABC123_-abcABC123_-ab';
test('an invitation stays on this room server and discards incidental query and fragment',()=>{
  assert.equal(invitationPath(origin+path+'?ignored=1#top',origin),path);
  assert.equal(invitationPath(path,origin),path);
  for(const value of ['https://example.com'+path,'//example.com'+path,'https://example.com@170.168.16.240'+path,origin+'/r/too-short',origin+'/r/abc%2f',origin+'/foo','javascript:alert(1)'])
    assert.equal(invitationPath(value,origin),null);
});
