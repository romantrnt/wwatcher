import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {configureTurn,turnTicket} from '../server/turn.mjs';

test('TURN opt-in validates config; direct voice remains available by default',()=>{
  assert.equal(configureTurn(),null);
  assert.equal(turnTicket(null,'alice',1000),undefined);
  assert.throws(()=>configureTurn({urls:'turn:relay.example:3478',secret:'small'}));
  assert.throws(()=>configureTurn({urls:'https://relay.example:3478',secret:'x'.repeat(32)}));
});
test('TURN ticket has expiration and member-bound HMAC, never returns the server secret',()=>{
  const secret='a'.repeat(48);
  const cfg=configureTurn({urls:'turn:relay.example:3478?transport=udp, turns:relay.example:5349?transport=tcp',secret});
  const a=turnTicket(cfg,'alice',1000), b=turnTicket(cfg,'bob',1000);
  assert.equal(a.username,'21601:alice');
  assert.equal(a.credential,createHmac('sha1',secret).update(a.username).digest('base64'));
  assert.notEqual(a.credential,b.credential);
  assert.equal(a.urls.length,2);
  assert.equal(JSON.stringify(a).includes(secret),false);
});
