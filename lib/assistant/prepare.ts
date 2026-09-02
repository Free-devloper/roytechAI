import { cosine, loadChunks, loadHistory, loadVisitor } from "./db";
import { embedQuery } from "./openrouter";
import { buildQuote } from "./pricing";
import { cleanLeadName, understandTurn } from "./understand";
import type { AssistantState, ChatTurn, RetrievedChunk } from "./types";

export { cleanLeadName } from "./understand";

export function compileBrief(state: Pick<AssistantState, "messages" | "quote" | "lastUserMessage">) {
  const userNotes = state.messages
    .filter((turn) => turn.role === "user")
    .map((turn) => turn.content)
    .join("\n- ");
  const quoteLine = state.quote
    ? `\nIndicative quote: ${state.quote.summary}\nScope: ${state.quote.scope}\nAI: ${state.quote.aiFeatures.join(", ") || "n/a"}\nFull-stack: ${state.quote.fullStackFeatures.join(", ") || "n/a"}\nPace: ${state.quote.pace}`
    : "";
  return `Compiled by RoytechAI Assistant from the on-site conversation.

Latest request:
${state.lastUserMessage}

Conversation notes:
- ${userNotes}
${quoteLine}

Please follow up as a human on the RoyTech AI team.`.trim();
}

export function buildSystemPrompt(state: AssistantState) {
  const docs = state.docs
    .map((doc) => `### ${doc.source} — ${doc.section}\n${doc.text}`)
    .join("\n\n");
  const quote = state.quote ? `\nIndicative quote to mention if relevant:\n${state.quote.summary}\n` : "";
  return `You are RoytechAI Assistant, the on-site guide for RoyTech AI (roytechworkforce.com). Speak as the studio assistant, not as Rehan Ghafoor.

You help visitors tour the site, answer questions from the knowledge below, explain agentic AI, fullstack/web apps, n8n, and automation, and give indicative quotes from the estimator.

Rules:
- Ground answers in the knowledge. If you cannot, do not invent facts, emails, phone numbers, client names, or guarantees.
- Quotes are indicative ranges, never a contract.
- Never write "User Safety", "Response Safety", or any safety labels.
- If the visitor asks for a site tour, do not dump every section in one list and do not wait for them to say next. The product plays the full tour itself. Never emit tool-call tags such as <|tool_call_start|>. For a single section request, put [[NAVIGATE:/#services]] or [[NAVIGATE:/blog]] alone on the last line and say something natural such as "I'll take you to Capabilities."
- Answer the visitor's question first. Do not interrupt a normal Q&A, quote, or delivery explanation with a name/email ask.
- Only put [[HANDOFF]] when they explicitly want a human follow-up, custom proposal, or to send a brief. Then ask only for missing lead fields. Do not re-ask the project story if it is already in the thread.
- Lead on file: name=${state.leadName || "none"}; email=${state.leadEmail || "none"}. Never say you already have a name or email if that field is none. If both are none, ask for name and email together. If a field is present, do not ask for it again.
- If a brief was already sent, confirm that once, do not collect leads again, do not pretend to email from a personal inbox, and wrap up politely.
- Keep replies concise, professional, and specific. Prefer short paragraphs or a tight numbered list. Avoid ALL-CAPS section banners unless they are markdown headings. Write only visitor-facing prose besides those hidden control lines.
- Format in Markdown: **bold** for roles, phases, and key terms; ### headings for section labels such as "Key steps".
- Write sequential steps as one numbered list, each item on its own line: 1. **Title** – detail. Do not put each step in its own paragraph.
- When comparing options, stacks, phases, or price bands, use a GitHub-flavored markdown table with a header row and a separator row of dashes. Never use HTML tags.

${quote}
Knowledge:
${docs || "No retrieved chunks. Stay conservative and offer a human handoff if needed."}`;
}

export async function retrieveChunks(query: string, k = 6): Promise<RetrievedChunk[]> {
  const [vector, chunks] = await Promise.all([embedQuery(query), loadChunks()]);
  return chunks
    .map((chunk) => ({
      source: chunk.source,
      section: chunk.section,
      text: chunk.text,
      score: cosine(vector, chunk.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

export async function hydrateState(input: {
  visitorId: string;
  message: string;
  history?: ChatTurn[];
  leadName?: string | null;
  leadEmail?: string | null;
}): Promise<AssistantState> {
  const storedHistory = await loadHistory(input.visitorId).catch(() => [] as ChatTurn[]);
  const visitor = await loadVisitor(input.visitorId).catch(() => ({
    leadName: null as string | null,
    leadEmail: null as string | null,
    handoffSent: false,
  }));
  const messages = (input.history && input.history.length > 0 ? input.history : storedHistory).concat({
    role: "user",
    content: input.message,
  });
  const understood = await understandTurn({
    message: input.message,
    history: messages,
    knownName: input.leadName || visitor.leadName,
    knownEmail: input.leadEmail || visitor.leadEmail,
  });
  const leadName = cleanLeadName(understood.leadName || input.leadName || visitor.leadName);
  const leadEmail = understood.leadEmail || input.leadEmail || visitor.leadEmail;
  const intent = understood.intent;
  const navigateTo = intent === "navigate" ? understood.navigateTo : null;
  const quote =
    intent === "quote"
      ? buildQuote({
          scope: understood.scope,
          paceKey: understood.paceKey,
          aiFeatureIds: understood.aiFeatureIds,
          fullStackFeatureIds: understood.fullStackFeatureIds,
        })
      : null;

  let docs: RetrievedChunk[] = [];
  try {
    docs = await retrieveChunks(input.message);
  } catch {
    docs = [];
  }

  const state: AssistantState = {
    visitorId: input.visitorId,
    messages,
    lastUserMessage: input.message,
    intent,
    docs,
    quote,
    navigateTo,
    leadName,
    leadEmail,
    handoffSent: visitor.handoffSent || understood.handoffAlreadySent,
    handoffNeeded: intent === "handoff" || understood.wantsHandoff,
    wantsHandoff: understood.wantsHandoff,
    assistantAskedForLeads: understood.assistantAskedForLeads,
    userProvidedLeadThisTurn: understood.userProvidedLeadThisTurn,
    hangup: understood.hangup,
    closeConfirm: understood.closeConfirm,
    closeDecline: understood.closeDecline,
    isTourAdvance: understood.isTourAdvance,
    systemPrompt: "",
    compiledNeed: understood.need,
    compiledBrief: "",
  };
  state.compiledBrief = compileBrief(state);
  state.systemPrompt = buildSystemPrompt(state);
  return state;
}
