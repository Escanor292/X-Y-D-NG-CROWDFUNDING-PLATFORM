"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import NavbarNew from "@/components/layout/NavbarNew";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import FooterNew from "@/components/shared/FooterNew";
import PlatformAssistantGate from "@/components/public/PlatformAssistantGate";
import ProfileThemeShell from "@/components/profile/ProfileThemeShell";
import BehaviorTracker from "@/components/analytics/BehaviorTracker";
import { SystemBanner } from "@/components/layout/SystemBanner";

export function SiteFrame({
  children,
  logoUrl = null,
  hideWordmark = false,
  contactEmail = "hello@fund.fitlhu.com",
  banner = null,
}: {
  children: ReactNode;
  logoUrl?: string | null;
  hideWordmark?: boolean;
  contactEmail?: string;
  banner?: { message: string; href?: string } | null;
}) {
  const pathname = usePathname();
  const bare = pathname === "/so" || pathname.startsWith("/so/");
  if (bare) {
    return <div className="min-h-screen bg-cream text-ink">{children}</div>;
  }
  const isChat = pathname === "/chat" || pathname.startsWith("/chat/");
  return (
    <div className="site-frame flex min-h-screen min-w-0 flex-col bg-background pb-[calc(5rem+env(safe-area-inset-bottom,0px))] text-foreground md:pb-0">
      <NavbarNew logoUrl={logoUrl} hideWordmark={hideWordmark} />
      {banner?.message ? <SystemBanner message={banner.message} href={banner.href} /> : null}
      <main className={isChat ? "flex-1 overflow-hidden" : "flex-grow"}>
        <ProfileThemeShell>{children}</ProfileThemeShell>
      </main>
      {!isChat && <FooterNew logoUrl={logoUrl} hideWordmark={hideWordmark} contactEmail={contactEmail} />}
      <MobileBottomNav />
      <PlatformAssistantGate />
      <BehaviorTracker />
    </div>
  );
}
