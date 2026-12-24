const test=require('node:test'),assert=require('node:assert/strict');
const {shortLink,group}=require('./dist/print.js'),{youtube}=require('./dist/planner.js'),qr=require('./dist/qr-local.js');
const items=Array.from({length:7},(_,id)=>({approved:true,id}));
test('Rozložení zachová pořadí a poslední stránku',()=>{
 for(const mode of ['single','compact']){
 const pages=group(items,mode);assert.deepEqual(pages.flat(),items);
 assert.deepEqual(pages.map(p=>p.length),mode==='compact'?[3,3,1]:[1,1,1,1,1,1,1]);
 }});
test('Neschválený nebo neúplný plán není tisknutelný',()=>{
 for(const x of [{approved:false},{approved:1},undefined])assert.deepEqual(group([...items,x]),[]);
});
test('QR zachová čas a vynechá měřicí parametry',()=>{
 const link=shortLink('https://www.youtube.com/watch?v=QxsmVexWs_4&t=1m5s&si=abc',youtube);
 assert.equal(link,'https://youtu.be/QxsmVexWs_4?t=65s');
 assert.equal(shortLink('https://example.com/',youtube),'');
 assert.equal(shortLink('',youtube),'');
 assert.equal(qr(link),qr(link));assert.notEqual(qr(link),qr(link.slice(0,-5)));
 assert.match(qr(link),/^<svg .*<path/);
});
