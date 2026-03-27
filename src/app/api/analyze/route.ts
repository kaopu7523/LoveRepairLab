import { NextRequest, NextResponse } from "next/server";
import { LLMClient, Config, HeaderUtils } from "coze-coding-dev-sdk";

export async function POST(request: NextRequest) {
  try {
    const { messages, forgivenessScore, personalityId } = await request.json();

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    // 构建分析提示词
    const userMessages = messages
      .filter((m: any) => m.role === "user")
      .map((m: any, idx: number) => `第${idx + 1}句：${m.content}`)
      .join("\n");

    const assistantMessages = messages
      .filter((m: any) => m.role === "assistant")
      .map((m: any, idx: number) => `第${idx + 1}句：${m.content}`)
      .join("\n");

    const analyzePrompt = `
你是一位恋爱沟通专家，正在分析一次"哄人"对话的复盘。

当前原谅值：${forgivenessScore}/100

用户的对话：
${userMessages}

伴侣的回复：
${assistantMessages}

请分析这次对话，并以JSON格式返回（不要有任何其他文字）：
{
  "doneRight": "你做对了什么（用1-2句话概括用户做得好的地方，具体且正面）",
  "doneWrong": "你说错了什么（用1-2句话指出用户的问题，要具体且不伤害自尊）",
  "betterWay": "如果重来，建议下一句怎么说（给出1个具体的示例句，要符合高情商沟通原则）"
}

要求：
1. 分析要具体，不要空泛
2. 语气要友好、鼓励，不要指责
3. betterWay要给出具体的对话示例，不是原则建议
4. 如果用户做得很好，doneWrong可以说"基本没有明显问题"
`;

    const response = await client.invoke(
      [{ role: "user", content: analyzePrompt }],
      {
        temperature: 0.7,
        model: "doubao-seed-2-0-lite-260215",
      }
    );

    // 解析JSON
    try {
      const analysis = JSON.parse(response.content);
      return NextResponse.json(analysis);
    } catch (parseError) {
      console.error("Parse error:", parseError);
      // 如果解析失败，返回默认内容
      return NextResponse.json({
        doneRight: "你努力尝试沟通，这点很棒",
        doneWrong: "复盘分析遇到小问题",
        betterWay: "下次可以更耐心地倾听对方的感受",
      });
    }
  } catch (error) {
    console.error("Analyze API error:", error);
    return NextResponse.json(
      { error: "Failed to analyze conversation" },
      { status: 500 }
    );
  }
}
