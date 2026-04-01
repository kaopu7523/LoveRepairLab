"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  MessageCircle,
  User,
  BookOpen,
  LogOut,
  Trophy,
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

export default function HomeContentFixed() {
  const router = useRouter();

  // 游戏状态
  const [gamePhase, setGamePhase] = useState<GamePhase>("setup");
  const [gameResult, setGameResult] = useState<GameResult>("timeout");

  // 用户状态
  const [username, setUsername] = useState<string>("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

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

  // 预设回答
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);

  // 游戏记录保存状态
  const [showRecordSavedModal, setShowRecordSavedModal] = useState(false);
  const [showLoginPromptModal, setShowLoginPromptModal] = useState(false);
  const [recordSavedMessage, setRecordSavedMessage] = useState("");

  // 引用
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // 获取用户信息的函数
  const fetchUserInfo = () => {
    console.log('[Debug] 开始从 localStorage 获取用户信息...');
    try {
      const userId = localStorage.getItem('userId');
      const username = localStorage.getItem('username');

      console.log('[Debug] localStorage 中的用户信息:', { userId, username });

      if (userId && username) {
        console.log('[Debug] 用户已登录，设置用户名:', username);
        setUsername(username);
        setIsLoggedIn(true);
      } else {
        console.log('[Debug] 用户未登录');
        setUsername('');
        setIsLoggedIn(false);
      }
    } catch (error) {
      console.error('[Debug] 获取用户信息失败:', error);
      setUsername('');
      setIsLoggedIn(false);
    }
  };

  // 组件挂载时获取用户信息
  useEffect(() => {
    console.log('[Debug] HomeContent 组件挂载，准备获取用户信息');
    fetchUserInfo();
  }, []);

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

  // 退出登录
  const handleLogout = async () => {
    try {
      // 清除 localStorage 中的用户信息
      localStorage.removeItem('userId');
      localStorage.removeItem('username');
      
      // 调用后端退出接口
      await fetch("/api/logout", {
        method: "POST",
      });
      
      // 更新前端状态
      setUsername("");
      setIsLoggedIn(false);
    } catch (error) {
      console.error("退出登录失败:", error);
    }
  };

  // 滚动到底部
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  // 自动播放音频
  useEffect(() => {
    const audio = audioRef.current;

    if (currentAudioUrl && audio) {
      if (!audio.paused) {
        audio.pause();
        audio.currentTime = 0;
      }

      audio.src = currentAudioUrl;
      audio.play().catch((error) => {
        if (error.name !== 'AbortError') {
          console.error('播放音频失败:', error);
        }
      });

      return () => {
        if (audio && !audio.paused) {
          audio.pause();
        }
      };
    }
  }, [currentAudioUrl]);

  // 开始游戏
  const startGame = () => {
    setGamePhase("playing");
    setForgivenessScore(50);
    setConversationCount(0);
    setMessages([]);
    setCurrentAudioUrl("");
    setSuggestions([]);
  };

  // 发送消息
  const sendMessage = async (text?: string) => {
    if (conversationCount >= 10) {
      endGame("timeout");
      return;
    }

    const userInput = text || (document.getElementById("user-input") as HTMLTextAreaElement)?.value;
    if (!userInput?.trim()) return;

    const newMessages: Message[] = [
      ...messages,
      { role: "user" as const, content: userInput },
    ];
    setMessages(newMessages);
    setSuggestions([]);
    setIsLoading(true);

    const inputEl = document.getElementById("user-input") as HTMLTextAreaElement;
    if (inputEl) inputEl.value = "";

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
          conversationCount: newMessages.filter((m) => m.role === "user").length,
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
                      updated.push({ role: "assistant", content: assistantMessage });
                    }
                    return updated;
                  });
                } else if (data.type === "end") {
                  assistantMessage = data.content;
                  setCurrentAudioUrl(data.audioUri);

                  const newScore = Math.max(0, Math.min(100, forgivenessScore + (data.emotionScore || 0)));
                  setForgivenessScore(newScore);
                  const newCount = conversationCount + 1;
                  setConversationCount(newCount);

                  if (newScore >= 100) {
                    endGame("win");
                  } else if (newScore <= 5 && conversationCount >= 2) {
                    endGame("lose");
                  } else if (newCount >= 10) {
                    endGame("timeout");
                  } else {
                    getSuggestions([...newMessages, { role: "assistant", content: assistantMessage }]);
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
  };

  // 获取预设回答
  const getSuggestions = async (currentMessages?: Message[]) => {
    const msgs = currentMessages || messages;
    if (msgs.length === 0) return;

    setIsLoadingSuggestions(true);
    try {
      const scenario = scenarios.find((s) => s.id === selectedScenario);
      const reason = customReason || scenario?.reason || "";

      const response = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: msgs,
          personalityId: selectedPersonality,
          reason,
          gender,
        }),
      });

      const data = await response.json();
      if (data.suggestions && Array.isArray(data.suggestions)) {
        setSuggestions(data.suggestions);
      }
    } catch (error) {
      console.error("Failed to get suggestions:", error);
    } finally {
      setIsLoadingSuggestions(false);
    }
  };

  // 结束游戏
  const endGame = (result: GameResult) => {
    let finalResult: GameResult = result;

    const lastAssistantMessage = messages.filter((m) => m.role === "assistant").pop();
    const forgivenessKeywords = ["原谅", "原谅你", "原谅我了", "原谅你了", "接受", "接受你", "接受道歉", "不怪你了"];
    
    if (lastAssistantMessage && forgivenessKeywords.some((keyword) => lastAssistantMessage.content.includes(keyword))) {
      finalResult = "win";
    } else if (result === "timeout" || result === "win" || result === "lose") {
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

    if (forgivenessScore >= 60 && forgivenessScore < 100) {
      setHasBonusRound(true);
    } else {
      setHasBonusRound(false);
    }

    // 保存游戏记录
    saveGameRecord(finalResult);

    getAnalysis();
  };

  // 保存游戏记录
  const saveGameRecord = async (finalResult: GameResult) => {
    try {
      const userId = localStorage.getItem('userId');
      const username = localStorage.getItem('username');

      if (!userId || !username) {
        // 未登录用户，显示登录提示
        setShowLoginPromptModal(true);
        return;
      }

      // 获取场景名称
      const scenario = scenarios.find((s) => s.id === selectedScenario);
      const scenarioName = scenario?.name || "自定义场景";

      // 判断是否通关
      const isWin = finalResult === "win" || finalResult === "almost_perfect" || finalResult === "basically_forgiven";
      const resultText = isWin ? "通关" : "失败";

      // 调用保存记录接口
      const response = await fetch("/api/game-records", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": userId,
        },
        body: JSON.stringify({
          scenario: scenarioName,
          final_score: forgivenessScore,
          result: resultText,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // 保存成功，显示提示
        setRecordSavedMessage("您的游戏记录已经保存");
        setShowRecordSavedModal(true);
      } else {
        console.error("保存游戏记录失败:", data.error);
      }
    } catch (error) {
      console.error("保存游戏记录失败:", error);
    }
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
    setConversationCount(0);
    setHasBonusRound(false);
    setGamePhase("playing");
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
    setSuggestions([]);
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
    <div className="space-y-4 md:space-y-6">
      <div>
        <h2 className="text-lg md:text-2xl font-bold mb-2">选择性别</h2>
        <RadioGroup value={gender} onValueChange={(v) => setGender(v as "male" | "female")}>
          <div className="flex gap-4">
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="male" id="male" />
              <Label htmlFor="male" className="cursor-pointer text-sm md:text-base">我是男生</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="female" id="female" />
              <Label htmlFor="female" className="cursor-pointer text-sm md:text-base">我是女生</Label>
            </div>
          </div>
        </RadioGroup>
      </div>

      <div>
        <h2 className="text-lg md:text-2xl font-bold mb-2">选择伴侣人设</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-3">
          {personalities.map((p) => (
            <Card key={p.id} className={`cursor-pointer transition-colors ${selectedPersonality === p.id ? "bg-primary/10 border-primary" : "hover:bg-accent"}`} onClick={() => setSelectedPersonality(p.id)}>
              <CardContent className="p-3 md:p-4">
                <h3 className="font-semibold text-sm md:text-base mb-1">{p.name}</h3>
                <p className="text-xs text-muted-foreground">{p.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-lg md:text-2xl font-bold mb-2">选择吵架场景</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-3">
          {scenarios.map((s) => (
            <Card key={s.id} className={`cursor-pointer transition-colors ${selectedScenario === s.id ? "bg-primary/10 border-primary" : "hover:bg-accent"}`} onClick={() => setSelectedScenario(s.id)}>
              <CardContent className="p-3 md:p-4">
                <h3 className="font-semibold text-sm md:text-base mb-1">{s.name}</h3>
                <p className="text-xs text-muted-foreground">{s.reason}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-lg md:text-2xl font-bold mb-2">自定义吵架原因（可选）</h2>
        <Input placeholder="例如：没洗碗、看手机不理人..." value={customReason} onChange={(e) => setCustomReason(e.target.value)} className="text-sm md:text-base" />
      </div>

      <Button onClick={startGame} className="w-full" size="lg" disabled={!selectedPersonality || !selectedScenario}>
        <Play className="mr-2 h-4 w-4 md:h-5 md:w-5" />开始哄哄
      </Button>
    </div>
  );

  // 渲染游戏界面（微信风格）
  const renderPlaying = () => {
    const partnerAvatar = gender === "male" ? "/avatar-female.jpg" : "/avatar-male.jpg";
    const userAvatar = gender === "male" ? "/avatar-male.jpg" : "/avatar-female.jpg";

    return (
      <div className="flex flex-col h-full gap-3 md:gap-4">
        {/* 原谅值进度条 */}
        <Card>
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Heart className="h-4 w-4 md:h-5 md:w-5 text-red-500" />
                <span className="font-semibold text-sm md:text-base">原谅值</span>
              </div>
              <div className="text-xs md:text-sm text-muted-foreground">对话次数: {conversationCount}/10</div>
            </div>
            <Progress value={forgivenessScore} className="h-2 md:h-3" />
            <div className="flex justify-between mt-1 text-xs text-muted-foreground">
              <span className="text-[10px] md:text-xs">分手</span>
              <span className="font-bold text-xs md:text-sm">{forgivenessScore}</span>
              <span className="text-[10px] md:text-xs">原谅</span>
            </div>
          </CardContent>
        </Card>

        {/* 对话区域 */}
        <Card className="flex-1 overflow-hidden bg-gradient-to-b from-gray-50 to-white">
          <CardContent className="p-2 md:p-4 h-full">
            <ScrollArea className="h-full pr-2 md:pr-4" ref={scrollAreaRef}>
              <div className="space-y-3 md:space-y-4">
                {messages.length === 0 && (
                  <div className="text-center text-muted-foreground py-6 md:py-8">
                    <MessageCircle className="h-10 w-10 md:h-12 md:w-12 mx-auto mb-2 md:mb-3 opacity-50" />
                    <p className="text-sm md:text-base">开始对话吧！</p>
                    <p className="text-xs md:text-sm mt-2">{scenarios.find((s) => s.id === selectedScenario)?.reason}</p>
                  </div>
                )}

                {messages.map((msg, idx) => (
                  <div key={idx} className={`flex gap-2 md:gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                    <div className="flex-shrink-0">
                      <div className={`w-8 h-8 md:w-10 md:h-10 rounded-full overflow-hidden border-2 ${msg.role === "user" ? "border-primary" : "border-muted"}`}>
                        <img
                          src={msg.role === "user" ? userAvatar : partnerAvatar}
                          alt={msg.role === "user" ? "我" : "TA"}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>

                    <div className={`max-w-[70%] md:max-w-[70%] ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col`}>
                      <div className={`px-3 py-2 md:px-4 md:py-2.5 rounded-2xl ${
                        msg.role === "user"
                          ? "bg-green-500 text-white rounded-br-none"
                          : "bg-white border border-gray-200 text-gray-900 rounded-bl-none shadow-sm"
                      }`}>
                        <p className="text-xs md:text-sm leading-relaxed">{msg.content}</p>
                      </div>

                      {msg.audioUri && (
                        <button
                          onClick={() => {
                            if (audioRef.current) {
                              if (!audioRef.current.paused) {
                                audioRef.current.pause();
                                audioRef.current.currentTime = 0;
                              }
                              audioRef.current.src = msg.audioUri!;
                              audioRef.current.play().catch((error) => {
                                if (error.name !== 'AbortError') {
                                  console.error('播放音频失败:', error);
                                }
                              });
                            }
                          }}
                          className="mt-1 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <Volume2 className="h-3 w-3" />
                          <span className="text-xs">播放语音</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex gap-2 md:gap-3">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 md:w-10 md:h-10 rounded-full overflow-hidden border-2 border-muted">
                        <img src={partnerAvatar} alt="TA" className="w-full h-full object-cover" />
                      </div>
                    </div>
                    <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-none px-3 py-2 md:px-4 md:py-3 shadow-sm">
                      <div className="flex gap-1">
                        <div className="w-1.5 h-1.5 md:w-2 md:h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                        <div className="w-1.5 h-1.5 md:w-2 md:h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                        <div className="w-1.5 h-1.5 md:w-2 md:h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* 输入区域 */}
        <Card>
          <CardContent className="p-2 md:p-4 space-y-2 md:space-y-3">
            {suggestions.length > 0 && !isLoadingSuggestions && (
              <div className="flex flex-wrap gap-1.5 md:gap-2">
                {suggestions.map((suggestion, idx) => (
                  <Button
                    key={idx}
                    variant="outline"
                    size="sm"
                    onClick={() => sendMessage(suggestion)}
                    disabled={isLoading || conversationCount >= 10}
                    className="text-[10px] md:text-xs px-2 py-1 h-auto leading-tight"
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            )}

            {isLoadingSuggestions && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <RefreshCw className="h-3 w-3 animate-spin" />
                <span className="text-xs">正在生成建议...</span>
              </div>
            )}

            <div className="flex gap-2">
              <Textarea
                id="user-input"
                placeholder="输入你的话来哄TA..."
                className="flex-1 min-h-[50px] md:min-h-[60px] resize-none text-sm md:text-base"
                disabled={isLoading || conversationCount >= 10}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
              />
              <Button
                onClick={() => sendMessage()}
                disabled={isLoading || conversationCount >= 10}
                className="self-end"
                size="sm"
              >
                发送
              </Button>
            </div>

            {conversationCount >= 10 && (
              <p className="text-xs text-muted-foreground text-center">
                对话次数已用完
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };

  // 渲染结束界面
  const renderEnded = () => {
    const resultConfig: Record<string, any> = {
      win: { title: "恭喜你！", subtitle: "完全和好", emoji: "💕", color: "text-green-500", description: "你的高情商沟通技巧真是棒极了！" },
      almost_perfect: { title: "差一点就成功", subtitle: "完全和好未完成", emoji: "😊", color: "text-blue-500", description: "你离100分只差一点点，再补一句更走心的话就成功了！" },
      basically_forgiven: { title: "基本原谅", subtitle: "关系已修复", emoji: "🤗", color: "text-blue-400", description: "对方已经基本原谅你了，继续保持这个状态就好！" },
      willing_to_continue: { title: "愿意继续相处", subtitle: "情绪缓和", emoji: "😌", color: "text-yellow-500", description: "对方愿意继续相处，但还没真正说到对方心里。" },
      still_angry: { title: "还在生气", subtitle: "情绪仍重", emoji: "😠", color: "text-orange-500", description: "这次哄人基本失败，对方情绪还很重。" },
      relationship_crisis: { title: "分手危机", subtitle: "关系破裂", emoji: "💔", color: "text-red-500", description: "对方拒绝继续沟通，这次不太顺利。" },
      lose: { title: "分手了", subtitle: "原谅值降为0", emoji: "💔", color: "text-red-500", description: "再试一次吧，这次要注意沟通方式哦！" },
      timeout: { title: "对话结束", subtitle: "次数用完了", emoji: "😐", color: "text-gray-500", description: `原谅值: ${forgivenessScore}，继续努力！` },
    };

    const config = resultConfig[gameResult] || resultConfig.timeout;

    return (
      <div className="space-y-4 md:space-y-6">
        <div className="text-center space-y-3 md:space-y-4">
          <div className="text-4xl md:text-6xl">{config.emoji}</div>
          <div>
            <h2 className={`text-xl md:text-3xl font-bold mb-2 ${config.color}`}>{config.title}</h2>
            <p className="text-base md:text-xl text-muted-foreground">{config.subtitle}</p>
          </div>
          <div className="bg-muted rounded-lg p-3 md:p-4">
            <div className="text-xs md:text-sm text-muted-foreground mb-2">最终原谅值</div>
            <div className="flex items-center justify-center gap-2 md:gap-4">
              <Progress value={forgivenessScore} className="flex-1 max-w-[200px] md:max-w-xs" />
              <span className="text-xl md:text-2xl font-bold">{forgivenessScore}</span>
            </div>
          </div>
          <p className="text-sm md:text-base text-muted-foreground">{config.description}</p>
        </div>

        {isAnalyzing ? (
          <Card>
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <RefreshCw className="h-4 w-4 md:h-5 md:w-5 animate-spin" />
                <span className="text-sm md:text-base">正在分析对话...</span>
              </div>
            </CardContent>
          </Card>
        ) : (
          analysis && (
            <Card className="border-l-4 border-l-primary">
              <CardHeader className="pb-3 md:pb-6">
                <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                  <Lightbulb className="h-4 w-4 md:h-5 md:w-5 text-yellow-500" />
                  本局复盘
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 md:space-y-4">
                <div className="flex gap-2 md:gap-3">
                  <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5 text-green-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-green-700 dark:text-green-400 text-sm md:text-base">你做对了什么</div>
                    <p className="text-xs md:text-sm text-muted-foreground">{analysis.doneRight}</p>
                  </div>
                </div>
                <div className="flex gap-2 md:gap-3">
                  <XCircle className="h-4 w-4 md:h-5 md:w-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-red-700 dark:text-red-400 text-sm md:text-base">你说错了什么</div>
                    <p className="text-xs md:text-sm text-muted-foreground">{analysis.doneWrong}</p>
                  </div>
                </div>
                <div className="flex gap-2 md:gap-3">
                  <AlertCircle className="h-4 w-4 md:h-5 md:w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-blue-700 dark:text-blue-400 text-sm md:text-base">更好的说法</div>
                    <p className="text-xs md:text-sm text-muted-foreground">{analysis.betterWay}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        )}

        <div className="flex flex-col gap-2 md:gap-3">
          {hasBonusRound && (
            <Button onClick={useBonusRound} className="w-full" size="lg">
              <Play className="mr-2 h-4 w-4 md:h-5 md:w-5" />使用补救回合（最后1次机会）
            </Button>
          )}

          <div className="flex gap-2 md:gap-3">
            <Button onClick={resetGame} variant="outline" className="flex-1 text-sm md:text-base">
              <RotateCcw className="mr-2 h-3 w-3 md:h-4 md:w-4" />再玩一次
            </Button>
            <Button onClick={shareGame} className="flex-1 text-sm md:text-base">
              <Share2 className="mr-2 h-3 w-3 md:h-4 md:w-4" />分享给朋友
            </Button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-blue-900/20 p-2 md:p-4">
      <div className="max-w-2xl mx-auto w-full">
        {/* 顶部导航栏 */}
        <Card className="mb-4 md:mb-6 bg-white/80 backdrop-blur-sm border-primary/20">
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 md:gap-3">
                <Heart className="h-5 w-5 md:h-6 md:w-6 text-pink-500" />
                <div>
                  <h1 className="text-lg md:text-xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
                    哄哄模拟器
                  </h1>
                  <p className="text-[10px] md:text-xs text-muted-foreground hidden sm:block">练习高情商沟通</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" asChild className="hidden sm:flex">
                  <Link href="/blog" className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4" />
                    <span className="text-xs md:text-sm">恋爱攻略</span>
                  </Link>
                </Button>
                
                <Button variant="ghost" size="sm" asChild className="hidden sm:flex">
                  <Link href="/leaderboard" className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-yellow-500" />
                    <span className="text-xs md:text-sm">排行榜</span>
                  </Link>
                </Button>

                <div className="flex gap-1 sm:hidden">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/blog">
                      <BookOpen className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/leaderboard">
                      <Trophy className="h-4 w-4 text-yellow-500" />
                    </Link>
                  </Button>
                </div>

                <div className="w-px h-6 bg-border mx-1" />

                {isLoggedIn ? (
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" asChild className="text-xs md:text-sm">
                      <Link href="/profile" className="flex items-center gap-1">
                        <User className="h-3 w-3 md:h-4 md:w-4" />
                        <span className="hidden sm:inline">个人中心</span>
                      </Link>
                    </Button>
                    <div className="hidden sm:flex items-center gap-2 px-2 py-1 bg-primary/10 rounded-md">
                      <span className="text-xs font-medium text-primary">
                        {username}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleLogout}
                      className="text-xs md:text-sm text-muted-foreground hover:text-foreground"
                    >
                      <LogOut className="h-3 w-3 md:h-4 md:w-4" />
                      <span className="hidden sm:inline ml-1">退出</span>
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" asChild className="text-xs md:text-sm">
                      <Link href="/login" className="flex items-center gap-1">
                        <User className="h-3 w-3 md:h-4 md:w-4" />
                        <span>登录</span>
                      </Link>
                    </Button>
                    <Button variant="default" size="sm" asChild className="text-xs md:text-sm">
                      <Link href="/register" className="flex items-center gap-1">
                        <span>注册</span>
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 主内容区 */}
        <Card className="min-h-[500px] md:min-h-[600px]">
          <CardHeader className="pb-3 md:pb-6">
            <CardTitle className="text-lg md:text-xl">
              {gamePhase === "setup" && "游戏设置"}
              {gamePhase === "playing" && "正在对话"}
              {gamePhase === "ended" && "游戏结束"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 md:p-6">
            {gamePhase === "setup" && renderSetup()}
            {gamePhase === "playing" && renderPlaying()}
            {gamePhase === "ended" && renderEnded()}
          </CardContent>
        </Card>

        <audio ref={audioRef} />

        {/* 游戏记录保存成功弹窗 */}
        {showRecordSavedModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <Card className="max-w-sm w-full">
              <CardContent className="p-6 text-center">
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">保存成功</h3>
                <p className="text-muted-foreground mb-4">{recordSavedMessage}</p>
                <Button onClick={() => setShowRecordSavedModal(false)} className="w-full">
                  确定
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* 登录提示弹窗 */}
        {showLoginPromptModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <Card className="max-w-sm w-full">
              <CardContent className="p-6 text-center">
                <User className="h-12 w-12 text-primary mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">需要登录</h3>
                <p className="text-muted-foreground mb-4">登录后可保存你的游戏记录</p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowLoginPromptModal(false)}
                    className="flex-1"
                  >
                    取消
                  </Button>
                  <Button
                    onClick={() => {
                      setShowLoginPromptModal(false);
                      window.location.href = "/login";
                    }}
                    className="flex-1"
                  >
                    去登录
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
