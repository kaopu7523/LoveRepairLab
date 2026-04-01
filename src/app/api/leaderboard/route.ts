import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";

export async function GET(request: NextRequest) {
  try {
    const client = getSupabaseClient();

    // 获取当前登录用户 ID（从请求头）
    const currentUserId = request.headers.get("x-user-id");

    // 使用原生 SQL 查询排行榜
    // 查询每个用户的最高分数，然后按分数降序排列，取前20名
    const { data: leaderboardData, error } = await client.rpc('get_leaderboard');

    if (error) {
      // 如果 RPC 函数不存在，使用备用查询方法
      const { data: records, error: recordsError } = await client
        .from("game_records")
        .select(`
          id,
          user_id,
          scenario,
          final_score,
          result,
          played_at,
          users (
            username
          )
        `)
        .order("final_score", { ascending: false })
        .limit(100); // 获取更多记录以便去重

      if (recordsError) throw new Error(`获取排行榜失败: ${recordsError.message}`);

      // 在内存中处理：每个用户只保留最高分
      const userBestScores = new Map();

      records?.forEach((record: any) => {
        const userId = record.user_id;
        const existing = userBestScores.get(userId);

        if (!existing || record.final_score > existing.final_score) {
          userBestScores.set(userId, {
            id: record.id,
            user_id: userId,
            username: record.users?.username || "匿名用户",
            final_score: record.final_score,
            scenario: record.scenario,
            result: record.result,
            played_at: record.played_at,
          });
        }
      });

      // 转换为数组并排序，取前20名
      const leaderboard = Array.from(userBestScores.values())
        .sort((a, b) => b.final_score - a.final_score)
        .slice(0, 20)
        .map((item, index) => ({
          rank: index + 1,
          ...item,
        }));

      return NextResponse.json({
        success: true,
        leaderboard,
        currentUserId: currentUserId ? parseInt(currentUserId) : null,
      });
    }

    // 如果 RPC 函数成功，直接返回
    return NextResponse.json({
      success: true,
      leaderboard: leaderboardData || [],
      currentUserId: currentUserId ? parseInt(currentUserId) : null,
    });
  } catch (error) {
    console.error("获取排行榜错误:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "获取排行榜失败",
      },
      { status: 500 }
    );
  }
}
