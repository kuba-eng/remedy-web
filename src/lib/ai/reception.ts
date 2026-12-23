import { PRICING_DATA } from "@/data/pricing";
import { TEAM_DATA } from "@/data/team";

const contact = "[Kontakty Remedy](https://www.remedy.cz/#kontakt)";
const list = "[Celý ceník](https://www.remedy.cz/cenik)";
const booking = "[Ověřit volné termíny](https://rezervace.remedy.cz/)";
const team = TEAM_DATA.map(m => m.name + " – " + m.role).join("\n");
const preparation = "Vezměte si pohodlné oblečení, ve kterém se můžete volně hýbat. Pokud máte k potížím lékařskou zprávu, můžete ji přinést s sebou. Do chatu ji prosím neposílejte.";
const phone = "+420 777 868 636";
const options = ["Volný termín", "Ceník", "Kontakt", "Vybrat terapeuta"];

export const unavailable = {
  reply: "Tady si nejsem jistý a nerad bych vás poslal špatným směrem. Napište nám na info@remedy.cz nebo zavolejte na " + phone + ".\n" + contact,
  actions: options, needsHuman: true
};

export function usableReply(s: unknown): s is string {
  return typeof s === "string" && !!s.trim() &&
    !/not supported when using|codex-mini|chatgpt account|openclaw|model.{0,80}(unsupported|not supported|not found)|rate limit|quota exceeded|unauthorized|authentication failed|^error[: ]|odpověď vygenerována bez obsahu|⚠️.*agent failed/i.test(s);
}

const normalize = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, " ").trim();

function service(q: string) {
  if (/kranio|ondr/.test(q)) return "kranio";
  if (/inbody|in body/.test(q)) return "diagnostika";
  if (/tejp|taping/.test(q)) return "taping";
  if (/trenink|cvicen/.test(q)) return /pro dva|dvojic/.test(q) ? "trening-pair" : "trening-indiv";
  if (/masaz|martin/.test(q)) return "masaz";
  if (/fyzio|radim/.test(q)) return "fyzio";
  if (/manualni|kub[aoeuy]|jakub/.test(q)) return "manualni-terapie";
}

