const run = async () => {
const {default:test}=await import('node:test');
const {default:assert}=await import('node:assert/strict');
const {default:{suggest,reorder,youtube}}=await import('./dist/planner.js');
const a = {id:1, area:'Bedra', dose:'demo', approved:true, position:'Vleže', unassisted:true};
const lib = [a, {...a,id:2,position:'Na všech čtyřech'}, {...a,id:3,approved:false}];
test('aliases, order and approval', () => {
  for (const q of ['bolest beder','BOLEST V BEDRECH','bolest v bedrech']) assert.deepEqual(suggest(q,lib).map(x=>x.id), [1,2]);
});
test('unknown restrictions never silently ignored', () => {
  for (const q of ['bedra, po operaci','bedra, ve stoje','koleno','']) assert.deepEqual(suggest(q,lib), []);
});
test('explicit position and equipment', () => {
  assert.equal(suggest('bedra, jen vleže, bez pomůcek',lib).length,1);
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
test('general or missing symptoms do not imply low back',()=>{
  for (const q of [null,undefined,123,'záda','bolest zad','kříže']) assert.deepEqual(suggest(q,lib),[]);
});
test('reject incomplete or unapproved data',()=>{
  assert.deepEqual(suggest('bedra',[null,{}, {...a,approved:'false'},{...a,position:null}]),[]);
  assert.deepEqual(suggest('bedra',undefined),[]);
});
test('knee exercises in standing position',()=>{
  assert.deepEqual(suggest('bolest kolena, ve stoje',[{...a,area:'Koleno',position:'Ve stoje'}]),[{id:1,dose:'demo'}]);
});
test('invalid paths and conflicting timestamps',()=>{
  for(const u of ['https://youtu.be/abcdef12345/extra','https://youtube.com/embed/abcdef12345/a','https://youtu.be/abcdef12345?t=0&start=5','https://youtu.be/abcdef12345?t=1m99s'])assert.equal(youtube(u),null);
});
test('boundaries for movement',()=>{
  assert.deepEqual(reorder([1,2,3],0,2),[2,3,1]);
  for(const i of [-1,0.5,3])assert.deepEqual(reorder([1,2,3],i,1),[1,2,3]);
});
};
run();
