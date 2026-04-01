import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";

export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { scenario, final_score, result } = body;

    // 验证输入
    if (!scenario || final_score === undefined || !result) {
      return NextResponse.json(
        { success: false, error: "缺少必要参数" },
        { status: 400 }
      );
    }

    // 验证分数范围
    if (final_score < 0 || final_score > 100) {
      return NextResponse.json(
        { success: false, error: "分数必须在 0-100 之间" },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // 保存游戏记录
    const { data, error } = await client
      .from("game_records")
      .insert({
        user_id: parseInt(userId),
        scenario,
        final_score,
        result,
        played_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw new Error(`保存游戏记录失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      message: "游戏记录保存成功",
      record: data,
    });
  } catch (error) {
    console.error("保存游戏记录错误:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "保存游戏记录失败",
      },
      { status: 500 }
    );
  }
}