export function reception(message: string, previous = "") {
  const q = normalize(message);
  const answer = (reply: string, actions = options) => ({reply, actions});
  const social = q.replace(/^(ahoj|zdravim|dobry den|cau|dobry vecer)\b */, "").replace(/^vav(rinci|ro|rinecku)\b */, "");
  if (/bojim|mam strach|nervoz|obav[ayu]|mam tremu|stydim/.test(q) &&
      /poprve|prvni|navstev|prijit|jit k vam|ceka|tremu/.test(q) && !/bolest|boli|uraz|operac|lek[yu]|cena|kolik/.test(q))
    return answer("To je pochopitelné. Klidně hned na začátku řekněte, z čeho máte obavy. Můžete se kdykoli zeptat, co bude následovat, nebo si říct o pauzu. Pomohlo by vědět, co si vzít s sebou?", ["Co si vzít s sebou?", "Kontakt"]);
  if (/^(ano|jo|prosim|ano prosim|to by pomohlo|urcite)$/.test(q)) {
    if (previous.endsWith("co si vzít s sebou?")) return answer(preparation, ["Kde vás najdu?", "Ceník", "Kontakt"]);
    if (previous.endsWith("volné termíny?"))
      return answer("Komu mám nahlédnout do diáře?", ["Ke Kubovi", "K Radimovi", "Oba"]);
  }
  if (/^(kdo jsi|co umis|co umite|kdo jste|jak se jmenujes|jsi (clovek|robot|ai)|kdo je vavrinec)$/.test(social) || /^(vavrinci|vavro)$/.test(q))
    return answer("Vavřinec, mezi kolegy Vávra. V Remedy je nás pět. Čtyři mají šikovné ruce, já jako digitální lenochod obstarávám diář a ceník. Mám se podívat na volné termíny?");
  if (/^(jak se (mas|mate|vede|ti vede)|jak je|jak se dnes mas|jak se mas dnes|co delas)( vavrinci)?$/.test(social))
    return answer("Výborně, děkuju. Dnes jsem si zapsal do diáře chvilku volna a teď mám plné ruce práce s jejím dodržováním. Co by se hodilo vám?");
  if (/^(a )?proc (jsi |zrovna |prave )*(lenochod|tak pomaly)|^nejsi (moc )?pomaly/.test(social))
    return answer("Při přijímacím pohovoru chtěli někoho, kdo se klientům bude věnovat bez spěchu. V té disciplíně jsem neměl konkurenci.");
  const jokes = [
    "V Remedy mi doporučili pravidelný pohyb. Začal jsem ručičkami hodin. Ty už chodí, já se přidám v pondělí.",
    "Založil jsem v Remedy oddíl pomalého běhu. Na ustavující schůzi jsme zatím všichni na cestě.",
    "Kuba mě požádal, abych přišel s předstihem. Vyrazil jsem tedy včera. Dnes jsme se minuli už jen o pár minut.",
    "Vynalezl jsem cvik na trpělivost. Výchozí poloha je vsedě. O dalším postupu vás budu včas informovat."
  ];
  const lastJoke = jokes.indexOf(previous);
  if ((/vtip|rozesmej|pobav me|cimrman|rekni neco veseleho/.test(social) &&
      !/boli|bolest|strach|nechci|bez vtip|cen[ay]|kolik|kontakt|poukaz|nevtip|neni vtip|nebylo vtip/.test(q)) ||
      (lastJoke >= 0 && /^(a )?(jeste |dej |zkus )*(jeden|dalsi|jiny|lepsi|jeste)( prosim)?$/.test(social)))
    return answer(jokes[(lastJoke + 1) % jokes.length], ["Ještě jeden", "Volný termín", "Ceník"]);
  if (lastJoke >= 0 && /nic moc|slab[ey]|nepoved|neni vtip|nebylo vtip/.test(q))
    return answer("Beru. Tenhle si škrtnu. S čím vám můžu pomoct?");
  if ((!social && q) || q === 'hello')
    return answer("Dobrý den! Tady Vavřinec. Diář mám otevřený, kávu taky. Co pro vás můžu udělat? 🦥");
  if (/^(dekuji|dekuju|diky|moc diky|dik|diky moc|moc dekuju|moc dekuji)( vavrinci| vavro)?$/.test(social))
    return answer("Rádo se stalo. Ať se vám dobře hýbe! 🦥");
  if (/\b(adres\w*|kde (vas |se |presne )*(najd\w*|sidli\w*|jste|nachazite)|jak se k vam dostanu|poloha|lokace)\b/.test(q))
    return answer("Najdete nás na adrese Doležalovo náměstí 73/2, 591 01 Žďár nad Sázavou.\n[Mapa a kontakty](https://www.remedy.cz/#kontakt)");
  if (/oteviraci|otviraci|otevreno|otevirate|ordinacni|zavirate|provozni doba/.test(q))
    return answer("Máme otevřeno od pondělí do pátku podle objednání. Přesný čas si prosím domluvte předem.\n" + booking);
  if (/\b(kontakt\w*|telefo\w*|zavolat|cislo|e ?mail\w*|mail|spojit)\b/.test(q))
    return answer("E-mail: info@remedy.cz\nKuba: " + phone + "\nRadim: +420 776 274 111\nMartina: +420 608 314 451\nOndra: +420 731 312 777\n" + contact);
  const id = service(q) ?? (/^a (kolik|cena)/.test(q) ? service(normalize(previous.split("\n")[0])) : undefined);
  const price = /\b(cen[aiuyok]\w*|kolik (to |u vas )?(stoji|zaplatim|vyjde)|stoji|ceny|cen)\b/.test(q);
  const simple = /^(masaz[e]?|fyzio(terapie)?|manualni terapie|kraniosakralni terapie|inbody|kuba|radim|martina|ondra|trenink|kinesiotaping|tejpovani)$/.test(q);
  if (!price && /co (si |mam |si mam )?(vzit (s sebou|na sebe|na masaz|na terapii)|prinest|s sebou|na sebe)|s sebou|jak se .*priprav.*(navstev|terapi|masaz|cvicen|trenink|fyzio)|jak se oble|co me ceka|prvn[iy] (navstev|terapi|konzultac)/.test(q)
      && !/termin|rezerv|objedna|volno|poukaz|zrus|storno|lek(y|u|em)?\b|tablet|bolest|operac/.test(q)) {
    const note = id === "manualni-terapie" ? PRICING_DATA.find(p => p.id === id)?.note : "";
    return answer((note ? note + "\n" : "") +
      preparation,
      ["Kde vás najdu?", "Ceník", "Kontakt"]);
  }
  if (/poukaz|voucher|darkovy certifikat/.test(q) && !price)
    return answer("S nákupem nebo platností poukazu vám poradí tým Remedy. Pokud už poukaz máte, obraťte se přímo na toho, kdo ho vystavil.\n" + contact, ["Kontakt", "Ceník"]);
  if (price || (id && simple) || (id && /jak dlouho|kolik minut|delka|kdo dela|kdo provadi/.test(q))) {
    const item = PRICING_DATA.find(p => p.id === id);
    if (!item) return answer("Ceny podle služby a délky najdete v ceníku. Která služba vás zajímá?\n" + list, ["Masáž", "Fyzioterapie", "Manuální terapie"]);
    const rows = item.prices.map(p => p.label + " – " + p.price);
    if (item.id === "taping") rows.push("K ceně za čas připočítejte materiál: " + item.timeRange + ".");
    if (item.id === "manualni-terapie" && item.note) rows.push(item.note);
    return answer([item.title + " · " + item.subtitle, ...rows, list].join("\n"), [...(item.id === "manualni-terapie" ? ["Volno u Kuby"] : item.id === "fyzio" ? ["Volno u Radima"] : ["Volný termín"]), "Kontakt"]);
  }
  if (/termin|objedna|rezerv|volno|volny cas|kdy mate cas/.test(q))
    return answer("Aktuální dostupnost najdete přímo v kalendáři Remedy. Vyberte službu a terapeuta. Zprávou v chatu termín nevzniká.\n" + booking, ["Vybrat terapeuta", "Kontakt"]);
  if (/vybrat terapeut|kdo u vas|vas tym|kdo pracuje|ke komu|koho vybrat|jake sluzby|co nabizite|^terapeut|^sluzby/.test(q))
    return answer(team + "\n[Náš tým](https://www.remedy.cz/#tym)", ["Volný termín", "Ceník", "Kontakt"]);
  return null;
}
