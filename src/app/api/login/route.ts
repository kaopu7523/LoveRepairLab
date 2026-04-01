import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/storage/database/supabase-client";
import bcrypt from "bcryptjs";

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    // 验证输入
    if (!username || !password) {
      return NextResponse.json(
        { success: false, error: "用户名和密码不能为空" },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // 查询用户
    const { data: user, error } = await client
      .from("users")
      .select("*")
      .eq("username", username)
      .maybeSingle();

    if (error) throw new Error(`查询失败: ${error.message}`);

    if (!user) {
      return NextResponse.json(
        { success: false, error: "用户名或密码错误" },
        { status: 401 }
      );
    }

    // 验证密码
    const isValid = await bcrypt.compare(password, user.password);

    if (!isValid) {
      return NextResponse.json(
        { success: false, error: "用户名或密码错误" },
        { status: 401 }
      );
    }

    // 设置cookie
    const response = NextResponse.json({
      success: true,
      message: "登录成功",
      user: {
        id: user.id,
        username: user.username,
        createdAt: user.created_at,
      },
    });

    // 设置用户ID cookie
    response.cookies.set("userId", user.id.toString(), {
      httpOnly: true,
      secure: true, // 必须为 true 才能在跨域 iframe 中使用 SameSite=None
      sameSite: "none", // 允许跨域 iframe 设置 cookie
      maxAge: 60 * 60 * 24 * 30, // 30天
      path: "/",
    });

    // 设置用户名cookie
    response.cookies.set("username", user.username, {
      httpOnly: false,
      secure: true, // 必须为 true 才能在跨域 iframe 中使用 SameSite=None
      sameSite: "none", // 允许跨域 iframe 设置 cookie
      maxAge: 60 * 60 * 24 * 30, // 30天
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("登录错误:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "登录失败",
      },
      { status: 500 }
    );
  }
}
