import { NextRequest, NextResponse } from "next/server";
import { LLMClient, Config, HeaderUtils } from "coze-coding-dev-sdk";

export async function POST(request: NextRequest) {
  try {
    const { messages, personalityId, reason, gender } = await request.json();

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    // 构建对话历史
    const conversationHistory = messages
      .map((m: any) => `${m.role === "user" ? "我" : "TA"}：${m.content}`)
      .join("\n");

    const prompt = `
当前场景：${reason}
对方性格：${personalityId}
对方性别：${gender === "male" ? "男" : "女"}

对话历史：
${conversationHistory}

请生成3个适合我用来"哄人"的回答选项，以JSON格式返回（不要有任何其他文字）：
[
  "选项1（直接道歉，表达歉意）",
  "选项2（提出补偿，给出行动）",
  "选项3（关心对方，表达关心）"
]

要求：
1. 每个选项都要具体、真实，符合恋爱对话的口吻
2. 选项之间要有明显区别，不要重复
3. 长度控制在10-30字之间
4. 要高情商，能缓解矛盾
5. 不要过于正式，要自然、亲切
`;

    const response = await client.invoke(
      [{ role: "user", content: prompt }],
      {
        temperature: 0.8,
        model: "doubao-seed-2-0-lite-260215",
      }
    );

    try {
      const suggestions = JSON.parse(response.content);
      return NextResponse.json({ suggestions });
    } catch (parseError) {
      console.error("Parse error:", parseError);
      // 返回默认选项
      return NextResponse.json({
        suggestions: [
          "对不起，我知道错了",
          "今晚我请你吃饭赔罪",
          "别生气了，我给你揉揉手",
        ],
      });
    }
  } catch (error) {
    console.error("Suggestions API error:", error);
    return NextResponse.json(
      { error: "Failed to get suggestions" },
      { status: 500 }
    );
  }
}
