import { cookies } from "next/headers";
import HomeContent from "./home-content";

export default async function Home() {
  const cookieStore = await cookies();
  const usernameCookie = cookieStore.get("username");
  
  return (
    <HomeContent 
      initialUsername={usernameCookie?.value} 
      initialIsLoggedIn={!!usernameCookie?.value} 
    />
  );
}
