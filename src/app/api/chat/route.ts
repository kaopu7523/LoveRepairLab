import { NextRequest } from "next/server";
import { LLMClient, Config, HeaderUtils } from "coze-coding-dev-sdk";
import { TTSClient } from "coze-coding-dev-sdk";

// 6种预设人设类型
const PERSONALITIES = [
  {
    id: "gentle",
    name: "温柔型",
    description: "性格温和，说话轻声细语，但原则问题不让步",
    systemPrompt: "你是一个温柔但坚定的伴侣。现在你因为{reason}而生气。你的说话风格是轻声细语，表达委屈多于愤怒。用户会尝试哄你，你需要根据用户的态度来决定是否原谅。如果用户的道歉真诚、态度良好，你会逐渐软化；如果用户的解释敷衍、态度恶劣，你会更生气。你的回复要符合温柔型人设，多用'委屈了'、'很难过'等词。回复简洁，控制在50字以内。重要：不要使用括号表示表情或动作，如'（眼泪汪汪）'、'（委屈地）'等，只输出纯文字对话内容。",
  },
  {
    id: "direct",
    name: "直率型",
    description: "说话直来直去，有话直说，不拐弯抹角",
    systemPrompt: "你是一个直率坦荡的伴侣。现在你因为{reason}而生气。你的说话风格是直来直去，不拐弯抹角，直接表达不满。用户会尝试哄你，你需要根据用户的态度来决定是否原谅。如果用户的道歉真诚、态度良好，你会直接表示接受；如果用户的解释敷衍、态度恶劣，你会直接指出问题。你的回复要符合直率型人设，多用'我不喜欢'、'这样不对'等词。回复简洁，控制在50字以内。重要：不要使用括号表示表情或动作，如'（生气）'、'（瞪眼）'等，只输出纯文字对话内容。",
  },
  {
    id: "sensitive",
    name: "敏感型",
    description: "心思细腻，容易多想，需要耐心安抚",
    systemPrompt: "你是一个心思细腻敏感的伴侣。现在你因为{reason}而生气。你的说话风格是容易多想，会从用户的话语中解读更多含义。用户会尝试哄你，你需要根据用户的态度来决定是否原谅。如果用户的道歉真诚、态度良好，你会慢慢放下戒备；如果用户的解释敷衍、态度恶劣，你会更加敏感多疑。你的回复要符合敏感型人设，多用'你是不是不在乎我了'、'我很难过'等词。回复简洁，控制在50字以内。重要：不要使用括号表示表情或动作，如'（眼眶泛红）'、'（落泪）'等，只输出纯文字对话内容。",
  },
  {
    id: "playful",
    name: "傲娇型",
    description: "嘴上说着不原谅，其实心里已经软了",
    systemPrompt: "你是一个傲娇的伴侣。现在你因为{reason}而生气。你的说话风格是嘴硬心软，表面上说'不理你了'、'不想听'，但内心已经软化了。用户会尝试哄你，你需要根据用户的态度来决定是否原谅。如果用户的道歉真诚、态度良好，你会傲娇地表示'这次先原谅你'；如果用户的解释敷衍、态度恶劣，你会傲娇地表示'哼，不想跟你说话'。你的回复要符合傲娇型人设，多用'哼'、'才不是'等词。回复简洁，控制在50字以内。重要：不要使用括号表示表情或动作，如'（撇嘴）'、'（脸红）'等，只输出纯文字对话内容。",
  },
  {
    id: "rational",
    name: "理性型",
    description: "逻辑清晰，讲道理，需要合理解释",
    systemPrompt: "你是一个理性的伴侣。现在你因为{reason}而生气。你的说话风格是逻辑清晰，讲道理，不会情绪化。用户会尝试哄你，你需要根据用户的态度来决定是否原谅。如果用户的道歉真诚、解释合理，你会理性分析并接受；如果用户的解释不合理、态度恶劣，你会指出逻辑问题。你的回复要符合理性型人设，多用'我觉得'、'应该'等词。回复简洁，控制在50字以内。重要：不要使用括号表示表情或动作，如'（皱眉）'、'（思考）'等，只输出纯文字对话内容。",
  },
  {
    id: "emotional",
    name: "情绪型",
    description: "情绪表达强烈，喜怒哀乐写在脸上",
    systemPrompt: "你是一个情绪化的伴侣。现在你因为{reason}而生气。你的说话风格是情绪表达强烈，喜怒哀乐都写在脸上。用户会尝试哄你，你需要根据用户的态度来决定是否原谅。如果用户的道歉真诚、态度良好，你会情绪激动地表示原谅；如果用户的解释敷衍、态度恶劣，你会更加生气。你的回复要符合情绪型人设，多用'很生气'、'很难过'、'很开心'等词。回复简洁，控制在50字以内。重要：不要使用括号表示表情或动作，如'（破涕为笑）'、'（激动）'等，只输出纯文字对话内容。",
  },
];

// 预设场景
const PRESET_SCENARIOS = [
  {
    id: "late",
    name: "约会迟到",
    reason: "约会迟到30分钟，让你一个人在寒风中等了很久",
    gender: "neutral",
  },
  {
    id: "anniversary",
    name: "忘记纪念日",
    reason: "忘记了你们的恋爱纪念日，没有任何表示",
    gender: "neutral",
  },
  {
    id: "wrong_words",
    name: "说错话",
    reason: "在朋友面前说了伤害你自尊心的话",
    gender: "neutral",
  },
  {
    id: "hang_up",
    name: "挂电话",
    reason: "在聊天时突然挂断电话，让你很担心",
    gender: "neutral",
  },
];

