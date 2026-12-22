"use client";

import { usePathname } from "next/navigation";
import AiChatWidget from "@/components/AiChatWidget";
import EnquireNow from "@/components/EnquireNow";

export default function BuyerLayout({ children }) {
  const path = usePathname();
  if (["/login", "/forgot-password", "/reset-password", "/verify-email", "/welcome"].includes(path)) return children;

  return (
    <>
      {children}
      <AiChatWidget />
      {path !== "/contact" && <EnquireNow />}
    </>
  );
}
