export type ProjectScope = "AI Agentic System" | "Full-Stack SaaS" | "Enterprise Platform" | "Mobile + Web App";

export const scopeBases: Record<ProjectScope, { base: number; timeline: string; desc: string }> = {
  "AI Agentic System": { base: 8500, timeline: "3–6 weeks", desc: "Autonomous AI agents, RAG knowledge bases, tool orchestration, & model evals." },
  "Full-Stack SaaS": { base: 12500, timeline: "4–8 weeks", desc: "Complete web SaaS product with Auth, Stripe billing, admin portal, & Postgres." },
  "Enterprise Platform": { base: 19500, timeline: "6–12 weeks", desc: "High-scale internal ops platform, legacy migration, RBAC, & microservices." },
  "Mobile + Web App": { base: 16000, timeline: "5–10 weeks", desc: "Cross-platform iOS/Android app + web admin dashboard & real-time sync." },
};

export const aiFeatures = [
  { id: "rag", label: "RAG & Vector Search", cost: 2500 },
  { id: "agents", label: "Multi-Agent Workflows", cost: 4200 },
  { id: "evals", label: "Model Evals & Guardrails", cost: 1800 },
  { id: "multimodal", label: "Real-time Voice / Vision", cost: 3500 },
  { id: "finetuning", label: "Custom Fine-Tuning", cost: 3800 },
] as const;

export const fullStackFeatures = [
  { id: "auth_rbac", label: "Auth & Multi-Tenant RBAC", cost: 1500 },
  { id: "billing", label: "Stripe Billing & Subscriptions", cost: 1800 },
  { id: "admin", label: "Custom Admin Control Room", cost: 2200 },
  { id: "integrations", label: "CRM & API Integrations", cost: 2000 },
  { id: "infra", label: "High-Performance Cloud & Queues", cost: 2500 },
] as const;

export const deliveryPaces = [
  { key: "Standard", multiplier: 1.0, label: "Standard Sprint" },
  { key: "Accelerated", multiplier: 1.25, label: "Accelerated Squad" },
  { key: "Enterprise", multiplier: 1.5, label: "Turnkey & Support" },
] as const;

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export type QuoteSelection = {
  scope?: ProjectScope;
  paceKey?: (typeof deliveryPaces)[number]["key"];
  aiFeatureIds?: string[];
  fullStackFeatureIds?: string[];
};

export function buildQuote(selection: QuoteSelection = {}) {
  const scope = selection.scope && scopeBases[selection.scope] ? selection.scope : "AI Agentic System";
  const pace =
    deliveryPaces.find((item) => item.key === selection.paceKey) ?? deliveryPaces[0];
  const selectedAi = aiFeatures.filter((feature) => selection.aiFeatureIds?.includes(feature.id));
  const selectedFs = fullStackFeatures.filter((feature) => selection.fullStackFeatureIds?.includes(feature.id));
  const ai =
    selectedAi.length > 0
      ? selectedAi
      : scope === "AI Agentic System"
        ? [aiFeatures[0], aiFeatures[1]]
        : [];
  const fs =
    selectedFs.length > 0
      ? selectedFs
      : scope === "Full-Stack SaaS" || scope === "Enterprise Platform"
        ? [fullStackFeatures[0], fullStackFeatures[1]]
        : [];
  const subtotal = scopeBases[scope].base + ai.reduce((sum, feature) => sum + feature.cost, 0) + fs.reduce((sum, feature) => sum + feature.cost, 0);
  const low = Math.round(subtotal * pace.multiplier);
  const high = Math.round(low * 1.22);
  return {
    scope,
    timeline: scopeBases[scope].timeline,
    low,
    high,
    aiFeatures: ai.map((feature) => feature.label),
    fullStackFeatures: fs.map((feature) => feature.label),
    pace: pace.label,
    summary: `Indicative range ${money.format(low)} – ${money.format(high)} for a ${scope} (${scopeBases[scope].timeline}, ${pace.label}). This is not a contract.`,
  };
}

export function formatMoney(n: number) {
  return money.format(n);
}
