import { NextRequest, NextResponse } from "next/server";
import { LLMClient, Config, HeaderUtils } from "coze-coding-dev-sdk";
import { getSupabaseClient } from "@/storage/database/supabase-client";

export async function POST(request: NextRequest) {
  const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);

  const config = new Config();
  const llmClient = new LLMClient(config, customHeaders);

  const systemPrompt = `你是一位恋爱心理专家，擅长用轻松幽默的风格写恋爱关系相关的文章。
文章要求：
1. 风格轻松幽默，用词生动有趣
2. 内容实用，给出具体建议
3. 适合年轻人阅读
4. 字数300-500字
5. 每篇文章包含一个吸引人的开头、2-3个核心观点和一个温馨的结尾
6. 必须使用Markdown格式，用##标记二级标题，用**标记加粗

请生成一篇关于"恋爱沟通技巧"的文章，主题要新颖有趣，不要重复已有的主题。
已有的主题：
- 吵架之后的黄金30分钟
- 为什么「你说得对」是最烂的回复
- 道歉的正确打开方式

请输出以下格式的JSON（不要有其他文字）：
{
  "title": "文章标题",
  "summary": "文章摘要（50字左右）",
  "content": "文章完整内容（Markdown格式）",
  "cover_emoji": "一个代表文章主题的emoji表情"
}`;

  try {
    // 1. 调用LLM生成文章
    const messages = [
      {
        role: "system" as const,
        content: systemPrompt,
      },
      {
        role: "user" as const,
        content: "请生成一篇新的恋爱沟通技巧文章",
      },
    ];

    const response = await llmClient.invoke(messages, {
      temperature: 0.9,
    });

    // 2. 解析LLM返回的JSON
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("LLM返回的内容格式不正确");
    }

    const articleData = JSON.parse(jsonMatch[0]);

    // 3. 生成slug
    const slug = articleData.title
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .substring(0, 100);

    // 4. 保存到数据库
    const client = getSupabaseClient();
    const { data, error } = await client
      .from("blog_posts")
      .insert({
        slug,
        title: articleData.title,
        summary: articleData.summary,
        content: articleData.content,
        cover_emoji: articleData.cover_emoji || "💝",
      })
      .select()
      .single();

    if (error) throw new Error(`保存失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("生成文章失败:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "未知错误",
      },
      { status: 500 }
    );
  }
}
