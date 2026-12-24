(function(root){
  function group(items,mode){
    if(!items.length||items.some(x=>x?.approved!==true))return [];
    const size=mode==='single'?1:3,groups=[];
    for(let i=0;i<items.length;i+=size)groups.push(items.slice(i,i+size));
    return groups;
  }
  function shortLink(input,validate){
    const safe=validate(input);
    if(!safe)return '';
    const p=new URL(safe).searchParams;
    return 'https://youtu.be/'+p.get('v')+(p.has('t')?'?t='+p.get('t'):'');
  }
  if(typeof module!=='undefined')module.exports={group,shortLink};
  else root.RemedyPrint={group,shortLink};
})(globalThis);
