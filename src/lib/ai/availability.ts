import { callClubspireApi } from "@/actions/clubspire";

const calendar = "[Otevřít kalendář Remedy](https://rezervace.remedy.cz/)";
const choose = ["Ke Kubovi", "K Radimovi", "Oba"];
const clean = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const zone = "Europe/Prague";
const dayKey = new Intl.DateTimeFormat("sv-SE", {timeZone: zone});
const label = new Intl.DateTimeFormat("cs-CZ", {timeZone: zone, weekday:"long", day:"numeric", month:"numeric", year:"numeric"});
const clock = new Intl.DateTimeFormat("cs-CZ", {timeZone: zone, hour:"2-digit", minute:"2-digit"});
type Person = "Kuba" | "Radim";
type Detail = {states?: string[]; reservationEnabled?: boolean; reservationStartTime?: string; startTime?: string; endTime?: string};
type Resource = {name?: string; hours?: {hourDetails?: Detail[]}[]};
type Timeline = {tabs?: {objects?: Resource[]}[]}[];
type Slot = {who: Person; from: number; to: number; starts?: number[]};

function readDay(data: Timeline, date: string): Slot[] {
  const slots: Slot[] = [];
  for (const block of data) for (const tab of block.tabs ?? []) for (const obj of tab.objects ?? []) {
    const name = clean(obj.name ?? "");
    const kuba = /\b(jakub|kuba)\b/.test(name);
    const radim = /\bradim\b/.test(name);
    if (kuba === radim) continue;
    const who = kuba ? "Kuba" : "Radim";
    // Join adjacent fragments only inside the same resource and tab.
    const fragments: Slot[] = [];
    for (const hour of obj.hours ?? []) for (const d of hour.hourDetails ?? []) {
      if (!d.reservationEnabled || !d.states?.includes("FREE") ||
          d.states.some(s => /^(FULL|BLOCKED|DISABLED|SEMI_FULL|MIXED|RESERVED|BUSY)$/i.test(s))) continue;
      const from = Date.parse(d.reservationStartTime || d.startTime || "");
      const to = Date.parse(d.endTime || "");
      if (from > Date.now() && to > from && dayKey.format(from) === date && dayKey.format(to) === date)
        fragments.push({who,from,to});
    }
    const joined: Slot[] = [];
    for (const part of fragments.sort((a,b)=>a.from-b.from)) {
      const prev = joined.at(-1);
      if (prev && prev.to >= part.from) { prev.to = Math.max(prev.to, part.to); (prev.starts ??= [prev.from]).push(part.from); }
      else joined.push(part);
    }
    slots.push(...joined);
  }
  return slots.sort((a,b)=>a.from-b.from);
}

// Share in-flight reads. Keep only public time windows for at most 15 seconds.
const days = new Map<string,{until:number; result:Promise<Slot[]>}>();
function loadDay(date: string) {
  const now = Date.now();
  for (const [k,v] of days) if (v.until <= now) days.delete(k);
  const old = days.get(date);
  if (old) return old.result;
  const result = callClubspireApi("/api/1.0/timeline/day?date=" + date).then(r => {
    if (r?.exception) throw Error(String(r.exception).includes("Auth failed") ? "auth" : "network");
    if (r?.error) throw Error([401,403].includes(r.error) ? "access" : r.error === 429 ? "busy" : "date");
    const status = Number(r?.message?.httpStatus ?? 200);
    if (status === 401 || status === 403) throw Error("access");
    if (status >= 400) throw Error("date");
    if (r?.data === null) return [];
    // Some releases wrap days in an object. Accept only named timetable resources.
    const resources: Resource[] = [];
    function collect(node: unknown, depth: number) {
      if (!node || typeof node !== "object" || depth > 10) return;
      if (Array.isArray(node)) {
        for (const child of node) collect(child,depth+1);
        return;
      }
      const record = node as Record<string,unknown>;
      if (typeof record.name === "string" && Array.isArray(record.hours)) {
        resources.push(record as Resource);
        return;
      }
      for (const child of Object.values(record)) collect(child,depth+1);
    }
    const root = r?.data ?? r;
    collect(root,0);
    if (!resources.length && !Array.isArray(root)) throw Error("format");
    return readDay([{tabs:[{objects:resources}]}],date);
  });
  days.set(date,{until:now+15000,result});
  return result;
}

