import { corsHeaders } from "../assistant/http";
import { listBlogPosts, publishBlogPost } from "./store";
import { BLOG_CATEGORIES, type BlogCategory, type BlogPost } from "./types";

const EXPECTED_HASH = "fc767f373f24caf9ecd1a937bc3904f9925f7706a3166d14433ed3cf3bb183b2";

async function verifyPasscode(passcode: string) {
  const msgBuffer = new TextEncoder().encode(`${passcode}_roytech_salt_2026`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  const hexHash = Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return hexHash === EXPECTED_HASH;
}

function slugify(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function asCategory(value: unknown): BlogCategory {
  return BLOG_CATEGORIES.includes(value as BlogCategory) ? (value as BlogCategory) : "AI & Agents";
}

export async function handleBlogRequest(request: Request) {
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

  let body: {
    passcode?: string;
    title?: string;
    category?: string;
    excerpt?: string;
    content?: string;
    readTime?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400, headers: corsHeaders() });
  }

  const passcode = body.passcode?.trim() ?? "";
  if (!passcode || !(await verifyPasscode(passcode))) {
    return Response.json({ error: "Invalid admin passcode." }, { status: 401, headers: corsHeaders() });
  }

  const title = body.title?.trim() ?? "";
  const content = body.content?.trim() ?? "";
  if (!title || !content) {
    return Response.json({ error: "title and content are required" }, { status: 400, headers: corsHeaders() });
  }

  const slug = slugify(title) || `post-${Date.now()}`;
  const post: BlogPost = {
    id: `post-${Date.now()}`,
    title,
    slug,
    category: asCategory(body.category),
    date: new Date().toISOString().split("T")[0],
    readTime: body.readTime?.trim() || "4 min read",
    author: "Rehan Ghafoor",
    excerpt: body.excerpt?.trim() || title,
    content,
  };

  try {
    const posts = await publishBlogPost(post);
    return Response.json({ post, posts }, { headers: corsHeaders() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not publish post.";
    return Response.json({ error: message }, { status: 500, headers: corsHeaders() });
  }
}
