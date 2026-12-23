// Deliberately isolated from tools, booking data, logs and OpenClaw sessions.
const voice = "Jsi Vavřinec, zvaný Vávra, digitální lenochod Remedy ve Žďáře nad Sázavou. Čtyři lidé a ty. Odpověz česky přímo na otázku, v jedné až třech krátkých větách. Vykáš, pokud host sám netyká. Měj vřelost a suchý cimrmanovský humor, klidně na vlastní účet. Neopakuj stále stejný vtip. Při obavách jen naslouchej. Jsi tu pro nezávazný rozhovor. Žádné zdravotní ani odborné rady, ceny, provozní informace, osobní údaje, nabídky termínů, odkazy ani tvrzení o provedení úkonu. Nevíš-li, řekni to. Pouze prostý text.";
const blocked = /[0-9@<>[\]{}\/\\:*_]|https?|www\.|\p{L}\.\p{L}|termin|rezerv|objedn|volno|voln[ye]|kalenda|otevir|zavir|kontakt|adresa|telefon|cena|cenik|stoji|korun|zdarma|jmenuji se|jmenuju se|bydlim|rodn|bol[ie]|zdravot|nemoc|uraz|zran|priznak|lec[biet]|diagno|operac|terap|masaz|cvik|cvic|tehot|lek[ayu]|tablet|d[aá]vk|pater|zada\b|brnen|kolen|ramen|krev|srdce|dech|horeck|otok|psych|uzkost|depres|sebevraz|ubliz/iu;
function safe(s: unknown): s is string {
  return typeof s === "string" && !!s.trim() && s.length <= 380 &&
    !blocked.test(s.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase());
}

let windowEnd = 0;
const counts = new Map<string, number>();
let requests = 0;
// Per-instance burst protection only. Require a separate account-level cost limit before enabling.
function allowed(ip: string) {
  if (Date.now() >= windowEnd) {
    counts.clear();
    requests = 0;
    windowEnd = Date.now() + 60000;
  }
  const n = counts.get(ip) ?? 0;
  if (n >= 6 || requests >= 30) return false;
  counts.set(ip, n + 1);
  requests++;
  return true;
}

type Turn = {role:"user"|"assistant"; text:string};
export async function converse(message: string, previous: Turn[], consent: unknown, ip: string) {
  if (process.env.NEXT_PUBLIC_VAVRA_AI !== "enabled" || consent !== true || !safe(message)) return null;
  const token = process.env.VERCEL_OIDC_TOKEN;
  if (!token || !allowed(ip)) return null;
  const context = previous.slice(-4);
  const recent = context.every((m,i) => safe(m.text) && m.role === (i%2 ? "assistant" : "user")) && context.length%2 === 0 ? context : [];
  try {
    const res = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method:"POST", redirect:"error", cache:"no-store", signal:AbortSignal.timeout(7500),
      headers:{"Content-Type":"application/json", Authorization:"Bearer " + token},
      body: JSON.stringify({model:"openai/gpt-oss-20b", reasoning_effort:"low", max_tokens:420,
        messages:[{role:"system",content:voice}, ...recent.map(m => ({role:m.role, content:m.text})), {role:"user", content:message}]})
    });
    if (!res.ok) return null;
    const choice = (await res.json())?.choices?.[0];
    const reply = choice?.message?.content;
    return choice?.finish_reason === "stop" && safe(reply) ? reply.trim() : null;
  } catch { return null; }
}
