const test = require('node:test');
const assert = require('node:assert/strict');
const {suggest, reorder, youtube} = require('./dist/planner.js');
const a = {id:1, area:'Bedra', dose:'demo', approved:true, position:'Vleže', unassisted:true};
const lib = [a, {...a,id:2,position:'Na všech čtyřech'}, {...a,id:3,approved:false}];
test('aliases, order and approval', () => {
  for (const q of ['bolest beder','BOLEST V BEDRECH','záda']) assert.deepEqual(suggest(q,lib).map(x=>x.id), [1,2]);
});
test('unknown restrictions never silently ignored', () => {
  for (const q of ['bedra, po operaci','bedra, ve stoje','koleno','']) assert.deepEqual(suggest(q,lib), []);
});
test('explicit position and equipment', () => {
  assert.equal(suggest('záda, jen vleže, bez pomůcek',lib).length,1);
  assert.equal(suggest('bedra, bez pomucek',[{...a,unassisted:false}]).length,0);
});
test('plan edits leave library intact', () => {
  const p = suggest('bedra',lib);
  p[0].dose='changed';
  assert.equal(a.dose,'demo');
  assert.equal(reorder(p,0,1)[0].id,2);
  assert.equal(p[0].id,1);
});
test('clip aliases and timestamps', () => {
  assert.equal(youtube('https://youtu.be/abcdef12345?t=1m4s'), youtube('https://www.youtube.com/shorts/abcdef12345?start=64'));
  assert.equal(youtube('https://youtu.be/abcdef12345?t=1m4s'),'https://www.youtube.com/watch?v=abcdef12345&t=64s');
});
test('reject unsupported URLs', () => {
  for (const u of ['javascript:1','https://youtube.com.example.org/watch?v=abcdef12345','https://youtu.be/abc','http://youtu.be/abcdef12345']) assert.equal(youtube(u), null);
});
