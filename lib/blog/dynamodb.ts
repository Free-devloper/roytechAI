import { createHash, createHmac } from "node:crypto";
import type { BlogPost } from "./types";

type AttributeValue = { S: string } | { N: string } | { BOOL: boolean } | { NULL: boolean };
type DynamoItem = Record<string, AttributeValue>;

function partitionKey() {
  return process.env.DYNAMODB_PARTITION_KEY || "blod_id";
}

function hmac(key: Buffer | string, data: string) {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

function hash(data: string) {
  return createHash("sha256").update(data, "utf8").digest("hex");
}

export function dynamoConfigured() {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      (process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION) &&
      process.env.DYNAMODB_TABLE,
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

async function dynamoRequest<T>(target: string, body: Record<string, unknown>): Promise<T> {
  const { accessKey, secretKey, region } = dynamoConfig();
  const host = `dynamodb.${region}.amazonaws.com`;
  const payload = JSON.stringify(body);
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const canonicalHeaders =
    `content-type:application/x-amz-json-1.0\nhost:${host}\nx-amz-date:${amzDate}\nx-amz-target:${target}\n`;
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
      Authorization: `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
    body: payload,
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`DynamoDB ${target.split(".").pop()} failed (${response.status}) ${text}`.trim());
  }
  return (text ? JSON.parse(text) : {}) as T;
}

function stringAttr(value: string): AttributeValue {
  return { S: value };
}

function readString(item: DynamoItem, key: string) {
  const value = item[key];
  return value && "S" in value ? value.S : "";
}

function toItem(post: BlogPost): DynamoItem {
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
    content: stringAttr(post.content),
  };
}

function fromItem(item: DynamoItem): BlogPost | null {
  const id = readString(item, "id") || readString(item, partitionKey());
  const title = readString(item, "title");
  const content = readString(item, "content");
  if (!id || !title || !content) return null;
  return {
    id,
    title,
    slug: readString(item, "slug") || id,
    category: (readString(item, "category") || "AI & Agents") as BlogPost["category"],
    date: readString(item, "date"),
    readTime: readString(item, "readTime") || "4 min read",
    author: readString(item, "author") || "Rehan Ghafoor",
    excerpt: readString(item, "excerpt") || title,
    content,
  };
}

export async function readDynamoPublished(): Promise<BlogPost[]> {
  const { table } = dynamoConfig();
  const posts: BlogPost[] = [];
  let startKey: DynamoItem | undefined;

  do {
    const page = await dynamoRequest<{ Items?: DynamoItem[]; LastEvaluatedKey?: DynamoItem }>("DynamoDB_20120810.Scan", {
      TableName: table,
      ExclusiveStartKey: startKey,
    });
    for (const item of page.Items ?? []) {
      const post = fromItem(item);
      if (post) posts.push(post);
    }
    startKey = page.LastEvaluatedKey;
  } while (startKey);

  return posts.sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.id.localeCompare(a.id));
}

export async function writeDynamoPublished(post: BlogPost) {
  const { table } = dynamoConfig();
  await dynamoRequest("DynamoDB_20120810.PutItem", {
    TableName: table,
    Item: toItem(post),
  });
}
