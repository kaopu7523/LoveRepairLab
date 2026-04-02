import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Clock, Calendar, Sparkles } from "lucide-react";
import { getSupabaseClient } from "@/storage/database/supabase-client";

// 强制使用动态渲染，避免构建时预渲染失败
export const dynamic = 'force-dynamic';

export default async function BlogListPage() {
  const client = getSupabaseClient();

  const { data: posts, error } = await client
    .from("blog_posts")
    .select("id, slug, title, summary, cover_emoji, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`加载博客列表失败: ${error.message}`);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-blue-900/20 p-2 md:p-4">
      <div className="max-w-3xl mx-auto w-full">
        {/* 头部 */}
        <div className="mb-4 md:mb-6">
          <Button variant="ghost" size="sm" asChild className="mb-4">
            <Link href="/" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              返回首页
            </Link>
          </Button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl md:text-4xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
                恋爱攻略
              </h1>
              <p className="text-xs md:text-sm text-muted-foreground mt-1 md:mt-2">
                提升恋爱沟通技巧的实用指南
              </p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin" className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                后台
              </Link>
            </Button>
          </div>
        </div>

        {/* 文章列表 */}
        <div className="space-y-4">
          {posts?.map((post: any) => (
            <Link key={post.id} href={`/blog/${post.slug}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">{post.cover_emoji}</span>
                        <CardTitle className="text-base md:text-lg line-clamp-2">
                          {post.title}
                        </CardTitle>
                      </div>
                      <p className="text-xs md:text-sm text-muted-foreground line-clamp-2">
                        {post.summary}
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center gap-4 text-xs md:text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 md:h-4 md:w-4" />
                      <span>{new Date(post.created_at).toLocaleDateString("zh-CN")}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3 md:h-4 md:w-4" />
                      <span>3分钟</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
