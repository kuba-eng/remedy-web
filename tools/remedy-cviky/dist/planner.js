/* Browser and Node share the same deterministic preview rules. */
(function (root) {
  function normalize(value) {
    if (typeof value !== 'string') return '';
    return value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function youtube(value) {
    try {
      const url = new URL(value.trim());
      if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
      const host = url.hostname.replace(/^(www|m)\./, '');
      const path = url.pathname.slice(1).replace(/\/$/, '').split('/');
      const [route, clip] = path;
      if (path.length !== (host === 'youtube.com' && route !== 'watch' ? 2 : 1)) return null;
      let id;
      if (host === 'youtu.be') id = route;
      if (host === 'youtube.com') {
        if (route === 'watch') id = url.searchParams.get('v');
        if (['shorts', 'embed'].includes(route)) id = clip;
      }
      if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;
      if (url.searchParams.getAll('v').length > 1 || url.searchParams.getAll('t').length + url.searchParams.getAll('start').length > 1) return null;
      const time = url.searchParams.get('t') || url.searchParams.get('start') || '0';
      const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(time);
      if (!match || (match[1] && +match[2] >= 60) || ((match[1] || match[2]) && +match[3] >= 60)) return null;
      const seconds = Number(match[1] || 0)*3600 + Number(match[2] || 0)*60 + Number(match[3] || 0);
      if (!Number.isSafeInteger(seconds) || seconds > 604800) return null;
      return 'https://www.youtube.com/watch?v=' + id + (seconds ? '&t=' + seconds + 's' : '');
    } catch { return null; }
  }
  function areaKey(value){
    const s=normalize(value).replace(/^(bolest(i)? |bolava |bolave )(v )?/,'');
    const groups={bedra:['bedra','bedrech','beder','bederni pater','bederni patere'],koleno:['koleno','kolena','koleni','kolen','kolenou'],kycle:['kycel','kycle','kycli'],ramena:['rameno','ramene','ramena','ramen','rameni'],kotnik:['kotnik','kotniku','kotniky','kotnicich']};
    return Object.keys(groups).find(k=>groups[k].includes(s))||s;
  }
  function positionKey(v){return normalize(v).replace(/^jen /,'').replace(/^v stoje$|^vestoje$|^ve stoji$/,'ve stoje').replace(/^v sede$/,'vsede')}
  function matches(x,f={}){
    return (!f.area||areaKey(x.area)===areaKey(f.area))&&(!f.position||positionKey(x.position)===positionKey(f.position))&&
      (!f.level||normalize(x.level)===normalize(f.level))&&(!f.gear||(f.gear==='none'?x.unassisted===true:f.gear==='with'?x.unassisted===false:normalize(x.equipment)===normalize(f.gear)))&&
      (!f.status||(f.status==='ready'?x.approved===true:x.approved!==true))&&
      normalize(f.search).split(/\s+/).every(term=>normalize([x.name,x.area,x.position,x.equipment,x.level].join(' ')).includes(term));
  }
  function suggest(input,library,f={}){
    if(!Array.isArray(library))return [];
    const parts=normalize(input).split(/[,;]+/).map(x=>x.trim());
    const key=areaKey(parts.shift());
    const restrictions=parts.map(p=>{
      if(['vleze','na vsech ctyrech','ve stoje','vsede'].includes(positionKey(p)))return {position:p};
      if(p==='bez pomucek')return {gear:'none'};
      if(['lehka','lehke','stredni','narocna','narocne'].includes(p))return {level:p.replace(/e$/,'a')};
      if(p==='s zidli'||p==='se zidli')return {search:'zidl'};
      return null;
    });
    if(!key||restrictions.includes(null))return [];
    const candidates=new Map();
    for(const x of library){
      if(!x||x.approved!==true||!Number.isSafeInteger(x.id)||!normalize(x.dose)||!normalize(x.position)||areaKey(x.area)!==key)continue;
      if(!matches(x,f)||!restrictions.every(r=>matches(x,r)))continue;
      candidates.set(x.template>=0?'t'+x.template:x.id<3?'t'+x.id:'x'+x.id,x);
    }
    const rank=x=>['lehka','stredni','narocna'].indexOf(normalize(x.level))+1||4;
    return [...candidates.values()].sort((a,b)=>rank(a)-rank(b)).slice(0,[1,2,3,4,5,6].includes(+f.limit)?+f.limit:undefined).map(x=>({id:x.id,dose:x.dose}));
  }
  function switchProfile(s,id){
    if(id===s.client)return;
    s.working??={};
    s.working[s.client]={plan:s.plan,query:s.query,criteria:s.criteria||{},layout:s.layout||'compact'};
    Object.assign(s,{client:id,plan:[],query:'',criteria:{},layout:'compact'},s.working[id]||{});
  }
  function changes(plan,previous){
    const old=new Map(previous.map(x=>[x.id,x.dose]));
    return [...plan.map(x=>({...x,change:!old.has(x.id)?'Nový':old.get(x.id)!==x.dose?'Změna dávky':'Beze změny',before:old.get(x.id)})),
      ...previous.filter(x=>!plan.some(p=>p.id===x.id)).map(x=>({...x,change:'Vynechán'}))];
  }
  function transfer(plan,library){
    if(!plan.length||plan.length>50)throw Error('Zkontrolujte počet cviků (1–50).');
    const exercises=plan.map(({id,dose})=>{
      const x=library.find(o=>o.id===id);
      if(!x||x.approved!==true||!normalize(dose))throw Error('Přenést lze jen schválené cviky s dávkou.');
      return {name:x.name,dose,instructions:[x.start,x.end,x.note].filter(Boolean).join(' '),equipment:x.equipment||'',url:youtube(x.url)||''};
    });
    return {format:'remedy-exercises-v1',exercises};
  }
  function reorder(list, from, to) {
    if (![from,to].every(i => Number.isInteger(i) && i >= 0 && i < list.length)) return list;
    const result = list.slice();
    result.splice(to, 0, ...result.splice(from, 1));
    return result;
  }
  const api = {normalize, youtube, suggest, reorder, areaKey, matches, switchProfile, changes, transfer};
  if (typeof module !== 'undefined') module.exports = api;
  else root.RemedyPlanner = api;
})(globalThis);