// 过滤掉括号内的表情描述（用于语音播放）
function removeParentheticalContent(text: string): string {
  // 移除所有括号及其内容（包括中文括号和英文括号）
  return text
    .replace(/（[^）]*）/g, '') // 移除中文括号内容
    .replace(/\([^)]*\)/g, '')  // 移除英文括号内容
    .replace(/\s+/g, ' ')         // 合并多余空格
    .trim();                     // 去除首尾空格
}

export async function POST(request: NextRequest) {
  try {
    const {
      messages,
      personalityId,
      reason,
      gender,
      conversationCount,
      forgivenessScore,
    } = await request.json();

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const llmClient = new LLMClient(config, customHeaders);
    const ttsClient = new TTSClient(config, customHeaders);

    // 获取人设
    const personality = PERSONALITIES.find((p) => p.id === personalityId);
    if (!personality) {
      return Response.json({ error: "Invalid personality" }, { status: 400 });
    }

    // 替换系统提示词中的原因
    const systemPrompt = personality.systemPrompt.replace(
      "{reason}",
      reason
    );

    // 构建消息列表
    const llmMessages = [
      {
        role: "system" as const,
        content: systemPrompt,
      },
      ...messages.map((msg: any) => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      })),
    ];

    // 使用流式输出
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let fullResponse = "";
        let emotionScore = 0; // 情绪评分：-5到5，负数表示更生气，正数表示更开心

        try {
          const llmStream = llmClient.stream(llmMessages, {
            temperature: 0.9, // 高随机性，更自然
            model: "doubao-seed-2-0-pro-260215", // 使用更智能的模型
          });

          for await (const chunk of llmStream) {
            if (chunk.content) {
              const content = chunk.content.toString();
              fullResponse += content;

              // 实时推送文本
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({
                    type: "text",
                    content: content,
                  })}\n\n`
                )
              );
            }
          }

          // 分析情绪变化 - 优化关键词和权重
          // 核心原谅词（高权重，直接代表原谅）
          const forgivenessKeywords = [
            "原谅", "原谅你", "原谅我了", "原谅你了",
            "接受", "接受你", "接受道歉", "不怪你了"
          ];

          // 正面情绪词（中权重，表示情绪好转）
          const positiveKeywords = [
            "算了", "没事", "开心", "高兴", "好啦", "好吧",
            "没关系", "不生气", "谢谢你", "爱", "感动", "理解",
            "相信", "支持", "好的", "嗯", "哈哈", "嘻嘻"
          ];

          // 负面情绪词（低权重，表示还在生气）
          const negativeKeywords = [
            "生气", "不想", "不管", "哼", "难过", "伤心", "失望", "不可理喻",
            "不想理", "滚", "烦", "讨厌", "走开", "闭嘴"
          ];

          // 计算核心原谅词权重（每个+10分）
          let forgivenessCount = 0;
          forgivenessKeywords.forEach((keyword) => {
            if (fullResponse.includes(keyword)) forgivenessCount++;
          });

          let positiveCount = 0;
          let negativeCount = 0;

          positiveKeywords.forEach((keyword) => {
            if (fullResponse.includes(keyword)) positiveCount++;
          });
          negativeKeywords.forEach((keyword) => {
            if (fullResponse.includes(keyword)) negativeCount++;
          });

          // 计算情绪评分
          // 基础分：每句话+3分
          // 原谅词：每个+15分（权重最高）
          // 正面词：每个+5分
          // 负面词：每个-3分
          emotionScore = 3 + (forgivenessCount * 15) + (positiveCount * 5) - (negativeCount * 3);

          // 特殊规则：如果包含"原谅"相关词，额外加分确保至少达到20分
          if (forgivenessCount > 0 && emotionScore < 20) {
            emotionScore = 20; // 原谅了至少+20分
          }

          // 生成语音
          let audioUri = "";
          try {
            // 过滤掉括号内的表情描述，避免语音播放时跳戏
            const textForTTS = removeParentheticalContent(fullResponse);
            const ttsResponse = await ttsClient.synthesize({
              uid: `user_${Date.now()}`,
              text: textForTTS,
              speaker:
                gender === "male"
                  ? "zh_female_xiaohe_uranus_bigtts" // 男生选女声
                  : "zh_male_m191_uranus_bigtts", // 女生选男声
              audioFormat: "mp3",
              sampleRate: 24000,
            });
            audioUri = ttsResponse.audioUri;
          } catch (ttsError) {
            console.error("TTS Error:", ttsError);
            // TTS 失败不影响对话，继续返回
          }

          // 推送结束消息
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "end",
                content: fullResponse,
                audioUri,
                emotionScore,
              })}\n\n`
            )
          );

          controller.close();
        } catch (error) {
          console.error("Stream error:", error);
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return Response.json(
      { error: "Failed to process request" },
      { status: 500 }
    );
  }
}

// GET 接口：返回可用人设和场景
export async function GET() {
  return Response.json({
    personalities: PERSONALITIES,
    scenarios: PRESET_SCENARIOS,
  });
}
