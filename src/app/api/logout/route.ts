import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: "退出登录成功",
  });

  // 清除所有cookie（使用与设置时相同的配置）
  response.cookies.set("userId", "", {
    httpOnly: true,
    secure: true, // 必须为 true 才能在跨域 iframe 中使用 SameSite=None
    sameSite: "none", // 允许跨域 iframe 清除 cookie
    maxAge: 0,
    path: "/",
  });

  response.cookies.set("username", "", {
    httpOnly: false,
    secure: true, // 必须为 true 才能在跨域 iframe 中使用 SameSite=None
    sameSite: "none", // 允许跨域 iframe 清除 cookie
    maxAge: 0,
    path: "/",
  });

  return response;
}
