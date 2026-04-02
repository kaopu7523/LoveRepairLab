import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Clock, Calendar } from "lucide-react";
import { getSupabaseClient } from "@/storage/database/supabase-client";

// 强制使用动态渲染，避免构建时预渲染失败
export const dynamic = 'force-dynamic';

interface BlogPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function BlogDetailPage({ params }: BlogPageProps) {
  const { slug } = await params;
  const client = getSupabaseClient();

  const { data: post, error } = await client
    .from("blog_posts")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !post) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-blue-900/20 p-2 md:p-4">
      <div className="max-w-3xl mx-auto w-full">
        {/* 头部 */}
        <div className="mb-4 md:mb-6">
          <Button variant="ghost" size="sm" asChild className="mb-4">
            <Link href="/blog" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              返回列表
            </Link>
          </Button>
        </div>

        {/* 文章内容 */}
        <Card>
          <CardHeader>
            <div className="text-5xl mb-4">{post.cover_emoji}</div>
            <CardTitle className="text-xl md:text-3xl mb-4">
              {post.title}
            </CardTitle>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                <span>{new Date(post.created_at).toLocaleDateString("zh-CN")}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>3分钟</span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none">
              {renderMarkdownContent(post.content)}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// 简单的Markdown渲染函数
function renderMarkdownContent(content: string) {
  // 将Markdown转换为HTML
  let html = content;

  // 处理标题
  html = html.replace(/^### (.*$)/gm, "<h3>$1</h3>");
  html = html.replace(/^## (.*$)/gm, "<h2>$1</h2>");
  html = html.replace(/^# (.*$)/gm, "<h1>$1</h1>");

  // 处理加粗
  html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

  // 处理段落（非空行）
  html = html.split("\n\n").map((para) => {
    // 如果不是HTML标签，包裹在p标签中
    if (!para.trim().startsWith("<")) {
      return `<p>${para.trim()}</p>`;
    }
    return para;
  }).join("\n");

  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
