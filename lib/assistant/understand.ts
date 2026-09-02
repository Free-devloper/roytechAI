import { NEED_OPTIONS, type NeedOption } from "./config";
import { completeJson } from "./openrouter";
import {
  aiFeatures,
  deliveryPaces,
  fullStackFeatures,
  type ProjectScope,
} from "./pricing";
import type { ChatTurn, Intent } from "./types";

export type TurnUnderstanding = {
  intent: Intent;
  leadName: string | null;
  leadEmail: string | null;
  navigateTo: string | null;
  need: NeedOption;
  scope: ProjectScope;
  paceKey: (typeof deliveryPaces)[number]["key"];
  aiFeatureIds: string[];
  fullStackFeatureIds: string[];
  wantsHandoff: boolean;
  assistantAskedForLeads: boolean;
  userProvidedLeadThisTurn: boolean;
  hangup: boolean;
  closeConfirm: boolean;
  closeDecline: boolean;
  handoffAlreadySent: boolean;
  isTourAdvance: boolean;
};

const INTENTS = new Set<Intent>(["quote", "navigate", "qa", "handoff", "tour"]);
const SCOPES = new Set<ProjectScope>([
  "AI Agentic System",
  "Full-Stack SaaS",
  "Enterprise Platform",
  "Mobile + Web App",
]);
const PACE_KEYS = new Set(deliveryPaces.map((pace) => pace.key));
const AI_IDS = new Set(aiFeatures.map((feature) => feature.id));
const FS_IDS = new Set(fullStackFeatures.map((feature) => feature.id));
const NAV_TARGETS = new Set([
  "/#top",
  "/#why",
  "/#services",
  "/#method",
  "/#estimator",
  "/#solutions",
  "/#contact",
  "/blog",
]);

function asString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function asBool(value: unknown) {
  return value === true;
}

function normalizeEmail(value: unknown) {
  const raw = asString(value).toLowerCase();
  if (!raw || !raw.includes("@") || !raw.includes(".")) return null;
  if (raw.includes(" ")) return null;
  return raw;
}

