(function(root){
  function read(data,parser,yt){
    const cards=[];
    if(!Array.isArray(data))return cards;
    for(const row of data){
      try{
        const {key,evidence,kind,ratio}=row;
        if(!/^[a-f0-9]{24}$/.test(key)||typeof key!=='string'||cards.some(x=>x.key===key))continue;
        if(!Number.isFinite(ratio)||ratio<1.4||ratio>2.1||typeof evidence!=='string'||!evidence.trim()||evidence.length>170)continue;
        const origin=({guide:'Návrh podle metodiky',demo:'Testovací animace',video:'Rozbor videa',frames:'Rozbor snímků'})[kind];
        if(typeof origin!=='string')continue;
        const url=row.url?yt(row.url):'';
        if(url===null)continue;
        cards.push({...parser(JSON.stringify(row)),key,url,level:row.level||'Lehká',unassisted:row.equipment==='Bez pomůcek',guide:['https://www.nhs.uk/live-well/exercise/strength-exercises/','https://www.opalreturntowork.nhs.uk/exercises/seated-knee-extension/'].includes(row.guide)?row.guide:'',title:evidence,origin,ratio,template:-1,approved:false});
      }catch{}
    }
    return cards;
  }
  if(typeof module!=='undefined')module.exports=read;else root.readRemedyInbox=read;
})(globalThis);
