const {test}=require('node:test');
const assert=require('node:assert/strict');
const {languageCode}=require('./locale.cjs');
test('native locale boundary accepts only the three explicit UI codes',()=>{
 for(const code of ['ru','en','zh'])assert.equal(languageCode(code),code);
 for(const value of ['',null,{},'constructor','EN','zh-CN','en;process.exit()','ru\n','中文'])assert.equal(languageCode(value),null);
});
