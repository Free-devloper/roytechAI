import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { loadHistory, loadVisitor } from "./db";
import { buildSystemPrompt, compileBrief, retrieveChunks } from "./prepare";
import { buildQuote, type ProjectScope, type QuoteSelection } from "./pricing";
import { cleanLeadName, understandTurn } from "./understand";
import type { ChatTurn, Intent, QuoteResult, RetrievedChunk } from "./types";

function last<T>(_left: T, right: T) {
  return right;
}

export const AgentState = Annotation.Root({
  visitorId: Annotation<string>(),
  lastUserMessage: Annotation<string>(),
  clientHistory: Annotation<ChatTurn[]>({ reducer: last, default: () => [] }),
  clientLeadName: Annotation<string | null>({ reducer: last, default: () => null }),
  clientLeadEmail: Annotation<string | null>({ reducer: last, default: () => null }),
  messages: Annotation<ChatTurn[]>({ reducer: last, default: () => [] }),
  intent: Annotation<Intent>({ reducer: last, default: () => "qa" as Intent }),
  docs: Annotation<RetrievedChunk[]>({ reducer: last, default: () => [] }),
  quote: Annotation<QuoteResult | null>({ reducer: last, default: () => null }),
  navigateTo: Annotation<string | null>({ reducer: last, default: () => null }),
  leadName: Annotation<string | null>({ reducer: last, default: () => null }),
  leadEmail: Annotation<string | null>({ reducer: last, default: () => null }),
  handoffSent: Annotation<boolean>({ reducer: last, default: () => false }),
  handoffNeeded: Annotation<boolean>({ reducer: last, default: () => false }),
  wantsHandoff: Annotation<boolean>({ reducer: last, default: () => false }),
  assistantAskedForLeads: Annotation<boolean>({ reducer: last, default: () => false }),
  userProvidedLeadThisTurn: Annotation<boolean>({ reducer: last, default: () => false }),
  hangup: Annotation<boolean>({ reducer: last, default: () => false }),
  closeConfirm: Annotation<boolean>({ reducer: last, default: () => false }),
  closeDecline: Annotation<boolean>({ reducer: last, default: () => false }),
  isTourAdvance: Annotation<boolean>({ reducer: last, default: () => false }),
  quoteScope: Annotation<string | null>({ reducer: last, default: () => null }),
  quotePaceKey: Annotation<string | null>({ reducer: last, default: () => null }),
  quoteAiFeatureIds: Annotation<string[]>({ reducer: last, default: () => [] }),
  quoteFullStackFeatureIds: Annotation<string[]>({ reducer: last, default: () => [] }),
  systemPrompt: Annotation<string>({ reducer: last, default: () => "" }),
  compiledNeed: Annotation<string>({ reducer: last, default: () => "" }),
  compiledBrief: Annotation<string>({ reducer: last, default: () => "" }),
});

export type GraphState = typeof AgentState.State;

async function understandNode(state: GraphState) {
  const stored = await loadHistory(state.visitorId).catch(() => [] as ChatTurn[]);
  const visitor = await loadVisitor(state.visitorId).catch(() => ({
    leadName: null as string | null,
    leadEmail: null as string | null,
    handoffSent: false,
  }));
  const base = state.clientHistory.length > 0 ? state.clientHistory : stored;
  const messages = base.concat({ role: "user", content: state.lastUserMessage });
  const understood = await understandTurn({
    message: state.lastUserMessage,
    history: messages,
    knownName: state.clientLeadName || visitor.leadName,
    knownEmail: state.clientLeadEmail || visitor.leadEmail,
  });

  return {
    messages,
    intent: understood.intent,
    handoffNeeded: understood.intent === "handoff" || understood.wantsHandoff,
    wantsHandoff: understood.wantsHandoff,
    assistantAskedForLeads: understood.assistantAskedForLeads,
    userProvidedLeadThisTurn: understood.userProvidedLeadThisTurn,
    hangup: understood.hangup,
    closeConfirm: understood.closeConfirm,
    closeDecline: understood.closeDecline,
    isTourAdvance: understood.isTourAdvance,
    navigateTo: understood.intent === "navigate" ? understood.navigateTo : null,
    leadName: cleanLeadName(understood.leadName || state.clientLeadName || visitor.leadName),
    leadEmail: understood.leadEmail || state.clientLeadEmail || visitor.leadEmail,
    handoffSent: visitor.handoffSent || understood.handoffAlreadySent,
    compiledNeed: understood.need,
    quoteScope: understood.scope,
    quotePaceKey: understood.paceKey,
    quoteAiFeatureIds: understood.aiFeatureIds,
    quoteFullStackFeatureIds: understood.fullStackFeatureIds,
  };
}

async function retrieveNode(state: GraphState) {
  try {
    return { docs: await retrieveChunks(state.lastUserMessage) };
  } catch {
    return { docs: [] as RetrievedChunk[] };
  }
}

function buildQuoteNode(state: GraphState) {
  if (state.intent !== "quote") return { quote: state.quote };
  return {
    quote: buildQuote({
      scope: (state.quoteScope as ProjectScope | null) || undefined,
      paceKey: (state.quotePaceKey as QuoteSelection["paceKey"]) || undefined,
      aiFeatureIds: state.quoteAiFeatureIds,
      fullStackFeatureIds: state.quoteFullStackFeatureIds,
    }),
  };
}

function prepareGenerateNode(state: GraphState) {
  const next = {
    ...state,
    compiledBrief: "",
    systemPrompt: "",
  };
  next.compiledBrief = compileBrief(next);
  next.systemPrompt = buildSystemPrompt(next);
  return {
    compiledBrief: next.compiledBrief,
    systemPrompt: next.systemPrompt,
  };
}

function afterUnderstand(state: GraphState) {
  if (state.intent === "tour") return "prepareGenerate";
  return "retrieve";
}

function afterRetrieve(state: GraphState) {
  if (state.intent === "quote") return "buildQuote";
  return "prepareGenerate";
}

export function createAssistantGraph() {
  return new StateGraph(AgentState)
    .addNode("understand", understandNode)
    .addNode("retrieve", retrieveNode)
    .addNode("buildQuote", buildQuoteNode)
    .addNode("prepareGenerate", prepareGenerateNode)
    .addEdge(START, "understand")
    .addConditionalEdges("understand", afterUnderstand, {
      retrieve: "retrieve",
      prepareGenerate: "prepareGenerate",
    })
    .addConditionalEdges("retrieve", afterRetrieve, {
      buildQuote: "buildQuote",
      prepareGenerate: "prepareGenerate",
    })
    .addEdge("buildQuote", "prepareGenerate")
    .addEdge("prepareGenerate", END)
    .compile();
}

let graph: ReturnType<typeof createAssistantGraph> | null = null;

export function assistantGraph() {
  graph ??= createAssistantGraph();
  return graph;
}
