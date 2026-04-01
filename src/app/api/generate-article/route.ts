import { NextRequest, NextResponse } from "next/server";
import { LLMClient, Config, HeaderUtils } from "coze-coding-dev-sdk";

export async function POST(request: NextRequest) {
  const { topic } = await request.json();
  const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);

  const config = new Config();
  const client = new LLMClient(config, customHeaders);

  const systemPrompt = `你是一位恋爱心理专家，擅长用轻松幽默的风格写恋爱关系相关的文章。
文章要求：
1. 风格轻松幽默，用词生动有趣
2. 内容实用，给出具体建议
3. 适合年轻人阅读
4. 字数300-500字
5. 每篇文章包含一个吸引人的开头、2-3个核心观点和一个温馨的结尾`;

  const messages = [
    {
      role: "system" as const,
      content: systemPrompt,
    },
    {
      role: "user" as const,
      content: `请写一篇关于"${topic}"的文章`,
    },
  ];

  try {
    const response = await client.invoke(messages, {
      temperature: 0.8,
    });

    return NextResponse.json({
      success: true,
      content: response.content,
    });
  } catch (error) {
    console.error("生成文章失败:", error);
    return NextResponse.json(
      {
        success: false,
        error: "生成文章失败",
      },
      { status: 500 }
    );
  }
}