function timeRange(q:string,prev:string) {
  const match=q.match(/\b(po|od|pred|do)\s*([01]?\d|2[0-3])(?::([0-5]\d))?(?![\d:]|\s*min|\.\s*\d)/);
  if(match) {
    const n=Number(match[2])*60+Number(match[3]??0);
    return /po|od/.test(match[1])?[n,1440]:[0,n];
  }
  if(/bez omezeni|kdykoli|cely den/.test(q)) return [0,1440];
  if(/dopoled|rano|ranni/.test(q)) return [0,720];
  if(/odpoled/.test(q)) return [720,1080];
  if(/vecer/.test(q)) return [1080,1440];
  const old=prev.match(/^hledam: [^\n]*?(\d\d):(\d\d)–(\d\d):(\d\d)/);
  return old ? [+old[1]*60 + +old[2],+old[3]*60 + +old[4]]:[0,1440];
}
function hm(n:number) {
  return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
}
function localMinute(n:number) {
  const [h,m]=clock.format(n).split(":").map(Number);
  return h*60+m;
}
async function scan(people: Person[], minutes: number, signal: AbortSignal, range:number[]) {
  const cursor = new Date(dayKey.format(Date.now())+"T12:00:00Z");
  const found = new Map<string,Slot>();
  let bad = 0;
  for (let n=0; n<84 && !signal.aborted;) {
    const dates: string[] = [];
    const size = n === 0 ? 1 : Math.min(7,84-n);
    while (dates.length < size) {
      if (cursor.getUTCDay()%6 !== 0) dates.push(dayKey.format(cursor));
      cursor.setUTCDate(cursor.getUTCDate()+1);
    }
    n += size;
    const batch = await Promise.all(dates.map(async date=>{
      try { return await loadDay(date); }
      catch (e) {
        if (!(e instanceof Error) || !["date","format"].includes(e.message) || ++bad >= 22) throw e;
        return [];
      }
    }));
    for (const slots of batch) for (const slot of slots) {
      if (!people.includes(slot.who)) continue;
      const from=(slot.starts ?? [slot.from]).find(n=>localMinute(n)>=range[0] && n>Date.now());
      if (!from) continue;
      const to=slot.to-Math.max(0,localMinute(slot.to)-range[1])*60000;
      if (from>Date.now() && to-from>=minutes*60000)
        found.set(slot.who+from,{who:slot.who,from,to});
    }
    if (found.size >= 3 || (found.size && n>=8)) break;
  }
  if (!found.size && bad) throw Error("date");
  return [...found.values()].slice(0,4);
}

