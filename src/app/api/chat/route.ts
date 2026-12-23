import { reception, unavailable, usableReply } from "@/lib/ai/reception";
import { NextResponse } from "next/server";
import { converse } from "@/lib/ai/conversation";
import { availability } from "@/lib/ai/availability";

export type ChatRequest = {
  aiConsent?: boolean;
  aiHistory?: {role:"assistant"|"user"; text:string}[];
  message: string;
  history?: { role: "assistant" | "user"; text: string }[];
  sessionId: string;
  page?: string;
  locale?: "cs" | "en";
  context?: {
    source?: string;
    serviceHint?: string;
  };
};

export type ChatResponse = {
  generated?: boolean;
  reply: string;
  actions?: string[];
  intent?:
    | "general"
    | "availability"
    | "service-selection"
    | "contact"
    | "reservation";
  needsHuman?: boolean;
};

export async function POST(req: Request) {
  try {
    const bodyText = await req.text();
    if (!bodyText) {
      return NextResponse.json({ error: "Tělo požadavku nesmí být prázdné." }, { status: 400 });
    }

    const body = JSON.parse(bodyText) as Partial<ChatRequest>;

    if (!body.message || typeof body.message !== "string" || !body.message.trim()) {
      return NextResponse.json({ error: "Pole 'message' je povinné a textové." }, { status: 400 });
    }
    
    const history = Array.isArray(body.history) ? body.history.slice(-8)
      .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
      .map(m => ({role: m.role, text: m.text.slice(0, 1200)})) : [];
    const last = history.at(-1);
    const live = await availability(body.message, last?.role === "assistant" ? last.text : "", history.at(-2)?.text ?? "");
    if (live) return NextResponse.json(live);
    const local = reception(body.message, last?.role === "assistant" ? last.text : "");
    const light = local?.actions.includes("Ještě jeden") ||
      /^(Jsem Vavřinec|Vavřinec, mezi|Výborně,|Při přijímacím|Dobrý den! Tady)/.test(local?.reply ?? "");
    if (local && !light) return NextResponse.json(local);
    const previous = Array.isArray(body.aiHistory) ? body.aiHistory.slice(-4).filter(m => m && typeof m.text === "string") : [];
    const reply = await converse(body.message, previous, body.aiConsent, req.headers.get("x-vercel-forwarded-for") ?? "shared");
    if (reply && usableReply(reply)) return NextResponse.json({reply, generated:true, actions:["Volný termín","Ceník","Kontakt"]});
    return NextResponse.json(local ?? unavailable);
  } catch (error) {
    console.warn("[Remedy chat] fallback", error instanceof Error ? error.name : "unavailable");
    return NextResponse.json(unavailable);
  }
}
