"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Sparkles, Loader2 } from "lucide-react";

export default function AdminPage() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string; data?: any } | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setResult(null);

    try {
      const response = await fetch("/api/generate-blog", {
        method: "POST",
      });

      const data = await response.json();

      if (data.success) {
        setResult({
          success: true,
          message: `文章《${data.data.title}》生成成功！`,
          data: data.data,
        });
      } else {
        setResult({
          success: false,
          message: `生成失败: ${data.error}`,
        });
      }
    } catch (error) {
      setResult({
        success: false,
        message: `生成失败: ${error instanceof Error ? error.message : "未知错误"}`,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-blue-900/20 p-2 md:p-4">
      <div className="max-w-3xl mx-auto w-full">
        {/* 头部 */}
        <div className="mb-4 md:mb-6">
          <Button variant="ghost" size="sm" asChild className="mb-4">
            <Link href="/blog" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              返回博客
            </Link>
          </Button>
          <h1 className="text-2xl md:text-4xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
            后台管理
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground mt-1 md:mt-2">
            管理博客文章
          </p>
        </div>

        {/* 生成新文章 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg md:text-xl flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-500" />
              生成新文章
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              点击按钮，AI将自动生成一篇新的恋爱沟通技巧文章并保存到数据库。
            </p>
            <Button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full md:w-auto"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  生成中...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  生成新文章
                </>
              )}
            </Button>

            {result && (
              <div
                className={`mt-4 p-4 rounded-lg ${
                  result.success
                    ? "bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-400"
                    : "bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-400"
                }`}
              >
                <p className="font-medium">{result.message}</p>
                {result.success && result.data && (
                  <Button
                    variant="link"
                    asChild
                    className="mt-2 p-0 h-auto text-inherit"
                  >
                    <Link href={`/blog/${result.data.slug}`}>查看文章 →</Link>
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 说明 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">功能说明</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>• 文章内容由AI自动生成，风格轻松幽默</li>
              <li>• 主题围绕恋爱沟通技巧，每次主题不同</li>
              <li>• 文章会自动保存到数据库</li>
              <li>• 生成后可在博客列表页查看</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