export async function availability(message:string, previous:string, priorUser:string) {
  const q = clean(message);
  const prev = clean(previous);
  const pending = prev.includes("komu mam nahlednout");
  const follow = prev.startsWith("hledam:") || pending || prev.includes("podle kalendare") || prev.includes("overit volno");
  const selection = /^(a |tak |prosim )?(ke? |u )?(jakub\w*|kub\w*|radim\w*|oba|oboje|kohokoliv|je mi to jedno|kdokoliv|fyzio\w*|manualni terapi\w*)( prosim)?[.!? ]*$/.test(q);
  if (/zrus|presun|preobjed|storno|zmenit|moje rezervace|muj termin|potvrdit/.test(q))
    return /termin|rezerv|objedn|storno/.test(q) ? {reply:"S úpravou objednávky vám pomůže přímo tým Remedy. Tady v chatu se nic nezměnilo.\n"+calendar,actions:["Kontakt"]} : null;
  const refine = /dopoled|odpoled|rano|ranni|vecer|bez omezeni|kdykoli|cely den|\b(po|od|do|pred)\s*\d|\d+\s*min|^(a )?(co )?(u |ke? )?(kub[aoeuy]|radim)/.test(q);
  if (!(follow && (selection || refine)) && !/termin|objedna|rezerv|volno|voln[yáaeou]+ (cas|misto|okno)|kdy (ma(te)? (cas|vol)|muzu prijit)|nejblizsi vol|dostupnost|kdy se (mu|da)|kdy by (to |mel)|kdy (kuba|radim)|voln\w* (u |ke? )?(kub|radim)|voln\w*$/.test(q)) return null;
  if (/otevir|otvir|otevreno|cenik|cena|kolik stoji|stoji|dobry vecer|hezky vecer|kdy mate zavreno|oteviraci|zavirate|telefon|kontakt|adresa|kde vas/.test(q)) return null;
  const context = pending && selection ? clean(priorUser)+" "+q : q;
  if (/martin|ondr|kranio|masaz(?!erna)|inbody/.test(context))
    return {reply:"U této služby je nejjistější vybrat si čas přímo v kalendáři. Tady umím vyhledat volno u Kuby a Radima.\n"+calendar,actions:["Kontakt"]};
  const both = /\b(oba|oboje|jedno|kdokoliv|kohokoliv|kdo (ma|bude))\b/.test(q);
  let k = /\b(jakub|kub[aoeuy]|manualni|maserna)/.test(q);
  let r = /\b(radim|fyzio)/.test(q);
  if(!k && !r && !both && follow) {
    k=/^hledam: (kuba|oba)/.test(prev);
    r=/^hledam: (radim|oba)/.test(prev);
  }
  const people:Person[] = both || (k&&r) ? ["Kuba","Radim"] : k ? ["Kuba"] : r ? ["Radim"] : [];
  if (!people.length && /nejdriv|nejrychlej/.test(q)) people.push("Kuba","Radim");

  const minutes = Number(q.match(/\b(30|50|55|80|110|150)\s*min/)?.[1] ?? (/trenink|cvicen/.test(context)?55:prev.match(/^hledam: [^\n]*?\b(30|50|55|80|110|150) min\b/)?.[1]??50));
  const range=timeRange(q,follow?prev:"");
  const limited=range[0]!==0 || range[1]!==1440;
  const summary="Hledám: "+[people.length===2?"oba":people[0],minutes+" min",limited?hm(range[0])+"–"+hm(range[1]):""].filter(Boolean).join(", ")+"\n";
  if (!people.length) return {reply:summary+"Komu mám nahlédnout do diáře? Kubovi, Radimovi, nebo oběma? 🦥",actions:choose};
  const specific = /dnes|zitra|tyden|vikend|pondel|utery|stredu|streda|ctvrtek|patek|\d[./]|\bv \d/.test(context);
  const other = [...(people.length===2 ? [] : [k ? "K Radimovi" : "Ke Kubovi"]),...(limited?["Bez omezení"]:["Dopoledne","Odpoledne"]),"Kontakt"];
  const stop = new AbortController();
  const timer = setTimeout(()=>stop.abort(),8500);
  try {
    const slots = await Promise.race([scan(people,minutes,stop.signal,range),
      new Promise<never>((_,reject)=>stop.signal.addEventListener("abort",()=>reject(Error("Timeout")),{once:true}))]);
    if (!slots.length) return {reply:summary+"Nepodařilo se mi ověřit volno na "+minutes+" minut u "+(people.length===2?"Kuby ani Radima":k?"Kuby":"Radima")+". Zkuste prosím kalendář nebo nám zavolejte.\n"+calendar,actions:other};
    const rows = slots.map(s=>s.who+" · "+label.format(s.from)+" · "+clock.format(s.from)+"–"+clock.format(s.to));
    return {reply:summary+(specific ? "Pro konkrétní datum nebo přesný začátek prosím použijte kalendář. Hledám napříč pracovními dny.\n" : "")+"Podle kalendáře jsou volná tato časová okna od dneška (alespoň "+minutes+" min):\n\n"+rows.join("\n")+"\n\nČas vám zatím nedržím. Vybraný termín prosím potvrďte v kalendáři.\n"+calendar,actions:other};
  } catch (e) {
    const reasons:Record<string,string> = {
      auth:"Přihlášení ke kalendáři se mi teď nedaří.",
      access:"Kalendář mi teď nedovolil přečíst rozvrh.",
      network:"Spojení s rozvrhem se mi teď nepodařilo navázat.",
      busy:"Kalendář teď vyřizuje příliš mnoho dotazů.",
      date:"Rozvrh pro vybrané dny se mi nepodařilo načíst.",
      format:"Z údajů v rozvrhu teď nedokážu bezpečně vyčíst časy.",
      Timeout:"Kalendář je dnes pomalejší než já. A to už je výkon."
    };
    const reason = e instanceof Error ? reasons[e.message] : undefined;
    const direct = (i:number,name:string)=>"["+name+"](https://rezervace.remedy.cz/timeline/day?tabIdx="+i+"&criteriaTimestamp&resetFilter=true#timelineCalendar)";
    const links = [...(people.includes("Kuba") ? [direct(2,"Masérna"), direct(0,"Cvičebna 1 – Kuba")] : []),
      ...(people.includes("Radim") ? [direct(1,"Cvičebna 2 – Radim")] : [])];
    return {reply:summary+(reason ?? "Teď se mi nepodařilo ověřit volno.")+" Tady se můžete podívat přímo do diáře:\n"+links.join("\n"), actions:other};
  } finally { clearTimeout(timer); }
}
