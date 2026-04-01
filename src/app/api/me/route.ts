import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSupabaseClient } from "@/storage/database/supabase-client";

export async function GET(request: NextRequest) {
  try {
    // 在服务端读取 cookie
    const cookieStore = await cookies();
    const usernameCookie = cookieStore.get("username");
    const userIdCookie = cookieStore.get("userId");

    // 如果没有登录，返回未登录状态
    if (!usernameCookie || !userIdCookie) {
      return NextResponse.json({
        success: false,
        isLoggedIn: false,
        user: null,
      });
    }

    // 验证用户是否存在
    const client = getSupabaseClient();
    const { data: user, error } = await client
      .from("users")
      .select("id, username, created_at")
      .eq("id", parseInt(userIdCookie.value))
      .eq("username", usernameCookie.value)
      .maybeSingle();

    if (error || !user) {
      // 用户不存在或 cookie 不匹配，清除客户端 cookie
      const response = NextResponse.json({
        success: false,
        isLoggedIn: false,
        user: null,
      });
      response.cookies.delete("userId");
      response.cookies.delete("username");
      return response;
    }

    // 返回用户信息
    return NextResponse.json({
      success: true,
      isLoggedIn: true,
      user: {
        id: user.id,
        username: user.username,
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    console.error("获取用户信息错误:", error);
    return NextResponse.json(
      {
        success: false,
        isLoggedIn: false,
        user: null,
      },
      { status: 500 }
    );
  }
}
