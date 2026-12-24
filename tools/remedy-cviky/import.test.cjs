const test=require('node:test');
const assert=require('node:assert/strict');
const {match,ids,parse,limits}=require('./dist/import.js');
test('Šest známých videí',()=>{assert.equal(ids.length,6);ids.forEach((v,i)=>assert.equal(match(v),i))});
test('Názvy a diakritika',()=>{assert.equal(match('','Kočičí hřbet'),2);assert.equal(match('','Bird-dog'),4)});
test('Nejednoznačné a odlišné varianty',()=>{for(const t of ['Bird dog + glute bridge','single leg glute bridge','Banded clamshell','5 exercises',''])assert.equal(match('',t),-1)});
test('Externí text nemůže schválit kartu ani změnit zdroj',()=>{
 const data=Object.fromEntries(Object.keys(limits).map(k=>[k,'test']));
 assert.deepEqual(parse(JSON.stringify({...data,approved:true,url:'x',id:1})),data);
 assert.throws(()=>parse('{}'));assert.throws(()=>parse(JSON.stringify({...data,dose:'x'.repeat(60)})));
});
