import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import seedPosts from "../../app/blog/data/posts.json";
import { dynamoConfigured, readDynamoPublished, writeDynamoPublished } from "./dynamodb";
import type { BlogPost } from "./types";

const PUBLISHED_PATH = "data/published-posts.json";
const GITHUB_REPO = process.env.GITHUB_REPO || "Free-devloper/roytechAI";

function candidatePaths() {
  return [
    join(process.cwd(), PUBLISHED_PATH),
    join(process.cwd(), "..", PUBLISHED_PATH),
  ];
}

function readLocalPublished(): BlogPost[] {
  for (const path of candidatePaths()) {
    try {
      const parsed = JSON.parse(readFileSync(path, "utf8"));
      return Array.isArray(parsed) ? (parsed as BlogPost[]) : [];
    } catch {
      // try next path
    }
  }
  return [];
}

function writeLocalPublished(posts: BlogPost[]) {
  const path = join(process.cwd(), PUBLISHED_PATH);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(posts, null, 2)}\n`, "utf8");
}

function githubHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "roytechai-blog",
  };
}

async function readGithubPublished(token: string): Promise<{ posts: BlogPost[]; sha: string | null }> {
  const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${PUBLISHED_PATH}`, {
    headers: githubHeaders(token),
    cache: "no-store",
  });
  if (response.status === 404) return { posts: [], sha: null };
  if (!response.ok) {
    throw new Error(`Could not read published posts (${response.status}).`);
  }
  const json = (await response.json()) as { content?: string; sha?: string };
  const text = Buffer.from(json.content || "", "base64").toString("utf8");
  const parsed = JSON.parse(text || "[]");
  return {
    posts: Array.isArray(parsed) ? (parsed as BlogPost[]) : [],
    sha: json.sha ?? null,
  };
}

async function writeGithubPublished(token: string, posts: BlogPost[], sha: string | null) {
  const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${PUBLISHED_PATH}`, {
    method: "PUT",
    headers: {
      ...githubHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: "Publish blog post",
      content: Buffer.from(`${JSON.stringify(posts, null, 2)}\n`, "utf8").toString("base64"),
      sha: sha ?? undefined,
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Could not save published post (${response.status}) ${detail}`.trim());
  }
}

export function mergePosts(published: BlogPost[], seed: BlogPost[] = seedPosts as BlogPost[]) {
  const seen = new Set<string>();
  const merged: BlogPost[] = [];
  for (const post of [...published, ...seed]) {
    const key = post.slug || post.id;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(post);
  }
  return merged;
}

export async function listBlogPosts() {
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

export async function publishBlogPost(post: BlogPost) {
  if (dynamoConfigured()) {
    await writeDynamoPublished(post);
    const published = await readDynamoPublished();
    try {
      writeLocalPublished(published);
    } catch {
      // Vercel filesystem is read-only; DynamoDB is the source of truth.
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
      // Vercel filesystem is read-only; GitHub is the source of truth.
    }
    return mergePosts(next);
  }

  try {
    const next = mergePosts([post, ...readLocalPublished()], []);
    writeLocalPublished(next);
    return mergePosts(next);
  } catch {
    throw new Error(
      "Blog publishing storage is not configured. Set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, and DYNAMODB_TABLE on the server.",
    );
  }
}
