"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ArrowLeft,
  Trophy,
  Medal,
  Award,
  RefreshCw,
  Crown,
} from "lucide-react";

interface LeaderboardItem {
  rank: number;
  id: number;
  user_id: number;
  username: string;
  final_score: number;
  scenario: string;
  result: string;
  played_at: string;
}

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 获取排行榜数据
  useEffect(() => {
    fetchLeaderboard();
  }, []);

  // 获取排行榜
  const fetchLeaderboard = async () => {
    setIsLoading(true);
    try {
      const userId = localStorage.getItem('userId');

      const response = await fetch("/api/leaderboard", {
        headers: userId ? {
          "x-user-id": userId,
        } : undefined,
      });

      const data = await response.json();

      if (data.success) {
        setLeaderboard(data.leaderboard || []);
        setCurrentUserId(data.currentUserId);
      } else {
        console.error("获取排行榜失败:", data.error);
      }
    } catch (error) {
      console.error("获取排行榜失败:", error);
    } finally {
      setIsLoading(false);
    }
  };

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

  // 获取排名图标
  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="h-5 w-5 md:h-6 md:w-6 text-yellow-500" />;
      case 2:
        return <Medal className="h-5 w-5 md:h-6 md:w-6 text-gray-400" />;
      case 3:
        return <Medal className="h-5 w-5 md:h-6 md:w-6 text-amber-600" />;
      default:
        return null;
    }
  };

  // 获取排名样式
  const getRankStyle = (rank: number, isCurrentUser: boolean) => {
    if (isCurrentUser) {
      return "bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-900/20 dark:to-purple-900/20 border-2 border-primary";
    }

    switch (rank) {
      case 1:
        return "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800";
      case 2:
        return "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700";
      case 3:
        return "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800";
      default:
        return "";
    }
  };

  // 获取排名数字样式
  const getRankNumberStyle = (rank: number) => {
    switch (rank) {
      case 1:
        return "text-yellow-600 dark:text-yellow-400";
      case 2:
        return "text-gray-600 dark:text-gray-400";
      case 3:
        return "text-amber-600 dark:text-amber-400";
      default:
        return "text-muted-foreground";
    }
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
                  <Trophy className="h-5 w-5 md:h-6 md:w-6 text-yellow-500" />
                  <h1 className="text-lg md:text-xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
                    排行榜
                  </h1>
                </div>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={fetchLeaderboard}
                disabled={isLoading}
                className="text-xs md:text-sm"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 排行榜列表 */}
        <Card>
          <CardHeader className="pb-3 md:pb-6">
            <CardTitle className="text-lg md:text-xl flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" />
              高手榜（Top 20）
            </CardTitle>
            <p className="text-xs md:text-sm text-muted-foreground">
              按最高好感度分数排名，快来看看你在哪里吧！
            </p>
          </CardHeader>
          <CardContent className="p-3 md:p-6">
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                <RefreshCw className="h-8 w-8 mx-auto mb-3 animate-spin" />
                <p className="text-sm md:text-base">加载中...</p>
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Trophy className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm md:text-base">暂无排行榜数据</p>
                <p className="text-xs md:text-sm mt-2">完成游戏后，你的成绩会显示在这里</p>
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
              <div className="space-y-2 md:space-y-3">
                {/* 表头 */}
                <div className="hidden md:grid grid-cols-12 gap-4 px-4 py-3 text-xs font-medium text-muted-foreground border-b">
                  <div className="col-span-1">排名</div>
                  <div className="col-span-4">用户</div>
                  <div className="col-span-3">场景</div>
                  <div className="col-span-2 text-right">分数</div>
                  <div className="col-span-2 text-right">时间</div>
                </div>

                {/* 排行榜列表 */}
                {leaderboard.map((item) => {
                  const isCurrentUser = item.user_id === currentUserId;

                  return (
                    <Card
                      key={item.id}
                      className={`transition-all hover:shadow-md ${getRankStyle(item.rank, isCurrentUser)}`}
                    >
                      <CardContent className="p-3 md:p-4">
                        <div className="grid grid-cols-4 md:grid-cols-12 gap-2 md:gap-4 items-center">
                          {/* 排名 */}
                          <div className="col-span-1 flex items-center gap-2">
                            <div className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-full bg-gradient-to-br from-pink-100 to-purple-100 dark:from-pink-900/30 dark:to-purple-900/30">
                              {getRankIcon(item.rank) || (
                                <span className={`text-sm md:text-base font-bold ${getRankNumberStyle(item.rank)}`}>
                                  {item.rank}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* 用户名 */}
                          <div className="col-span-3 md:col-span-4">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center text-white text-sm font-bold">
                                {item.username.charAt(0).toUpperCase()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold text-sm md:text-base truncate">
                                  {item.username}
                                  {isCurrentUser && (
                                    <span className="ml-2 text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                                      我
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* 场景 */}
                          <div className="hidden md:block md:col-span-3 text-sm text-muted-foreground truncate">
                            {item.scenario}
                          </div>

                          {/* 分数 */}
                          <div className="col-span-4 md:col-span-2 text-right">
                            <div className="text-xl md:text-2xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
                              {item.final_score}
                            </div>
                            <div className="text-xs text-muted-foreground">好感度</div>
                          </div>

                          {/* 时间 */}
                          <div className="col-span-4 md:col-span-2 text-right text-xs md:text-sm text-muted-foreground">
                            {formatDate(item.played_at)}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 提示信息 */}
        {currentUserId && !leaderboard.some((item) => item.user_id === currentUserId) && (
          <Card className="mt-4 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
            <CardContent className="p-4">
              <p className="text-sm text-blue-700 dark:text-blue-300 text-center">
                💪 加油！你还没有上榜，继续努力提高分数吧！
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
