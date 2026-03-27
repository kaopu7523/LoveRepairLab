"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Heart,
  Volume2,
  Share2,
  RotateCcw,
  Play,
  Lightbulb,
  AlertCircle,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from "lucide-react";

// 类型定义
type GamePhase = "setup" | "playing" | "ended";
type GameResult =
  | "win"
  | "lose"
  | "timeout"
  | "relationship_crisis"
  | "still_angry"
  | "willing_to_continue"
  | "basically_forgiven"
  | "almost_perfect";

interface Message {
  role: "user" | "assistant";
  content: string;
  audioUri?: string;
}

interface Personality {
  id: string;
  name: string;
  description: string;
}

interface Scenario {
  id: string;
  name: string;
  reason: string;
  gender: string;
}

export default function Home() {
  // 游戏状态
  const [gamePhase, setGamePhase] = useState<GamePhase>("setup");
  const [gameResult, setGameResult] = useState<GameResult>("timeout");

  // 用户设置
  const [gender, setGender] = useState<"male" | "female">("male");
  const [selectedPersonality, setSelectedPersonality] = useState<string>("");
  const [selectedScenario, setSelectedScenario] = useState<string>("");
  const [customReason, setCustomReason] = useState<string>("");

  // 游戏数据
  const [personalities, setPersonalities] = useState<Personality[]>([]);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [forgivenessScore, setForgivenessScore] = useState<number>(0);
  const [conversationCount, setConversationCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [currentAudioUrl, setCurrentAudioUrl] = useState<string>("");

  // 复盘分析
  const [analysis, setAnalysis] = useState<{
    doneRight: string;
    doneWrong: string;
    betterWay: string;
  } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // 补救回合
  const [hasBonusRound, setHasBonusRound] = useState(false);

  // 引用
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // 加载人设和场景
  useEffect(() => {
    fetch("/api/chat")
      .then((res) => res.json())
      .then((data) => {
        setPersonalities(data.personalities || []);
        setScenarios(data.scenarios || []);
        // 默认选择第一个
        if (data.personalities && data.personalities.length > 0) {
          setSelectedPersonality(data.personalities[0].id);
        }
        if (data.scenarios && data.scenarios.length > 0) {
          setSelectedScenario(data.scenarios[0].id);
        }
      })
      .catch(console.error);
  }, []);

  // 滚动到底部
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  // 自动播放音频
  useEffect(() => {
    if (currentAudioUrl && audioRef.current) {
      audioRef.current.src = currentAudioUrl;
      audioRef.current.play().catch(console.error);
    }
  }, [currentAudioUrl]);

  // 开始游戏
  const startGame = () => {
    setGamePhase("playing");
    setForgivenessScore(50); // 初始值改为50，有缓冲空间
    setConversationCount(0);
    setMessages([]);
    setCurrentAudioUrl("");
  };

  // 发送消息
  const sendMessage = async () => {
    if (conversationCount >= 10) {
      endGame("timeout");
      return;
    }

    const userMessage = messages.find((m) => m.role === "user" && !m.content);
    if (!userMessage) {
      // 添加用户消息
      const userInput = (
        document.getElementById("user-input") as HTMLTextAreaElement
      ).value;
      if (!userInput.trim()) return;

      const newMessages: Message[] = [
        ...messages,
        { role: "user" as const, content: userInput },
      ];
      setMessages(newMessages);
      setIsLoading(true);

      // 清空输入框
      (document.getElementById("user-input") as HTMLTextAreaElement).value = "";

      // 发送到后端
      const scenario = scenarios.find((s) => s.id === selectedScenario);
      const reason = customReason || scenario?.reason || "";

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: newMessages,
            personalityId: selectedPersonality,
            reason,
            gender,
            conversationCount: newMessages.filter((m) => m.role === "user")
              .length,
            forgivenessScore,
          }),
        });

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let assistantMessage = "";

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const text = decoder.decode(value);
            const lines = text.split("\n\n");

            for (const line of lines) {
              if (line.startsWith("data: ")) {
                try {
                  const data = JSON.parse(line.slice(6));
                  if (data.type === "text") {
                    assistantMessage += data.content;
                    setMessages((prev) => {
                      const updated = [...prev];
                      const last = updated[updated.length - 1];
                      if (last.role === "assistant") {
                        last.content = assistantMessage;
                      } else {
                        updated.push({
                          role: "assistant",
                          content: assistantMessage,
                        });
                      }
                      return updated;
                    });
                  } else if (data.type === "end") {
                    assistantMessage = data.content;
                    setCurrentAudioUrl(data.audioUri);

                    // 更新原谅值
                    const newScore = Math.max(
                      0,
                      Math.min(
                        100,
                        forgivenessScore + (data.emotionScore || 0)
                      )
                    );
                    setForgivenessScore(newScore);
                    const newCount = conversationCount + 1;
                    setConversationCount(newCount);

                    // 检查游戏结束条件
                    if (newScore >= 100) {
                      endGame("win");
                    } else if (newScore <= 5 && conversationCount >= 2) {
                      // 只有对话至少2次且原谅值降为5以下才分手
                      endGame("lose");
                    } else if (newCount >= 10) {
                      // 对话次数用完
                      endGame("timeout");
                    }

                    setMessages((prev) => {
                      const updated = [...prev];
                      const last = updated[updated.length - 1];
                      if (last.role === "assistant") {
                        last.content = data.content;
                        last.audioUri = data.audioUri;
                      }
                      return updated;
                    });
                  }
                } catch (e) {
                  console.error("Parse error:", e);
                }
              }
            }
          }
        }
      } catch (error) {
        console.error("Send message error:", error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  // 结束游戏
  const endGame = (result: GameResult) => {
    // 根据原谅值决定最终结果
    let finalResult: GameResult = result;

    if (result === "timeout" || result === "win" || result === "lose") {
      // 根据分数划分阶段性状态
      if (forgivenessScore >= 100) {
        finalResult = "win";
      } else if (forgivenessScore >= 81) {
        finalResult = "almost_perfect";
      } else if (forgivenessScore >= 61) {
        finalResult = "basically_forgiven";
      } else if (forgivenessScore >= 41) {
        finalResult = "willing_to_continue";
      } else if (forgivenessScore >= 21) {
        finalResult = "still_angry";
      } else {
        finalResult = "relationship_crisis";
      }
    }

    setGamePhase("ended");
    setGameResult(finalResult);

    // 如果分数超过60分，给予补救回合机会
    if (forgivenessScore >= 60 && forgivenessScore < 100) {
      setHasBonusRound(true);
    } else {
      setHasBonusRound(false);
    }

    // 自动获取复盘分析
    getAnalysis();
  };

  // 获取复盘分析
  const getAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages,
          forgivenessScore,
          personalityId: selectedPersonality,
        }),
      });
      const data = await response.json();
      setAnalysis(data);
    } catch (error) {
      console.error("Failed to get analysis:", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 补救回合
  const useBonusRound = () => {
    setConversationCount(0); // 重置对话次数
    setHasBonusRound(false); // 消耗补救机会
    setGamePhase("playing"); // 返回游戏
  };

  // 重置游戏
  const resetGame = () => {
    setGamePhase("setup");
    setForgivenessScore(0);
    setConversationCount(0);
    setMessages([]);
    setCurrentAudioUrl("");
    setAnalysis(null);
    setHasBonusRound(false);
  };

  // 分享游戏
  const shareGame = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      alert("链接已复制到剪贴板！");
    });
  };

  // 渲染设置界面
  const renderSetup = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">选择性别</h2>
        <RadioGroup
          value={gender}
          onValueChange={(v) => setGender(v as "male" | "female")}
        >
          <div className="flex gap-4">
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="male" id="male" />
              <Label htmlFor="male" className="cursor-pointer">
                我是男生
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="female" id="female" />
              <Label htmlFor="female" className="cursor-pointer">
                我是女生
              </Label>
            </div>
          </div>
        </RadioGroup>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-2">选择伴侣人设</h2>
        <div className="grid grid-cols-2 gap-3">
          {personalities.map((p) => (
            <Card
              key={p.id}
              className={`cursor-pointer transition-colors ${
                selectedPersonality === p.id
                  ? "bg-primary/10 border-primary"
                  : "hover:bg-accent"
              }`}
              onClick={() => setSelectedPersonality(p.id)}
            >
              <CardContent className="p-4">
                <h3 className="font-semibold mb-1">{p.name}</h3>
                <p className="text-xs text-muted-foreground">
                  {p.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-2">选择吵架场景</h2>
        <div className="grid grid-cols-2 gap-3">
          {scenarios.map((s) => (
            <Card
              key={s.id}
              className={`cursor-pointer transition-colors ${
                selectedScenario === s.id
                  ? "bg-primary/10 border-primary"
                  : "hover:bg-accent"
              }`}
              onClick={() => setSelectedScenario(s.id)}
            >
              <CardContent className="p-4">
                <h3 className="font-semibold mb-1">{s.name}</h3>
                <p className="text-xs text-muted-foreground">{s.reason}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-2">自定义吵架原因（可选）</h2>
        <Input
          placeholder="例如：没洗碗、看手机不理人..."
          value={customReason}
          onChange={(e) => setCustomReason(e.target.value)}
        />
      </div>

      <Button
        onClick={startGame}
        className="w-full"
        size="lg"
        disabled={!selectedPersonality || !selectedScenario}
      >
        <Play className="mr-2 h-5 w-5" />
        开始哄哄
      </Button>
    </div>
  );

  // 渲染游戏界面
  const renderPlaying = () => (
    <div className="flex flex-col h-full gap-4">
      {/* 原谅值进度条 */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-red-500" />
              <span className="font-semibold">原谅值</span>
            </div>
            <div className="text-sm text-muted-foreground">
              对话次数: {conversationCount}/10
            </div>
          </div>
          <Progress value={forgivenessScore} className="h-3" />
          <div className="flex justify-between mt-1 text-xs text-muted-foreground">
            <span>分手</span>
            <span className="font-bold">{forgivenessScore}</span>
            <span>原谅</span>
          </div>
        </CardContent>
      </Card>

      {/* 对话区域 */}
      <Card className="flex-1 overflow-hidden">
        <CardContent className="p-4 h-full">
          <ScrollArea className="h-full pr-4" ref={scrollAreaRef}>
            <div className="space-y-4">
              {messages.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                  <p>开始对话吧！</p>
                  <p className="text-sm mt-2">
                    {scenarios.find((s) => s.id === selectedScenario)?.reason}
                  </p>
                </div>
              )}
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-accent"
                    }`}
                  >
                    <p className="text-sm">{msg.content}</p>
                    {msg.audioUri && (
                      <button
                        onClick={() => {
                          if (audioRef.current) {
                            audioRef.current.src = msg.audioUri!;
                            audioRef.current.play();
                          }
                        }}
                        className="mt-2 flex items-center gap-1 text-xs opacity-70 hover:opacity-100"
                      >
                        <Volume2 className="h-3 w-3" />
                        播放语音
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-accent rounded-lg p-3">
                    <p className="text-sm text-muted-foreground">对方正在输入...</p>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* 输入区域 */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-2">
            <Textarea
              id="user-input"
              placeholder="输入你的话来哄TA..."
              className="flex-1 min-h-[60px] resize-none"
              disabled={isLoading || conversationCount >= 10}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />
            <Button
              onClick={sendMessage}
              disabled={isLoading || conversationCount >= 10}
              className="self-end"
            >
              发送
            </Button>
          </div>
          {conversationCount >= 10 && (
            <p className="text-xs text-muted-foreground mt-2">
              对话次数已用完
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );

  // 渲染结束界面
  const renderEnded = () => {
    // 阶段性关系状态配置
    const resultConfig = {
      win: {
        title: "恭喜你！",
        subtitle: "完全和好",
        emoji: "💕",
        color: "text-green-500",
        description: "你的高情商沟通技巧真是棒极了！",
      },
      almost_perfect: {
        title: "差一点就成功",
        subtitle: "完全和好未完成",
        emoji: "😊",
        color: "text-blue-500",
        description:
          "你离100分只差一点点，再补一句更走心的话就成功了！",
      },
      basically_forgiven: {
        title: "基本原谅",
        subtitle: "关系已修复",
        emoji: "🤗",
        color: "text-blue-400",
        description: "对方已经基本原谅你了，继续保持这个状态就好！",
      },
      willing_to_continue: {
        title: "愿意继续相处",
        subtitle: "情绪缓和",
        emoji: "😌",
        color: "text-yellow-500",
        description: "对方愿意继续相处，但还没真正说到对方心里。",
      },
      still_angry: {
        title: "还在生气",
        subtitle: "情绪仍重",
        emoji: "😠",
        color: "text-orange-500",
        description: "这次哄人基本失败，对方情绪还很重。",
      },
      relationship_crisis: {
        title: "分手危机",
        subtitle: "关系破裂",
        emoji: "💔",
        color: "text-red-500",
        description: "对方拒绝继续沟通，这次不太顺利。",
      },
      lose: {
        title: "分手了",
        subtitle: "原谅值降为0",
        emoji: "💔",
        color: "text-red-500",
        description: "再试一次吧，这次要注意沟通方式哦！",
      },
      timeout: {
        title: "对话结束",
        subtitle: "次数用完了",
        emoji: "😐",
        color: "text-gray-500",
        description: `原谅值: ${forgivenessScore}，继续努力！`,
      },
    };

    const config = resultConfig[gameResult] || resultConfig.timeout;

    return (
      <div className="space-y-6">
        {/* 结果展示 */}
        <div className="text-center space-y-4">
          <div className="text-6xl">{config.emoji}</div>
          <div>
            <h2 className={`text-3xl font-bold mb-2 ${config.color}`}>
              {config.title}
            </h2>
            <p className="text-xl text-muted-foreground">{config.subtitle}</p>
          </div>
          <div className="bg-muted rounded-lg p-4">
            <div className="text-sm text-muted-foreground mb-2">最终原谅值</div>
            <div className="flex items-center justify-center gap-4">
              <Progress value={forgivenessScore} className="flex-1 max-w-xs" />
              <span className="text-2xl font-bold">{forgivenessScore}</span>
            </div>
          </div>
          <p className="text-muted-foreground">{config.description}</p>
        </div>

        {/* 复盘卡片 */}
        {isAnalyzing ? (
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <RefreshCw className="h-5 w-5 animate-spin" />
                <span>正在分析对话...</span>
              </div>
            </CardContent>
          </Card>
        ) : (
          analysis && (
            <Card className="border-l-4 border-l-primary">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-yellow-500" />
                  本局复盘
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-green-700 dark:text-green-400">
                      你做对了什么
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {analysis.doneRight}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <XCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-red-700 dark:text-red-400">
                      你说错了什么
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {analysis.doneWrong}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <AlertCircle className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-blue-700 dark:text-blue-400">
                      更好的说法
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {analysis.betterWay}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        )}

        {/* 操作按钮 */}
        <div className="flex flex-col gap-3">
          {hasBonusRound && (
            <Button onClick={useBonusRound} className="w-full" size="lg">
              <Play className="mr-2 h-5 w-5" />
              使用补救回合（最后1次机会）
            </Button>
          )}

          <div className="flex gap-3">
            <Button onClick={resetGame} variant="outline" className="flex-1">
              <RotateCcw className="mr-2 h-4 w-4" />
              再玩一次
            </Button>
            <Button onClick={shareGame} className="flex-1">
              <Share2 className="mr-2 h-4 w-4" />
              分享给朋友
            </Button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-blue-900/20 p-4">
      <div className="max-w-2xl mx-auto">
        {/* 头部 */}
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
            哄哄模拟器
          </h1>
          <p className="text-muted-foreground mt-2">
            在虚拟环境中练习高情商沟通
          </p>
        </div>

        {/* 主内容区 */}
        <Card className="min-h-[600px]">
          <CardHeader>
            <CardTitle>
              {gamePhase === "setup" && "游戏设置"}
              {gamePhase === "playing" && "正在对话"}
              {gamePhase === "ended" && "游戏结束"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {gamePhase === "setup" && renderSetup()}
            {gamePhase === "playing" && renderPlaying()}
            {gamePhase === "ended" && renderEnded()}
          </CardContent>
        </Card>

        {/* 音频播放器（隐藏） */}
        <audio ref={audioRef} />
      </div>
    </div>
  );
}
