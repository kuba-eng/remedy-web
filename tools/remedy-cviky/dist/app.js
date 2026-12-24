'use strict';
const $=q=>document.querySelector(q);
const {normalize,youtube,suggest,reorder}=RemedyPlanner;
const escapeText=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const e=escapeText;
const dialog=$('#dialog');
const key='remedy.smaragd.demo.2';
const source='https://www.nhsinform.scot/illnesses-and-conditions/muscle-bone-and-joints/neck-and-back-problems-and-conditions/exercises-for-back-pain/';
const people=['Jan Novák','Eva Malá','Petr Veselý'];
const catalog=[
  ['Jemné podsazení pánve','6 pomalých opakování','Pokrčte kolena a opřete chodidla.','S výdechem přibližte bedra k podložce.','Pánev naklopte jen mírně a pak uvolněte. Hýždě nechte na podložce.'],
  ['Přitažení kolene k hrudníku','5× na každou stranu','Hlavu a ramena nechte na podložce.','Oběma rukama přitáhněte jedno koleno.','Druhé chodidlo zůstává na zemi. Vraťte nohu a vystřídejte strany. Koleno netahejte silou.'],
  ['Kočičí hřbet','6 pomalých opakování','Držte hlavu v prodloužení páteře.','S výdechem pomalu zakulaťte záda.','Dlaně dejte pod ramena, kolena pod kyčle. Vraťte se do rovné polohy bez prohnutí v bedrech.']
].map(([name,dose,start,end,note],id)=>({name,dose,start,end,note,id,area:'Bedra',approved:true,position:id===2?'Na všech čtyřech':'Vleže',unassisted:true}));
function initial(){
  return {extra:[],client:0,query:'Bolest beder',plan:suggest('bedra',catalog),saved:[]};
}
let state=initial(),persistent=true;
try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved&&Array.isArray(saved.extra)&&Array.isArray(saved.plan)&&Array.isArray(saved.saved)&&people[saved.client])state=saved;
}catch{persistent=false}
const library=()=>catalog.concat(state.extra);
const find=id=>library().find(x=>x.id===id);
const current=()=>people[state.client];
let last=null,timer,filter='',listMode=false;
const pages=['Tvůrce plánu','Knihovna cviků','Klienti','Uložené plány'];
const hashes=['plan','knihovna','klienti','ulozene'];
const tab=()=>Math.max(0,hashes.indexOf(location.hash.slice(1)));
function toast(msg){
  const node=$('#toast');node.textContent=msg;node.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>node.hidden=true,3200);
}
function persist(){
  try{localStorage.setItem(key,JSON.stringify(state));persistent=true}
  catch{persistent=false;toast('Uložení selhalo. Změny platí jen do obnovení stránky.')}
}
function change(plan){
  last=state.plan;state.plan=plan;persist();render();
}
function go(i){
  dialog.close();$('#side').classList.remove('open');filter='';
  if(tab()===i)render();else location.hash=hashes[i];
  scrollTo(0,0);
}
window.addEventListener('hashchange',()=>{dialog.close();filter='';render();scrollTo(0,0)});
function button(action,icon,label,cls='icon',disabled=false){
  return '<button type="button" class="'+cls+'" data-act="'+action+'" aria-label="'+e(label)+'" title="'+e(label)+'" '+(disabled?'disabled':'')+'>'+(icons[icon]||'')+(cls.split(' ').includes('icon')?'':e(label))+'</button>';
}
const tag=(s,icon='')=>'<span class="tag ok">'+(icons[icon]||'')+e(s)+'</span>';
function avatar(name){return '<div class="avatar">'+name.split(' ').map(s=>s[0]).join('')+'</div>'}
function modal(title,html,width=530){
  dialog.style.width='min('+width+'px,95vw)';
  dialog.innerHTML='<div class="row spread"><h2>'+e(title)+'</h2>'+button('close','X','Zavřít')+'</div>'+html;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function pose(id,phase=1,compact=false){
  if(id>2)return '<div class="pose">'+icons.Video+'</div>';
  const y=(compact?[42,434,840]:[89,481,840])[id], h=compact||id===2?358:263;
  return '<div class="pose '+(id===2?'cat':'')+'" style="--x:'+(-100*phase)+'%;--y:'+(-100*y/h)+'%"><img alt="'+e(phase?catalog[id].end:catalog[id].start)+'" src="cviky.png"></div>';
}
function pictures(x){
  return '<div class="pics"><div>'+pose(x.id,0)+'<strong>'+e(x.start)+'</strong></div><div>'+pose(x.id)+'<strong>'+e(x.end)+'</strong></div></div>';
}
const urlOf=x=>x.id<3?source:youtube(x.url);
const videoLink=x=>urlOf(x)?'<a href="'+e(urlOf(x))+'" target="_blank" rel="noopener noreferrer">'+(x.id<3?'NHS inform · Videoukázky v angličtině':'Pustit video na YouTube')+' ↗</a>':'';
function planTitle(){
  return state.plan.length&&state.plan.every(p=>find(p.id).area==='Bedra')?'Domácí cvičení pro bedra':'Domácí cvičení';
}
function paper(){
  let out='';
  for(let i=0;i<state.plan.length;i+=3){
    const chunk=state.plan.slice(i,i+3), hasBase=chunk.some(x=>x.id<3);
    const blocks=chunk.map(({id,dose},j)=>{
      const x=find(id);
      return '<section class="exercise"><div class="row"><span class="no">'+String(i+j+1).padStart(2,'0')+'</span><h3 class="grow">'+e(x.name)+'</h3><b>'+e(dose)+'</b></div>'+
        (id<3?pictures(x)+'<div>'+e(x.note)+'</div>':'<div class="custom">'+e(x.note)+'<br>'+videoLink(x)+'</div>')+'</section>';
    }).join('');
    out+='<div class="paper"><div class="page"><div class="over">UKÁZKOVÝ PLÁN　 /　 '+e(current())+'　 ·　 '+(i/3+1)+' z '+Math.ceil(state.plan.length/3)+'</div><div class="row spread"><h2>'+planTitle()+'</h2><span class="word">remedy</span></div><div class="intro">Cvičte pomalu a volně dýchejte. Rozsah pohybu i počet opakování přizpůsobte tomu, co zvládnete.</div>'+blocks+'<div class="foot row spread"><div><b>Kdy cvičení přerušit</b>Pokud se potíže zhoršují nebo se objeví nová bolest, cvik přerušte.'+(hasBase?videoLink(catalog[0]):'')+'</div>'+(hasBase?'<img src="qr.svg" alt="NHS inform">':'')+'</div></div></div>';
  }
  return out;
}
function card(p,i){
  const x=find(p.id);
  return '<article class="row card"><span class="num">'+String(i+1).padStart(2,'0')+'</span><button type="button" class="thumb" data-act="detail:'+x.id+'" aria-label="Detail cviku '+e(x.name)+'">'+pose(x.id,1,true)+'</button><div class="grow"><h3>'+e(x.name)+'</h3><button class="dose" data-act="dose:'+i+'">'+e(p.dose)+icons.Pencil+'</button><div class="meta"><span>'+e(x.position)+'　·</span>'+button('detail:'+x.id,'Eye','Detail','plain')+'</div></div><div class="stack">'+button('up:'+i,'ChevronLeft','Posunout nahoru','icon',!i)+button('down:'+i,'ChevronRight','Posunout dolů','icon',i===state.plan.length-1)+'</div>'+button('remove:'+i,'Trash2','Odebrat cvik')+'</article>';
}
function heading(t,sub,buttons){
  return '<div class="row spread titlebar"><div><h1>'+t+'</h1><p class="sub">'+sub+'</p></div><div class="row">'+buttons+'</div></div>';
}
function editor(){
  const empty=!state.plan.length;
  return heading('Tvůrce plánu','',button('client','UserRound',current(),'')+button('mail','Mail','Připravit e-mail','primary',empty))+
    '<div class="grid"><section><div class="prompt"><b class="row">'+icons.Sparkles+'Co dnes klient potřebuje?</b><form class="row" id="query"><input required aria-label="Zadání plánu" maxlength="90" value="'+e(state.query)+'"><button class="primary">Sestavit '+icons.ArrowRight+'</button></form><div class="row wrap">'+button('preset:0','','Bedra','chip')+button('preset:1','','Jen vleže','chip')+button('preset:2','','Bez pomůcek','chip')+button('help','CircleHelp','Nápověda','icon')+'</div></div>'+
    '<div class="row spread section"><h2>Vybrané cviky　'+state.plan.length+'</h2><div class="row">'+(last?button('undo','RotateCcw','Zpět'):'')+button('choose','Plus','Přidat cvik','small')+'</div></div>'+
    (empty?'<div class="empty">Plán je zatím prázdný.</div>':state.plan.map(card).join(''))+
    '<div class="row footactions">'+button('save','Bookmark','Uložit plán','',empty)+button('print','Printer','Tisk / PDF','primary',empty)+'</div></section>'+
    '<section class="preview"><div class="row spread"><strong class="row">'+icons.FileText+'Náhled PDF</strong><div class="row">'+tag('A4')+button('zoom','Maximize2','Zvětšit náhled','icon',empty)+'</div></div>'+
    (empty?'<div class="empty">Náhled se zobrazí po přidání cviku.</div>':paper())+
    '<div class="row spread"><small class="row"><span class="colors"></span>Smaragd a grafit</small><a class="sub" href="vzor.pdf" download="Remedy_Bedra_Smaragd.pdf">Stáhnout původní vzor ↗</a></div></section></div>';
}
function catalogCard(x){
  const added=state.plan.some(p=>p.id===x.id);
  return '<article class="'+(listMode?'listrow':'panel')+'"><button class="thumb" data-act="detail:'+x.id+'" aria-label="Zobrazit '+e(x.name)+'">'+pose(x.id,1,true)+'</button><div class="grow"><div class="row wrap">'+tag(x.area)+'<small>'+e(x.position)+'</small></div><h3 style="margin-top:8px">'+e(x.name)+'</h3><small>'+e(x.dose)+'</small></div><div class="row spread '+(listMode?'':'tilefoot')+'">'+
    button('detail:'+x.id,'Eye','Detail','plain small')+(x.approved?button('add:'+x.id,added?'Check':'Plus',added?'V plánu':'Přidat','small',added):button('review:'+x.id,'Pencil','Koncept','small'))+'</div></article>';
}
function filterResults(){
  const items=library().filter(x=>normalize([x.name,x.area,x.position].join(' ')).includes(normalize(filter)));
  $('#results').innerHTML=items.map(catalogCard).join('')||'<p class="empty">Žádný odpovídající cvik.</p>';
}
function libraryScreen(){
  return heading('Knihovna cviků','Vlastní cviky přidáte odkazem a ručním popisem.',button('video','Plus','Přidat video','primary'))+
    '<div class="row spread"><div class="search row">'+icons.Search+'<input id="search" aria-label="Hledat cvik" placeholder="Název, oblast nebo poloha" value="'+e(filter)+'"></div><div class="row">'+button('tiles','LayoutGrid','Karty','icon '+(!listMode?'active':''))+button('list','List','Seznam','icon '+(listMode?'active':''))+'</div></div><div id="results" class="'+(listMode?'panel':'library')+'" style="margin-top:20px"></div><div class="row section">'+button('editor','ArrowRight','Zpět do plánu ('+state.plan.length+')','')+'</div>';
}
function clients(){
  return heading('Klienti','Pro zkoušení jsou k dispozici tři fiktivní profily.','')+'<section class="panel">'+people.map((p,i)=>'<div class="listrow">'+avatar(p)+'<div class="grow"><h3>'+p+'</h3><small>Uložené plány · '+state.saved.filter(s=>s.client===i).length+'</small></div>'+button('client:'+i,i===state.client?'Check':'ArrowRight',i===state.client?'V plánu':'Vybrat','small')+button('history:'+i,'Files','Historie','small')+'</div>').join('')+'</section>';
}
let selected=-1;
function saved(){
  return heading('Uložené plány','Lokální kopie v tomto prohlížeči.',button('new','Plus','Nový plán','primary'))+
    '<section class="panel"><div class="row wrap">'+['Všichni',...people].map((p,i)=>button('history:'+(i-1),'',p,'small '+(selected===i-1?'active':''))).join('')+'</div>'+
    (state.saved.map((s,i)=>selected!==-1&&s.client!==selected?'':'<div class="listrow">'+avatar(people[s.client])+'<div class="grow"><h3>'+e(s.title)+'</h3><small>'+e(people[s.client])+' · '+e(s.when)+' · Počet cviků '+s.plan.length+'</small></div>'+button('restore:'+i,'FolderOpen','Otevřít','small')+button('delete:'+i,'Trash2','Odstranit')+'</div>').join('')||'<div class="empty">Zatím tu není žádná uložená sestava.'+button('editor','PanelTop','Přejít do editoru','primary')+'</div>')+'</section>';
}
function render(){
  const i=tab();
  $('#side').innerHTML='<div class="row spread"><a class="logo" href="#plan" aria-label="Remedy">'+
    '<svg width="35" height="35" viewBox="0 0 40 36" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M4 29V17A13 13 0 0 1 17 4h9M13 30V18a5 5 0 0 1 5-5h14M22 22l11 9"/></svg><span>remedy</span></a>'+button('menu','X','Zavřít menu','icon mobile')+'</div><p class="eyebrow">Cvičební plány</p><nav>'+
    pages.map((p,n)=>'<a title="'+p+'" href="#'+hashes[n]+'" class="'+(n===i?'active':'')+'">'+icons[['PanelTop','LibraryBig','Users','Files'][n]]+'<span>'+p+'</span></a>').join('')+'</nav><div class="grow"></div><div class="notice"><strong>Ukázkový režim</strong>Používejte jen smyšlené údaje. Změny se ukládají do tohoto prohlížeče.</div>'+
    '<div class="profile">'+avatar('Trenér Remedy')+'<div><b>Trenér Remedy</b><br><small>Remedy</small></div>'+button('settings','Settings2','Nastavení')+'</div>';
  $('#main').innerHTML='<header class="row spread"><div class="row">'+button('menu','Menu','Menu','icon mobile')+'<span class="hide">Remedy</span><span class="hide">'+icons.ChevronRight+'</span><b>'+pages[i]+'</b></div><div class="row">'+tag('Demo')+button('settings','Settings2','Nastavení ukázky')+'</div></header>'+[editor,libraryScreen,clients,saved][i]();
  if(i===1){filterResults();$('#search').oninput=event=>{filter=event.target.value;filterResults()}}
  if(!i){
    $('#query input').oninput=event=>state.query=event.target.value;
    $('#query').onsubmit=event=>{event.preventDefault();generate($('#query input').value)};
  }
  $('#print').innerHTML=paper();
}
function generate(q){
  if(/^(bolest(i)? )?(zad|zada|krize)(,|$)/.test(normalize(q))){modal('Kterou oblast zad máte na mysli?', '<p>Upřesněte oblast v zadání. Pro bederní oblast napište „bolest beder“ a doplňte případná omezení.</p>'+button('close','','Upravit zadání','primary'));return;}
  const next=suggest(q,library());
  if(!next.length){
    modal('Plán zůstal beze změny','<p>Pro toto zadání nemám odpovídající schválené cviky nebo nerozumím omezení. Zkuste „bolest beder, jen vleže“ nebo vyberte cviky ručně.</p>'+button('choose','LibraryBig','Vybrat z knihovny','primary'));
    return;
  }
  state.query=q;change(next);toast('Sestava je připravená ke kontrole.');
}
function field(name,title,value='',max=40){
  return '<label>'+title+'<input required name="'+name+'" maxlength="'+max+'" value="'+e(value)+'" pattern=".*\\S.*"></label>';
}
function form(title,html,label,fn){
  modal(title,'<form id="form">'+html+'<p role="alert" id="err" style="color:#963e25"></p><button class="primary wide">'+label+'</button></form>');
  $('#form').onsubmit=event=>{
    event.preventDefault();
    const data=Object.fromEntries(new FormData(event.target));
    for(const k in data)data[k]=data[k].trim();
    if(Object.values(data).includes(''))return $('#err').textContent='Vyplňte prosím všechna pole.';
    const error=fn(data);
    if(error)$('#err').textContent=error;
    else{dialog.close();persist();render()}
  };
}
function video(id){
  const x=find(id)||{};
  form('Karta videa','<p class="sub">Odkaz se ověří podle formátu. Popis i dávku doplňte po zhlédnutí videa.</p>'+
    field('url','Odkaz na YouTube včetně případného času',x.url,420)+
    field('name','Název cviku',x.name,34)+
    '<div class="row"><div class="grow">'+field('area','Oblast',x.area||'Bedra',20)+'</div><label class="grow">Poloha<select name="position">'+['Vleže','Na všech čtyřech','Ve stoje','Vsedě'].map(v=>'<option '+(x.position===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div>'+
    field('dose','Dávka',x.dose,27)+'<label>Provedení a časté chyby<textarea name="note" required maxlength="170">'+e(x.note||'')+'</textarea></label><label class="row"><input type="checkbox" name="unassisted" '+(x.unassisted?'checked':'')+'>Bez pomůcek</label><label class="row"><input type="checkbox" name="approved">Video i pokyny jsem ověřil pro použití v ukázce</label>',
    'Uložit do knihovny',data=>{
      const url=youtube(data.url);
      if(!url)return 'Zadejte platný odkaz YouTube začínající https://.';
      if(state.extra.some(o=>o.url===url&&o.id!==id))return 'Toto video se stejným časem už v knihovně je.';
      const entry={...data,url,approved:!!data.approved,unassisted:!!data.unassisted,id:id??library().length,note:data.note.replace(/\s+/g,' ')};
      if(x.id!==undefined)state.extra[id-3]=entry;else state.extra.push(entry);
      filter='';toast(entry.approved?'Cvik je připravený.':'Uloženo jako koncept.');
    });
}
function printPlan(){
  dialog.close();
  if(!state.plan.length)return;
  const pages=Array.from(document.querySelectorAll('main .page'));
  if(pages.some(p=>p.querySelector('.exercise:last-of-type').getBoundingClientRect().bottom>p.querySelector('.foot').getBoundingClientRect().top)){
    return toast('Text přesahuje stránku. Zkraťte prosím dávku nebo popis.');
  }
  window.print();
}
function detail(id){
  const x=find(id);
  modal(x.name,'<div style="margin-top:12px" class="row">'+tag(x.area)+tag(x.position)+'</div>'+
    (id<3?pictures(x):'')+'<p>'+e(x.note)+'</p><p><strong>Výchozí dávka</strong>　'+e(x.dose)+'</p><p>'+videoLink(x)+'</p>'+
    (!x.approved?button('review:'+id,'Pencil','Upravit a zkontrolovat','primary'):state.plan.some(p=>p.id===id)?button('editor','Check','V aktuálním plánu',''):button('add:'+id,'Plus','Přidat do plánu','primary')),680);
}
function mail(){
  modal('Připravit e-mail','<p class="sub">Ukázkový příjemce · '+e(current())+'</p><label>Předmět<input id="subject" value="Domácí cvičení z Remedy"></label><label>Text zprávy<textarea id="message" style="height:178px">Dobrý den,\n\nv příloze posílám cviky, které jsme spolu prošli. U každého najdete postup i dávkování. Pokud si u některého pohybu nebudete jistí, ozvěte se mi.\n\nKuba z Remedy</textarea></label><p class="sub">Přes Tisk / PDF uložte aktuální plán a přiložte ho ručně v poštovní aplikaci. Ukázka nic neodesílá.</p><div class="row wrap">'+button('print','Printer','Tisk / PDF','')+button('copy','Copy','Kopírovat','')+button('mailto','Mail','Otevřít poštu','primary')+'</div>');
}
async function handle(action){
  const [cmd,arg]=action.split(':'),id=arg===undefined?undefined:Number(arg);
  const p=state.plan;
  switch(cmd){
    case 'menu': $('#side').classList.toggle('open');break;
    case 'close':dialog.close();break;
    case 'editor':go(0);break;
    case 'choose':go(1);break;
    case 'tiles':case 'list':listMode=cmd==='list';render();break;
    case 'detail':detail(id);break;
    case 'video':case 'review':video(id);break;
    case 'add':{
      const x=find(id);
      if(!x.approved||p.some(o=>o.id===id))break;
      dialog.close();change([...p,{id,dose:x.dose}]);toast('Přidáno do plánu.');break;
    }
    case 'remove':change(p.filter((_,i)=>i!==id));break;
    case 'undo':if(last){state.plan=last;last=null;persist();render()}break;
    case 'up':case 'down':change(reorder(p,id,id+(cmd==='up'?-1:1)));break;
    case 'dose':
      form('Upravit dávku',field('dose',e(find(p[id].id).name),p[id].dose,27)+'<small>Změna platí jen pro tento plán.</small>','Uložit dávku',data=>{
        last=p;state.plan=p.map((item,i)=>i===id?{...item,dose:data.dose}:item);
      });break;
    case 'preset':generate(['Bolest beder','Bedra, jen vleže','Bedra, bez pomůcek'][id]);break;
    case 'help':modal('Jak sestavit plán','<p>Zadejte oblast, případně přidejte omezení za čárku. Například „bedra, jen vleže, bez pomůcek“. Další oblasti přibudou s vašimi schválenými kartami.</p><p>Výběr používá pravidla a pořadí knihovny. Vhodnost cviků pro klienta vždy posuďte sami.</p>');break;
    case 'client':
      if(id===undefined)modal('Vybrat klienta','<p class="sub">Změní se jméno u aktuální sestavy. Používáme jen fiktivní profily.</p>'+people.map((p,i)=>'<div class="listrow">'+avatar(p)+'<b class="grow">'+p+'</b>'+button('client:'+i,'Check','Vybrat','small')+'</div>').join(''));
      else{state.client=id;persist();go(0)}
      break;
    case 'save':
      form('Uložit kopii plánu',field('name','Název sestavy',planTitle(),48)+'<small>'+e(current())+' · Uložení pouze v tomto prohlížeči</small>','Uložit plán',data=>{
        state.saved.unshift({title:data.name,when:new Date().toLocaleDateString('cs-CZ'),client:state.client,query:state.query,plan:structuredClone(p)});
        toast('Plán najdete v uložených plánech.');
      });break;
    case 'history':selected=id;go(3);break;
    case 'restore':{
      const s=state.saved[id];state.client=s.client;state.query=s.query;state.plan=structuredClone(s.plan);last=null;persist();go(0);break;
    }
    case 'delete':modal('Odstranit uloženou kopii?','<p>'+e(state.saved[id].title)+'</p>'+button('confirm:'+id,'Trash2','Odstranit kopii','primary'));break;
    case 'confirm':state.saved.splice(id,1);dialog.close();persist();render();break;
    case 'new':last=p;state.plan=[];state.query='';persist();go(0);break;
    case 'mail':mail();break;
    case 'copy':{
      const area=$('#message');area.select();
      try{await navigator.clipboard.writeText(area.value);dialog.querySelector('[data-act=copy]').textContent='Zkopírováno'}
      catch{dialog.querySelector('[data-act=copy]').textContent='Použijte Ctrl/Cmd+C'}
      break;
    }
    case 'mailto':location.href='mailto:?subject='+encodeURIComponent($('#subject').value)+'&body='+encodeURIComponent($('#message').value);break;
    case 'print':printPlan();break;
    case 'zoom':modal('Náhled před tiskem',paper()+button('print','Printer','Tisk / PDF','primary wide'),795);break;
    case 'settings':
      modal('Nastavení ukázky','<p class="row"><span class="colors"></span><b>Smaragd a grafit</b></p><p>Top a logo #116248 · Legíny #30383A</p><p>'+(persistent?'Data jsou v tomto prohlížeči.':'Úložiště není dostupné.')+' Nepoužívejte osobní údaje. Obnovení smaže jen místní změny v této ukázce.</p>'+button('reset','RotateCcw','Obnovit ukázku',''));break;
    case 'reset':modal('Smazat všechny místní úpravy?','<p>Přidané cviky a uložené kopie z tohoto prohlížeče zmizí.</p>'+button('resetAll','RotateCcw','Smazat úpravy a obnovit','primary'));break;
    case 'resetAll':state=initial();last=null;selected=-1;persist();go(0);break;
  }
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-act]');
  if(button)handle(button.dataset.act);
  if(event.target.closest('nav a,.logo')){$('#side').classList.remove('open');selected=-1}
  if(!event.target.closest('aside,[data-act=menu]'))$('#side').classList.remove('open');
});
render();
