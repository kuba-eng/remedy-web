const assert=require('node:assert/strict'),test=require('node:test');
const read=require('./dist/inbox.js'),{parse,limits}=require('./dist/import.js'),{youtube}=require('./dist/planner.js');
const draft={...Object.fromEntries(Object.keys(limits).map(k=>[k,'test'])),key:'a'.repeat(24),kind:'video',ratio:1.75,evidence:'0–3 s',url:'',approved:true,id:100};
const check=list=>read(list,parse,youtube);
test('Návrh nikdy nepřebírá schválení ani ID',()=>{const [x]=check([draft]);assert.equal(x.approved,false);assert.equal(x.id,undefined);assert.equal(x.url,'')});
test('Neplatné odkazy a cesty',()=>{for(const t of [{key:'../p'},{url:'javascript:1'},{kind:'auto'},{name:''},{ratio:0}])assert.equal(check([{...draft,...t}]).length,0)});
test('Duplicitní návrh a poškozený záznam',()=>assert.equal(check([null,draft,draft]).length,1));
test('Odkaz s časem',()=>assert.equal(check([{...draft,url:'https://youtu.be/tqp5XQPpTxY?t=1m'}])[0].url,'https://www.youtube.com/watch?v=tqp5XQPpTxY&t=60s'));
