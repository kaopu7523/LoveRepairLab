import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";

export async function GET(request: NextRequest) {
  try {
    // 从 localStorage 获取用户 ID（通过请求头传递）
    const userId = request.headers.get("x-user-id");

    // 验证用户登录状态
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "用户未登录" },
        { status: 401 }
      );
    }

    const client = getSupabaseClient();

    // 获取用户的所有游戏记录，按时间倒序排列
    const { data, error } = await client
      .from("game_records")
      .select("*")
      .eq("user_id", parseInt(userId))
      .order("played_at", { ascending: false });

    if (error) throw new Error(`获取游戏记录失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      records: data || [],
    });
  } catch (error) {
    console.error("获取游戏记录错误:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "获取游戏记录失败",
      },
      { status: 500 }
    );
  }
}
