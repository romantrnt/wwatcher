// UI preference only. Never evaluate arbitrary locale text as JavaScript.
function languageCode(value){return typeof value==='string'&&['ru','en','zh'].includes(value)?value:null;}
module.exports={languageCode};
