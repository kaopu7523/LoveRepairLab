"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ArrowLeft,
  User,
  Trophy,
  Calendar,
  TrendingUp,
  RefreshCw,
} from "lucide-react";

interface GameRecord {
  id: number;
  user_id: number;
  scenario: string;
  final_score: number;
  result: string;
  played_at: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [username, setUsername] = useState<string>("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 获取用户信息和游戏记录
  useEffect(() => {
    const userId = localStorage.getItem('userId');
    const username = localStorage.getItem('username');

    if (!userId || !username) {
      // 未登录，跳转到登录页面
      window.location.href = "/login";
      return;
    }

    setUsername(username);
    setIsLoggedIn(true);

    // 获取游戏记录
    fetchGameRecords(userId);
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
      
      // 跳转到首页
      window.location.href = "/";
    } catch (error) {
      console.error("退出登录失败:", error);
    }
  };

  // 获取游戏记录
  const fetchGameRecords = async (userId: string) => {
    try {
      const response = await fetch("/api/game-records/list", {
        headers: {
          "x-user-id": userId,
        },
      });

      const data = await response.json();

      if (data.success) {
        setRecords(data.records || []);
      } else {
        console.error("获取游戏记录失败:", data.error);
      }
    } catch (error) {
      console.error("获取游戏记录失败:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // 计算统计数据
  const totalGames = records.length;
  const winCount = records.filter((r) => r.result === "通关").length;
  const avgScore =
    totalGames > 0
      ? Math.round(records.reduce((sum, r) => sum + r.final_score, 0) / totalGames)
      : 0;
  const winRate = totalGames > 0 ? Math.round((winCount / totalGames) * 100) : 0;

  // 格式化日期
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-blue-900/20 p-2 md:p-4">
      <div className="max-w-4xl mx-auto w-full">
        {/* 顶部导航栏 */}
        <Card className="mb-4 md:mb-6 bg-white/80 backdrop-blur-sm border-primary/20">
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 md:gap-3">
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/" className="flex items-center gap-2">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">返回首页</span>
                  </Link>
                </Button>
                <div className="flex items-center gap-2">
                  <User className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                  <h1 className="text-lg md:text-xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
                    个人中心
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={handleLogout} className="text-xs md:text-sm">
                  退出登录
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 用户信息卡片 */}
        <Card className="mb-4 md:mb-6">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center text-white text-2xl md:text-3xl font-bold">
                {username.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-xl md:text-2xl font-bold">{username}</h2>
                <p className="text-muted-foreground">玩家</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 统计数据卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 md:mb-6">
          <Card>
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-3">
                <Trophy className="h-8 w-8 md:h-10 md:w-10 text-yellow-500" />
                <div>
                  <div className="text-2xl md:text-3xl font-bold">{totalGames}</div>
                  <div className="text-xs md:text-sm text-muted-foreground">总游戏次数</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-3">
                <TrendingUp className="h-8 w-8 md:h-10 md:w-10 text-green-500" />
                <div>
                  <div className="text-2xl md:text-3xl font-bold">{winRate}%</div>
                  <div className="text-xs md:text-sm text-muted-foreground">通关率</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 md:p-6">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 md:h-10 md:w-10 rounded-full bg-pink-500 flex items-center justify-center text-white font-bold">
                  {avgScore}
                </div>
                <div>
                  <div className="text-2xl md:text-3xl font-bold">{avgScore}</div>
                  <div className="text-xs md:text-sm text-muted-foreground">平均好感度</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 游戏记录列表 */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3 md:pb-6">
            <CardTitle className="text-lg md:text-xl flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              游戏记录
            </CardTitle>
            {isLoading && (
              <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />
            )}
          </CardHeader>
          <CardContent className="p-3 md:p-6">
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                加载中...
              </div>
            ) : records.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Trophy className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm md:text-base">还没有游戏记录</p>
                <p className="text-xs md:text-sm mt-2">开始游戏后，你的记录会显示在这里</p>
                <Button
                  onClick={() => window.location.href = "/"}
                  className="mt-4"
                  variant="outline"
                  size="sm"
                >
                  开始游戏
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {records.map((record) => (
                  <Card key={record.id} className="border-l-4 border-l-primary">
                    <CardContent className="p-3 md:p-4">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-sm md:text-base">{record.scenario}</h3>
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                record.result === "通关"
                                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                  : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                              }`}
                            >
                              {record.result}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatDate(record.played_at)}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-center">
                            <div className="text-lg font-bold text-primary">
                              {record.final_score}
                            </div>
                            <div className="text-xs text-muted-foreground">好感度</div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