function normalizeName(value: unknown) {
  const raw = asString(value);
  if (raw.length < 2 || raw.length > 40) return null;
  if (raw.includes("@")) return null;
  const words = raw.split(/\s+/).filter(Boolean);
  if (words.length < 1 || words.length > 3) return null;
  if (!words.every((word) => /^[A-Za-z][A-Za-z'-]*$/.test(word))) return null;
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(" ");
}

function normalizeIntent(value: unknown): Intent {
  const raw = asString(value).toLowerCase() as Intent;
  return INTENTS.has(raw) ? raw : "qa";
}

function normalizeNeed(value: unknown): NeedOption {
  const raw = asString(value);
  const match = NEED_OPTIONS.find((item) => item.toLowerCase() === raw.toLowerCase());
  return match ?? "Add AI to a product";
}

function normalizeScope(value: unknown): ProjectScope {
  const raw = asString(value) as ProjectScope;
  return SCOPES.has(raw) ? raw : "AI Agentic System";
}

function normalizePaceKey(value: unknown): (typeof deliveryPaces)[number]["key"] {
  const raw = asString(value) as (typeof deliveryPaces)[number]["key"];
  return PACE_KEYS.has(raw) ? raw : "Standard";
}

function normalizeIdList(value: unknown, allowed: Set<string>) {
  if (!Array.isArray(value)) return [] as string[];
  return value.map((item) => asString(item)).filter((item) => allowed.has(item));
}

function normalizeNavigate(value: unknown) {
  const raw = asString(value);
  if (!raw) return null;
  if (raw.startsWith("#")) return `/${raw}`;
  if (NAV_TARGETS.has(raw)) return raw;
  const lowered = raw.toLowerCase();
  if (lowered.includes("blog")) return "/blog";
  if (lowered.includes("estimat") || lowered.includes("price") || lowered.includes("quote")) return "/#estimator";
  if (lowered.includes("contact")) return "/#contact";
  if (lowered.includes("method") || lowered.includes("deliver")) return "/#method";
  if (lowered.includes("service") || lowered.includes("capabilit")) return "/#services";
  if (lowered.includes("solution")) return "/#solutions";
  if (lowered.includes("why")) return "/#why";
  if (lowered.includes("home") || lowered === "top") return "/#top";
  return null;
}

function fallbackUnderstanding(input: {
  knownName?: string | null;
  knownEmail?: string | null;
}): TurnUnderstanding {
  return {
    intent: "qa",
    leadName: normalizeName(input.knownName),
    leadEmail: normalizeEmail(input.knownEmail),
    navigateTo: null,
    need: "Add AI to a product",
    scope: "AI Agentic System",
    paceKey: "Standard",
    aiFeatureIds: ["rag", "agents"],
    fullStackFeatureIds: [],
    wantsHandoff: false,
    assistantAskedForLeads: false,
    userProvidedLeadThisTurn: false,
    hangup: false,
    closeConfirm: false,
    closeDecline: false,
    handoffAlreadySent: false,
    isTourAdvance: false,
  };
}

export function cleanLeadName(value: string | null | undefined) {
  return normalizeName(value);
}

export function isValidLeadEmail(value: string | null | undefined) {
  return Boolean(normalizeEmail(value));
}

export async function understandTurn(input: {
  message: string;
  history: ChatTurn[];
  knownName?: string | null;
  knownEmail?: string | null;
}): Promise<TurnUnderstanding> {
  const fallback = fallbackUnderstanding(input);
  const recent = input.history.slice(-10);
  const transcript = recent
    .map((turn) => `${turn.role === "user" ? "Visitor" : "Assistant"}: ${turn.content}`)
    .join("\n");

  try {
    const parsed = (await completeJson([
      {
        role: "system",
        content: `You extract structured conversation state for RoytechAI Assistant.
Return ONLY valid JSON with these keys:
{
  "intent": "quote" | "navigate" | "qa" | "handoff" | "tour",
  "leadName": string | null,
  "leadEmail": string | null,
  "navigateTo": "/#services" | "/#method" | "/#estimator" | "/#solutions" | "/#contact" | "/#why" | "/#top" | "/blog" | null,
  "need": one of ${JSON.stringify(NEED_OPTIONS)},
  "scope": one of ${JSON.stringify([...SCOPES])},
  "paceKey": one of ${JSON.stringify([...PACE_KEYS])},
  "aiFeatureIds": array of ids from ${JSON.stringify([...AI_IDS])},
  "fullStackFeatureIds": array of ids from ${JSON.stringify([...FS_IDS])},
  "wantsHandoff": boolean,
  "assistantAskedForLeads": boolean,
  "userProvidedLeadThisTurn": boolean,
  "hangup": boolean,
  "closeConfirm": boolean,
  "closeDecline": boolean,
  "handoffAlreadySent": boolean,
  "isTourAdvance": boolean
}

Rules:
- Normalize spoken emails into standard emails (e.g. "john at the rate of gmail.com" -> "john@gmail.com", "john at gmail dot com" -> "john@gmail.com").
- leadName/leadEmail should include values from this turn and earlier turns if present. Prefer the newest valid values.
- Do not invent a name or email. If unsure, use null.
- intent=tour only for a full site walkthrough. intent=navigate for a single section jump.
- intent=quote for pricing/cost/estimate questions.
- intent=handoff when they want a human, proposal, brief sent, or are answering a lead ask.
- wantsHandoff true when they want human follow-up or are completing lead capture.
- assistantAskedForLeads true if the assistant already asked for name and/or email in recent history.
- userProvidedLeadThisTurn true only if THIS latest visitor message supplies a name and/or email.
- hangup true if they want to end the call/chat now.
- closeConfirm true if they affirm ending after the assistant offered to end.
- closeDecline true if they want to continue after an end offer.
- handoffAlreadySent true if the assistant already confirmed the brief was sent.
- isTourAdvance true for next/continue during an ongoing tour.
- For quotes, pick the closest scope/pace and relevant feature ids from the allowed lists. Prefer fewer features over inventing unrelated ones.
- Answer normal product/delivery questions as intent=qa even if leads were asked earlier.`,
      },
      {
        role: "user",
        content: `Known lead on file before this turn:
name=${input.knownName || "none"}
email=${input.knownEmail || "none"}

Recent transcript:
${transcript || "(empty)"}

Latest visitor message:
${input.message}`,
      },
    ])) as Record<string, unknown>;

    const leadName = normalizeName(parsed.leadName) || fallback.leadName;
    const leadEmail = normalizeEmail(parsed.leadEmail) || fallback.leadEmail;
    let intent = normalizeIntent(parsed.intent);
    const isTourAdvance = asBool(parsed.isTourAdvance);
    if (isTourAdvance && intent === "qa") intent = "tour";

    return {
      intent,
      leadName,
      leadEmail,
      navigateTo: intent === "navigate" || intent === "tour" ? normalizeNavigate(parsed.navigateTo) : normalizeNavigate(parsed.navigateTo),
      need: normalizeNeed(parsed.need),
      scope: normalizeScope(parsed.scope),
      paceKey: normalizePaceKey(parsed.paceKey),
      aiFeatureIds: normalizeIdList(parsed.aiFeatureIds, AI_IDS),
      fullStackFeatureIds: normalizeIdList(parsed.fullStackFeatureIds, FS_IDS),
      wantsHandoff: asBool(parsed.wantsHandoff) || intent === "handoff",
      assistantAskedForLeads: asBool(parsed.assistantAskedForLeads),
      userProvidedLeadThisTurn: asBool(parsed.userProvidedLeadThisTurn),
      hangup: asBool(parsed.hangup),
      closeConfirm: asBool(parsed.closeConfirm),
      closeDecline: asBool(parsed.closeDecline),
      handoffAlreadySent: asBool(parsed.handoffAlreadySent),
      isTourAdvance,
    };
  } catch (error) {
    console.error("understandTurn failed", error);
    return fallback;
  }
}
