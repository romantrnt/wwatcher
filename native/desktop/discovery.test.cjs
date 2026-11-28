const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DELAY_MS,INTERVAL_MS,shouldDiscover,availableHint}=require('./discovery.cjs');
test('silent checks start after launch and are limited per installed version',()=>{
 const build='v0.1.0-rc.1',now=1700000000000;
 assert.equal(DELAY_MS,15000);
 assert.equal(INTERVAL_MS,43200000);
 assert.equal(shouldDiscover(undefined,build,now),true);
 assert.equal(shouldDiscover({at:now,build},build,now),false);
 assert.equal(shouldDiscover({at:now-INTERVAL_MS+1,build},build,now),false);
 assert.equal(shouldDiscover({at:now-INTERVAL_MS,build},build,now),true);
 assert.equal(shouldDiscover({at:now+1000,build},build,now),true);
 assert.equal(shouldDiscover({at:now,build},'v0.2.0',now),true);
 assert.equal(shouldDiscover({at:'foo',build},build,now),true);
});
test('persisted version is only a version hint for the right update channel',()=>{
 assert.equal(availableHint({available:'v0.1.0-rc.2'},'v0.1.0-rc.1'),'v0.1.0-rc.2');
 assert.equal(availableHint({available:'v0.1.0-rc.1'},'v0.1.0-rc.1'),null);
 assert.equal(availableHint({available:'v0.2.0-rc.1'},'v0.1.0'),null);
 assert.equal(availableHint({available:'https://random.example/app.exe'},'v0.1.0-rc.1'),null);
});
