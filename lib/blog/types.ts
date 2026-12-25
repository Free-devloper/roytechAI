export type BlogCategory = "AI & Agents" | "Architecture" | "Product Strategy" | "Engineering";

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  category: BlogCategory;
  date: string;
  readTime: string;
  author: string;
  excerpt: string;
  content: string;
};

export const BLOG_CATEGORIES: BlogCategory[] = [
  "AI & Agents",
  "Architecture",
  "Product Strategy",
  "Engineering",
];
