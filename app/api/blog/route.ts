import { handleBlogRequest } from "@/lib/blog/handler";

export async function GET(request: Request) {
  return handleBlogRequest(request);
}

export async function POST(request: Request) {
  return handleBlogRequest(request);
}

export async function OPTIONS() {
  return handleBlogRequest(new Request("http://local/api/blog", { method: "OPTIONS" }));
}
