import HomeContent from "./home-content";

export default function Home() {
  // 不在服务端读取 cookie，完全依赖客户端读取
  // 这样可以避免 Next.js 16 中 cookies() API 的兼容性问题
  return (
    <HomeContent 
      initialUsername={undefined} 
      initialIsLoggedIn={false} 
    />
  );
}
