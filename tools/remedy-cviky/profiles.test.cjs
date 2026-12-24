const test=require('node:test'),assert=require('node:assert/strict');
const {matches,suggest,changes,switchProfile,transfer}=require('./dist/planner.js');
const x={id:5,name:'Test',dose:'A',position:'Vsedě',level:'Lehká',equipment:'Stabilní židle',area:'Koleno',approved:true,unassisted:false};
test('Filtry pracují i bez diakritiky a bez ohledu na pořadí slov',()=>{
 assert(matches(x,{area:'kolena',search:'zidle test',level:'lehka',position:'v sede',gear:'with'}));
 assert(!matches(x,{status:'waiting'}));assert(!matches(x,{gear:'none'}));
});
test('Výběr podle náročnosti, počtu a konkrétní pomůcky',()=>{
 const rows=[{...x,id:6,level:'Střední'},x,{...x,id:7,approved:false}];
 assert.deepEqual(suggest('bolest kolen, vsedě, se židlí',rows,{limit:'1'}),[{id:5,dose:'A'}]);
 assert.deepEqual(suggest('koleno, vsedě, ve stoje',rows),[]);
 assert.deepEqual(suggest('koleno, vleže',rows,{level:'Lehká'}),[]);
});
test('Schválená varianta se nezdvojuje a koncept nepřepíše základ',()=>{
 const rows=[{...x,id:0},{...x,template:0},{...x,id:8,template:0,approved:false}];
 assert.deepEqual(suggest('koleno',rows),[{id:5,dose:'A'}]);
});
test('Oddělené rozepsané sestavy',()=>{
 const s={client:0,plan:[x],query:'koleno',criteria:{level:'Lehká'}};
 switchProfile(s,1);assert.deepEqual(s.plan,[]);s.plan.push({id:9});switchProfile(s,0);
 assert.deepEqual(s.plan,[x]);assert.equal(s.criteria.level,'Lehká');
 switchProfile(s,1);assert.deepEqual(s.plan,[{id:9}]);
});
test('Historie rozlišuje čtyři stavy',()=>{
 const prev=[x,{id:8,dose:'A'},{id:10,dose:'A'}];
 assert.deepEqual(changes([x,{id:8,dose:'B'},{id:11}],prev).map(x=>x.change),['Beze změny','Změna dávky','Nový','Vynechán']);
});
test('Export obsahuje jen povolená pole a schválené položky',()=>{
 const out=transfer([x],[{...x,client:2,query:'test'}]);
 assert.deepEqual(Object.keys(out.exercises[0]),['name','dose','instructions','equipment','url']);
 assert.throws(()=>transfer([x],[{...x,approved:false}]));
});
