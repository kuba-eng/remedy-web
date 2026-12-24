(function(root){
  const ids=['p4qaPRYlMew','Yd9wY25koVk','Y-s5X4yKPCs','tqp5XQPpTxY','LB3e4JBpNrw','O2KPabIoPPk'];
  const patterns=[/\b(pelvic tilt|podsazeni panve)\b/,/\b(single knee to chest|pritazeni kolene k hrudniku)\b/,/\b(cat stretch|kocici hrbet)\b/,/\b(glute bridge|hyzdovy most|panevni most)\b/,/\bbird dog\b/,/\b(clam ?shell|musle)\b/];
  function match(id,title=''){
    if(ids.includes(id))return ids.indexOf(id);
    const s=title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[-_]/g,' ');
    if(/\d|\b(standing|wall|seated|band|banded|single leg|weighted|variations?|routine|workout|advanced|modified|march|sestava|varianty|gumou|ve stoje|na jedne|cviku|exercises|progression|plank|bench|ball|dumbbell)\b/.test(s))return -1;
    const hits=patterns.map((p,i)=>p.test(s)?i:-1).filter(i=>i>=0);
    return hits.length===1?hits[0]:-1;
  }
  const limits={name:40,area:25,position:30,dose:35,start:85,end:85,note:180,equipment:45};
  function parse(text){
    const data=JSON.parse(text.trim().replace(/^```(json)?/i,'').replace(/```$/,''));
    const card={};
    for(const [k,max] of Object.entries(limits)){
      if(typeof data?.[k]!=='string'||!data[k].trim()||data[k].trim().length>max)throw Error(k);
      card[k]=data[k].trim();
    }
    return card;
  }
  const api={ids,match,parse,limits};
  if(typeof module!=='undefined')module.exports=api;else root.RemedyImport=api;
})(globalThis);
