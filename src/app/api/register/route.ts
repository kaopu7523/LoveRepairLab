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

    if (username.length < 3 || username.length > 50) {
      return NextResponse.json(
        { success: false, error: "用户名长度必须在3-50个字符之间" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: "密码长度不能少于6个字符" },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // 检查用户名是否已存在
    const { data: existingUser } = await client
      .from("users")
      .select("id")
      .eq("username", username)
      .maybeSingle();

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: "用户名已存在" },
        { status: 400 }
      );
    }

    // 哈希加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 创建用户
    const { data, error } = await client
      .from("users")
      .insert({
        username,
        password: hashedPassword,
      })
      .select("id, username, created_at")
      .single();

    if (error) throw new Error(`注册失败: ${error.message}`);

    // 设置cookie（自动登录）
    const response = NextResponse.json({
      success: true,
      message: "注册成功",
      user: {
        id: data.id,
        username: data.username,
        createdAt: data.created_at,
      },
    });

    // 设置用户ID cookie
    response.cookies.set("userId", data.id.toString(), {
      httpOnly: true,
      secure: true, // 必须为 true 才能在跨域 iframe 中使用 SameSite=None
      sameSite: "none", // 允许跨域 iframe 设置 cookie
      maxAge: 60 * 60 * 24 * 30, // 30天
      path: "/",
    });

    // 设置用户名cookie
    response.cookies.set("username", data.username, {
      httpOnly: false,
      secure: true, // 必须为 true 才能在跨域 iframe 中使用 SameSite=None
      sameSite: "none", // 允许跨域 iframe 设置 cookie
      maxAge: 60 * 60 * 24 * 30, // 30天
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("注册错误:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "注册失败",
      },
      { status: 500 }
    );
  }
}
