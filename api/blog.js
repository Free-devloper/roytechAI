import { createRequire as __createRequire } from "node:module";
import { fileURLToPath as __fileURLToPath } from "node:url";
import { dirname as __dirnameFactory } from "node:path";
const require = __createRequire(import.meta.url);
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __dirnameFactory(__filename);

// lib/assistant/config.ts
import { readFileSync } from "node:fs";
import { join } from "node:path";
function loadLocalEnv() {
  if (typeof process === "undefined" || process.env.OPENROUTER_API_KEY) return;
  for (const name of [".env", ".dev.vars"]) {
    try {
      const text = readFileSync(join(process.cwd(), name), "utf8");
      for (const line of text.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eq = trimmed.indexOf("=");
        if (eq < 1) continue;
        const key = trimmed.slice(0, eq).trim();
        let value = trimmed.slice(eq + 1).trim();
        if (value.startsWith('"') && value.endsWith('"') || value.startsWith("'") && value.endsWith("'")) {
          value = value.slice(1, -1);
        }
        if (!process.env[key]) process.env[key] = value;
      }
    } catch {
    }
  }
}
loadLocalEnv();

// lib/assistant/http.ts
function corsHeaders() {
  return new Headers({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
}

// lib/blog/store.ts
import { mkdirSync, readFileSync as readFileSync2, writeFileSync } from "node:fs";
import { dirname, join as join2 } from "node:path";

// app/blog/data/posts.json
var posts_default = [
  {
    id: "multi-agent-systems-2026",
    title: "Building Production-Grade Multi-Agent Systems in 2026",
    slug: "multi-agent-systems-2026",
    category: "AI & Agents",
    date: "2026-08-08",
    readTime: "6 min read",
    author: "Rehan Ghafoor",
    excerpt: "A practical breakdown of autonomous agent routing, tool orchestration, fallback state machines, and model evaluations for high-scale enterprise apps.",
    content: '## The Architecture of Autonomous AI Agents\n\nBuilding AI agents that work reliably in production requires moving past naive prompt loops. At **RoyTech AI**, we design agentic systems with deterministic state machines and strict validation guardrails.\n\n### Key Components of Production Multi-Agent Systems\n\n1. **Task Router & Dispatcher**: Evaluates user intent and dispatches tasks to specialist agents (e.g., Data Analyst, Code Generator, QA Inspector).\n2. **Tool Orchestration & Schema Validation**: Ensures tool calls conform strictly to Pydantic/TypeScript schemas before execution.\n3. **Fallback & Recovery Loops**: Automatic retry handlers when an LLM hallucination or tool error occurs.\n4. **Automated Evaluation Sets**: Continuous benchmarking using evaluation frameworks to test accuracy and latency.\n\n```python\n# Example Agent Routing Handler (FastAPI / LangChain)\nfrom fastapi import FastAPI, HTTPException\nfrom pydantic import BaseModel\n\napp = FastAPI(title="RoyTech AI Agent Orchestrator")\n\nclass AgentTask(BaseModel):\n    query: str\n    context: dict\n\n@app.post("/api/agents/execute")\nasync def execute_agent_workflow(task: AgentTask):\n    # Dispatch to specialized agent pipeline\n    return {"status": "success", "result": "Agent completed task autonomously"}\n```\n\n### Summary\nMulti-agent systems provide immense leverage when paired with robust software engineering practices.\n'
  },
  {
    id: "rag-hybrid-vector-search",
    title: "Why RAG + Hybrid Vector Search Beat Plain LLM Context",
    slug: "rag-hybrid-vector-search",
    category: "Architecture",
    date: "2026-08-01",
    readTime: "5 min read",
    author: "Rehan Ghafoor",
    excerpt: "Context window sizes are growing, but precision retrieval with PgVector, BM25 hybrid search, and cross-encoder re-ranking remains the gold standard for data governance.",
    content: '## Modern Retrieval-Augmented Generation (RAG)\n\nWhile large language models now feature multi-million token context windows, feeding entire document repositories into context is expensive, slow, and prone to "middle-of-the-needle" retrieval loss.\n\n### The 3-Tier Retrieval Pipeline\n\n* **Tier 1: Sparse Retrieval (BM25)** \u2014 Catches exact keyword matches, SKU numbers, and strict technical terminology.\n* **Tier 2: Dense Embeddings (PgVector / Qdrant)** \u2014 Captures semantic intent and conceptual similarity.\n* **Tier 3: Cross-Encoder Re-ranking** \u2014 Re-orders top candidate chunks for maximum precision.\n\n```sql\n-- Hybrid Vector Search Query in PostgreSQL (PgVector)\nSELECT id, document_title, content, \n       (1 - (embedding <=> $1)) AS similarity_score\nFROM knowledge_chunks\nWHERE organization_id = $2\nORDER BY similarity_score DESC\nLIMIT 10;\n```\n\n### Conclusion\nCombining hybrid search with domain-specific guardrails ensures knowledge assistants remain accurate, fast, and secure.\n'
  },
  {
    id: "mvp-delivery-guide",
    title: "The Founder's Guide to Shipping a Useful MVP in 3 Weeks",
    slug: "mvp-delivery-guide",
    category: "Product Strategy",
    date: "2026-07-25",
    readTime: "4 min read",
    author: "Rehan Ghafoor",
    excerpt: "How senior product engineering squads cut unnecessary scope drag and turn ambitious business problems into tested, operating software fast.",
    content: '## Shipping Without Vendor Drag\n\nSpeed is the ultimate advantage for early-stage products. The goal of an MVP is not to build a stripped-down broken app, but to build the **smallest useful release** that answers a core customer thesis.\n\n### The RoyTech AI 3-Week Delivery Model\n\n* **Week 1: Framing & System Mapping** \u2014 Define core release goals, UX workflows, database schemas, and API contracts.\n* **Week 2: Focused Build Sprints** \u2014 Deliver working software daily with automated CI/CD and visible feedback loops.\n* **Week 3: Launch & Handover** \u2014 Production deployment, load testing, security review, and full code handover.\n\n> "Working software in front of real customers will always beat long status documents."\n'
  }
];

// lib/blog/dynamodb.ts
import { createHash, createHmac } from "node:crypto";
function partitionKey() {
  return process.env.DYNAMODB_PARTITION_KEY || "blod_id";
}
function hmac(key, data) {
  return createHmac("sha256", key).update(data, "utf8").digest();
}
function hash(data) {
  return createHash("sha256").update(data, "utf8").digest("hex");
}
function dynamoConfigured() {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY && (process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION) && process.env.DYNAMODB_TABLE
  );
}
function dynamoConfig() {
  const accessKey = process.env.AWS_ACCESS_KEY_ID;
  const secretKey = process.env.AWS_SECRET_ACCESS_KEY;
  const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION;
  const table = process.env.DYNAMODB_TABLE;
  if (!accessKey || !secretKey || !region || !table) {
    throw new Error("DynamoDB is not configured.");
  }
  return { accessKey, secretKey, region, table };
}
async function dynamoRequest(target, body) {
  const { accessKey, secretKey, region } = dynamoConfig();
  const host = `dynamodb.${region}.amazonaws.com`;
  const payload = JSON.stringify(body);
  const amzDate = (/* @__PURE__ */ new Date()).toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const canonicalHeaders = `content-type:application/x-amz-json-1.0
host:${host}
x-amz-date:${amzDate}
x-amz-target:${target}
`;
  const signedHeaders = "content-type;host;x-amz-date;x-amz-target";
  const canonicalRequest = ["POST", "/", "", canonicalHeaders, signedHeaders, hash(payload)].join("\n");
  const credentialScope = `${dateStamp}/${region}/dynamodb/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, credentialScope, hash(canonicalRequest)].join("\n");
  const signingKey = hmac(hmac(hmac(hmac(`AWS4${secretKey}`, dateStamp), region), "dynamodb"), "aws4_request");
  const signature = createHmac("sha256", signingKey).update(stringToSign, "utf8").digest("hex");
  const response = await fetch(`https://${host}/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-amz-json-1.0",
      "X-Amz-Date": amzDate,
      "X-Amz-Target": target,
      Authorization: `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
    },
    body: payload
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`DynamoDB ${target.split(".").pop()} failed (${response.status}) ${text}`.trim());
  }
  return text ? JSON.parse(text) : {};
}
function stringAttr(value) {
  return { S: value };
}
function readString(item, key) {
  const value = item[key];
  return value && "S" in value ? value.S : "";
}
function toItem(post) {
  return {
    [partitionKey()]: stringAttr(post.id),
    id: stringAttr(post.id),
    title: stringAttr(post.title),
    slug: stringAttr(post.slug),
    category: stringAttr(post.category),
    date: stringAttr(post.date),
    readTime: stringAttr(post.readTime),
    author: stringAttr(post.author),
    excerpt: stringAttr(post.excerpt),
    content: stringAttr(post.content)
  };
}
function fromItem(item) {
  const id = readString(item, "id") || readString(item, partitionKey());
  const title = readString(item, "title");
  const content = readString(item, "content");
  if (!id || !title || !content) return null;
  return {
    id,
    title,
    slug: readString(item, "slug") || id,
    category: readString(item, "category") || "AI & Agents",
    date: readString(item, "date"),
    readTime: readString(item, "readTime") || "4 min read",
    author: readString(item, "author") || "Rehan Ghafoor",
    excerpt: readString(item, "excerpt") || title,
    content
  };
}
async function readDynamoPublished() {
  const { table } = dynamoConfig();
  const posts = [];
  let startKey;
  do {
    const page = await dynamoRequest("DynamoDB_20120810.Scan", {
      TableName: table,
      ExclusiveStartKey: startKey
    });
    for (const item of page.Items ?? []) {
      const post = fromItem(item);
      if (post) posts.push(post);
    }
    startKey = page.LastEvaluatedKey;
  } while (startKey);
  return posts.sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.id.localeCompare(a.id));
}
async function writeDynamoPublished(post) {
  const { table } = dynamoConfig();
  await dynamoRequest("DynamoDB_20120810.PutItem", {
    TableName: table,
    Item: toItem(post)
  });
}

// lib/blog/store.ts
var PUBLISHED_PATH = "data/published-posts.json";
var GITHUB_REPO = process.env.GITHUB_REPO || "Free-devloper/roytechAI";
function candidatePaths() {
  return [
    join2(process.cwd(), PUBLISHED_PATH),
    join2(process.cwd(), "..", PUBLISHED_PATH)
  ];
}
function readLocalPublished() {
  for (const path of candidatePaths()) {
    try {
      const parsed = JSON.parse(readFileSync2(path, "utf8"));
      return Array.isArray(parsed) ? parsed : [];
    } catch {
    }
  }
  return [];
}
function writeLocalPublished(posts) {
  const path = join2(process.cwd(), PUBLISHED_PATH);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(posts, null, 2)}
`, "utf8");
}
function githubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "roytechai-blog"
  };
}
async function readGithubPublished(token) {
  const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${PUBLISHED_PATH}`, {
    headers: githubHeaders(token),
    cache: "no-store"
  });
  if (response.status === 404) return { posts: [], sha: null };
  if (!response.ok) {
    throw new Error(`Could not read published posts (${response.status}).`);
  }
  const json = await response.json();
  const text = Buffer.from(json.content || "", "base64").toString("utf8");
  const parsed = JSON.parse(text || "[]");
  return {
    posts: Array.isArray(parsed) ? parsed : [],
    sha: json.sha ?? null
  };
}
async function writeGithubPublished(token, posts, sha) {
  const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${PUBLISHED_PATH}`, {
    method: "PUT",
    headers: {
      ...githubHeaders(token),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: "Publish blog post",
      content: Buffer.from(`${JSON.stringify(posts, null, 2)}
`, "utf8").toString("base64"),
      sha: sha ?? void 0
    })
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Could not save published post (${response.status}) ${detail}`.trim());
  }
}
function mergePosts(published, seed = posts_default) {
  const seen = /* @__PURE__ */ new Set();
  const merged = [];
  for (const post of [...published, ...seed]) {
    const key = post.slug || post.id;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(post);
  }
  return merged;
}
async function listBlogPosts() {
  if (dynamoConfigured()) {
    try {
      return mergePosts(await readDynamoPublished());
    } catch (error) {
      console.error("DynamoDB blog read failed", error);
    }
  }
  const token = process.env.GITHUB_TOKEN;
  if (token) {
    try {
      const remote = await readGithubPublished(token);
      return mergePosts(remote.posts);
    } catch (error) {
      console.error("GitHub blog read failed", error);
    }
  }
  return mergePosts(readLocalPublished());
}
async function publishBlogPost(post) {
  if (dynamoConfigured()) {
    await writeDynamoPublished(post);
    const published = await readDynamoPublished();
    try {
      writeLocalPublished(published);
    } catch {
    }
    return mergePosts(published);
  }
  const token = process.env.GITHUB_TOKEN;
  if (token) {
    const remote = await readGithubPublished(token);
    const next = mergePosts([post, ...remote.posts], []);
    await writeGithubPublished(token, next, remote.sha);
    try {
      writeLocalPublished(next);
    } catch {
    }
    return mergePosts(next);
  }
  try {
    const next = mergePosts([post, ...readLocalPublished()], []);
    writeLocalPublished(next);
    return mergePosts(next);
  } catch {
    throw new Error(
      "Blog publishing storage is not configured. Set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, and DYNAMODB_TABLE on the server."
    );
  }
}

// lib/blog/types.ts
var BLOG_CATEGORIES = [
  "AI & Agents",
  "Architecture",
  "Product Strategy",
  "Engineering"
];

// lib/blog/handler.ts
var EXPECTED_HASH = "fc767f373f24caf9ecd1a937bc3904f9925f7706a3166d14433ed3cf3bb183b2";
async function verifyPasscode(passcode) {
  const msgBuffer = new TextEncoder().encode(`${passcode}_roytech_salt_2026`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  const hexHash = Array.from(new Uint8Array(hashBuffer)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return hexHash === EXPECTED_HASH;
}
function slugify(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
}
function asCategory(value) {
  return BLOG_CATEGORIES.includes(value) ? value : "AI & Agents";
}
async function handleBlogRequest(request) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (request.method === "GET") {
    const posts = await listBlogPosts();
    return Response.json({ posts }, { headers: corsHeaders() });
  }
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders() });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400, headers: corsHeaders() });
  }
  const passcode = body.passcode?.trim() ?? "";
  if (!passcode || !await verifyPasscode(passcode)) {
    return Response.json({ error: "Invalid admin passcode." }, { status: 401, headers: corsHeaders() });
  }
  const title = body.title?.trim() ?? "";
  const content = body.content?.trim() ?? "";
  if (!title || !content) {
    return Response.json({ error: "title and content are required" }, { status: 400, headers: corsHeaders() });
  }
  const slug = slugify(title) || `post-${Date.now()}`;
  const post = {
    id: `post-${Date.now()}`,
    title,
    slug,
    category: asCategory(body.category),
    date: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
    readTime: body.readTime?.trim() || "4 min read",
    author: "Rehan Ghafoor",
    excerpt: body.excerpt?.trim() || title,
    content
  };
  try {
    const posts = await publishBlogPost(post);
    return Response.json({ post, posts }, { headers: corsHeaders() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not publish post.";
    return Response.json({ error: message }, { status: 500, headers: corsHeaders() });
  }
}

// server/vercel-blog.ts
var config = {
  maxDuration: 15
};
async function toWebRequest(req) {
  const host = req.headers.host ?? "localhost";
  const url = `https://${host}${req.url ?? "/api/blog"}`;
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (!value) continue;
    headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const body = Buffer.concat(chunks);
  return new Request(url, {
    method: req.method,
    headers,
    body: req.method === "GET" || req.method === "HEAD" ? void 0 : body
  });
}
async function handler(req, res) {
  try {
    const request = await toWebRequest(req);
    const response = await handleBlogRequest(request);
    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });
    res.end(await response.text());
  } catch (error) {
    const message = error instanceof Error ? error.message : "Blog invocation failed";
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
    }
    res.end(JSON.stringify({ error: message }));
  }
}
export {
  config,
  handler as default
};
