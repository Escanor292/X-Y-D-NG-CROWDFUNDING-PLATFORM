"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import {
  Rocket, LogOut, UserCircle, Menu, X, ChevronDown, Settings, ShieldCheck, FolderKanban, HeartHandshake, MessageCircle, PackageOpen, Truck, Repeat, Home, Compass, Info, Newspaper, Users, Package, Bell, Sparkles
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { useRouter, usePathname } from "next/navigation";
import BrandMark from "@/components/layout/BrandMark";
import { SiteLogo } from "@/components/layout/SiteLogo";
import { ChatNotificationBadge } from "@/components/chat/ChatNotificationBadge";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { CartDropdown } from "@/components/products/CartProvider";
import { useMyPermissions } from "@/hooks/useMyPermissions";
import { useI18n } from "@/i18n";
import ChromeToggles from "@/components/layout/ChromeToggles";

const navLinkClass =
  "text-sm font-medium text-gray-600 transition relative group hover:text-pgreen dark:text-slate-300 whitespace-nowrap shrink-0";
const menuItemClass =
  "flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 rounded-xl hover:bg-slate-50 hover:text-pgreen transition cursor-pointer outline-none focus:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5";

const drawerItemClass = (isActive: boolean) =>
  `flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors ${
    isActive
      ? "bg-pgreen/10 text-pgreen font-semibold dark:bg-pgreen/20 dark:text-fgreen"
      : "text-gray-700 hover:bg-slate-100 hover:text-pgreen dark:text-slate-200 dark:hover:bg-white/5 dark:hover:text-fgreen"
  }`;

const drawerAdminItemClass = (isActive: boolean) =>
  `flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors ${
    isActive
      ? "bg-red-50 text-red-700 font-semibold dark:bg-red-950/40 dark:text-red-400"
      : "text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30 dark:hover:text-red-400"
  }`;

export default function NavbarNew({
  logoUrl = null,
  hideWordmark = false,
}: {
  logoUrl?: string | null;
  hideWordmark?: boolean;
}) {
  const { data: session } = useSession();
  const { t } = useI18n();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  const user = session?.user as any;
  const isAdmin = user?.role === "ADMIN" || user?.isAdmin === true;
  const { can } = useMyPermissions();
  const canUpgrade = user?.role === "BACKER" || user?.role === "CREATOR_PENDING";

  // The drawer must render on document.body. The nav uses backdrop-filter
  // (class glass), which traps position:fixed to the header height.
  useEffect(() => {
    setMenuMounted(true);
  }, []);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("tutefund:just-logged-in") !== "1") return;
      sessionStorage.removeItem("tutefund:just-logged-in");
      toast.success(t("toast.loginSuccess"));
    } catch {
      // Ignore it if the browser blocks storage.
    }
  }, [t]);

  // Lock background scroll (including iOS) while the drawer is open
  useEffect(() => {
    if (!isMenuOpen) return;
    const scrollY = window.scrollY;
    const { style } = document.body;
    const prev = {
      position: style.position,
      top: style.top,
      left: style.left,
      right: style.right,
      width: style.width,
      overflow: style.overflow,
    };
    style.position = "fixed";
    style.top = `-${scrollY}px`;
    style.left = "0";
    style.right = "0";
    style.width = "100%";
    style.overflow = "hidden";
    return () => {
      style.position = prev.position;
      style.top = prev.top;
      style.left = prev.left;
      style.right = prev.right;
      style.width = prev.width;
      style.overflow = prev.overflow;
      window.scrollTo(0, scrollY);
    };
  }, [isMenuOpen]);

  // Close the drawer automatically on navigation
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  // Close the drawer when Escape is pressed
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
  }, [isMenuOpen]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        triggerRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isDropdownOpen]);

  const clearCloseTimeout = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const setCloseTimeout = () => {
    clearCloseTimeout();
    timeoutRef.current = setTimeout(() => {
      setIsDropdownOpen(false);
    }, 250);
  };

  const handleLogout = async () => {
    setIsDropdownOpen(false);
    setIsMenuOpen(false);
    toast.promise(signOut({ redirect: false }), {
      loading: t("toast.logoutLoading"),
      success: () => {
        router.push("/");
        router.refresh();
        return t("toast.logoutSuccess");
      },
      error: t("toast.logoutError"),
    });
  };

  return (
    <>
    <nav
      className="site-header sticky top-0 z-50 glass border-b border-white/30 transition-colors duration-300 dark:border-white/10"
      style={{
        backgroundColor:
          "color-mix(in srgb, var(--profile-primary, var(--app-pgreen, #2E8B57)) 8%, var(--profile-surface, var(--surface)) 92%)",
        borderColor:
          "color-mix(in srgb, var(--profile-primary, var(--app-pgreen, #2E8B57)) 20%, transparent)",
        boxShadow:
          "0 6px 24px color-mix(in srgb, var(--profile-primary, var(--app-pgreen, #2E8B57)) 10%, transparent)",
        color: "var(--profile-text, inherit)",
        fontFamily: "var(--profile-font, inherit)",
      }}
    >
      <div className="mx-auto flex w-full max-w-[1720px] items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3 md:px-8 xl:px-10">
        <Link href="/" className="flex min-w-0 items-center gap-2 cursor-pointer group shrink-0">
          <SiteLogo url={logoUrl} hideWordmark={hideWordmark} />
          {!hideWordmark && (
            <BrandMark className="min-w-0 truncate font-display text-base font-bold text-dblue transition group-hover:text-pgreen dark:text-slate-100 sm:text-xl" />
          )}
        </Link>

        {/* Desktop Links */}
        <div className="hidden xl:flex items-center gap-3.5 xl:gap-5 2xl:gap-8 shrink-0">
          <Link href="/" className={navLinkClass}>
            {t("nav.home")}
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-pgreen group-hover:w-full transition-all duration-300" />
          </Link>
          <Link href="/gioi-thieu" className={navLinkClass}>
            {t("nav.about")}
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-pgreen group-hover:w-full transition-all duration-300" />
          </Link>
          <Link href="/projects" className={navLinkClass}>
            {t("nav.explore")}
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-pgreen group-hover:w-full transition-all duration-300" />
          </Link>
          <Link href="/products" className={navLinkClass}>
            {t("nav.products")}
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-pgreen group-hover:w-full transition-all duration-300" />
          </Link>
          <Link href="/blog" className={navLinkClass}>
            {t("nav.blog")}
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-pgreen group-hover:w-full transition-all duration-300" />
          </Link>
          <Link href="/users/search" className={navLinkClass}>
            {t("nav.users")}
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-pgreen group-hover:w-full transition-all duration-300" />
          </Link>
        </div>

        {/* Desktop Actions */}
        <div className="hidden xl:flex items-center gap-2.5 xl:gap-3 shrink-0">
          <ChromeToggles />
          <CartDropdown />
          {session ? (
            <>
              <NotificationBell />
              <Link
                href="/chat"
                className="relative p-2 text-gray-600 hover:text-pgreen hover:bg-gray-50 rounded-xl transition dark:text-slate-300 dark:hover:bg-white/10"
                title={t("nav.messages")}
              >
                <MessageCircle size={20} />
                <ChatNotificationBadge />
              </Link>

              {(can("campaign.create") || isAdmin) && (
                <Link
                  href="/campaigns/create"
                  data-btn-type="gradient"
                  className="rounded-full px-5 py-2.5 text-sm font-semibold transition-all hover:shadow-lg hover:shadow-green-200 whitespace-nowrap shrink-0"
                  style={{
                    background: "var(--app-btn-gradient-bg, linear-gradient(135deg, var(--app-btn-gradient-from, var(--app-pgreen, #2E8B57)), var(--app-btn-gradient-to, var(--app-fgreen, #6BCB77))))",
                    color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))",
                  }}
                >
                  {t("cta.startCampaign")}
                </Link>
              )}

              {canUpgrade && (
                <Link
                  href="/upgrade"
                  data-btn-type="gradient"
                  className="rounded-full px-5 py-2.5 text-sm font-semibold transition-all hover:shadow-lg hover:shadow-green-200 whitespace-nowrap shrink-0"
                  style={{
                    background: user?.role === "CREATOR_PENDING"
                      ? "var(--app-pending-gradient, linear-gradient(135deg, #d97706, #f59e0b))"
                      : "var(--app-btn-gradient-bg, linear-gradient(135deg, var(--app-btn-gradient-from, var(--app-pgreen, #2E8B57)), var(--app-btn-gradient-to, var(--app-fgreen, #6BCB77))))",
                    color: user?.role === "CREATOR_PENDING"
                      ? "var(--app-primary-foreground, #ffffff)"
                      : "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))",
                  }}
                >
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Rocket size={16} />
                    {user?.role === "CREATOR_PENDING" ? t("nav.upgradePending") : t("nav.upgrade")}
                  </span>
                </Link>
              )}

              <div
                className="relative"
                onMouseEnter={() => {
                  clearCloseTimeout();
                  setIsDropdownOpen(true);
                }}
                onMouseLeave={setCloseTimeout}
              >
                <button
                  ref={triggerRef}
                  type="button"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  aria-expanded={isDropdownOpen}
                  aria-haspopup="menu"
                  aria-label={t("nav.accountMenu")}
                  className="flex items-center gap-2 hover:bg-gray-50 p-2 rounded-xl transition focus-ring dark:hover:bg-white/10"
                >
                  <div
                    className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border font-bold"
                    style={{
                      backgroundColor:
                        "color-mix(in srgb, var(--app-pgreen, var(--profile-shell-primary, #2E8B57)) 10%, transparent)",
                      borderColor:
                        "color-mix(in srgb, var(--app-pgreen, var(--profile-shell-primary, #2E8B57)) 22%, transparent)",
                      color: "var(--app-pgreen, var(--profile-shell-primary, #2E8B57))",
                    }}
                  >
                    {session.user?.image ? (
                      <img src={session.user.image} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      session.user?.name?.charAt(0) || "U"
                    )}
                  </div>
                  <ChevronDown
                    size={16}
                    className={`text-gray-400 transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {isDropdownOpen && (
                  <div
                    ref={dropdownRef}
                    role="menu"
                    onMouseEnter={clearCloseTimeout}
                    onMouseLeave={setCloseTimeout}
                    className="absolute right-0 top-full z-50 pt-2"
                  >
                    <div className="w-56 bg-white rounded-2xl shadow-premium border border-gray-100 p-2 animate-in fade-in zoom-in-95 duration-200 dark:bg-slate-900 dark:border-white/10">
                      <div className="px-3 py-2 border-b border-gray-50 mb-2 dark:border-white/10">
                        <p className="text-sm font-bold text-gray-900 truncate dark:text-slate-100">{session.user?.name}</p>
                        <p className="text-xs text-gray-400 truncate">{session.user?.email}</p>
                      </div>

                      <Link href={user?.id ? `/profile/${user.id}` : "/dashboard"} className={menuItemClass} onClick={() => setIsDropdownOpen(false)}>
                        <UserCircle size={16} />
                        {t("nav.profile")}
                      </Link>

                      {canUpgrade && (
                        <Link
                          href="/upgrade"
                          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-gradient-to-r from-pgreen to-fgreen rounded-xl hover:shadow-lg transition cursor-pointer outline-none"
                          onClick={() => setIsDropdownOpen(false)}
                        >
                          <Rocket size={16} />
                          {user?.role === "CREATOR_PENDING" ? t("nav.upgradePending") : t("nav.upgrade")}
                        </Link>
                      )}

                      {(can("campaign.manage") || isAdmin) && (
                        <Link href="/dashboard/creator" className={menuItemClass} onClick={() => setIsDropdownOpen(false)}>
                          <FolderKanban size={16} />
                          {t("nav.manageCampaigns")}
                        </Link>
                      )}

                      <Link href="/dashboard/favorites" className={menuItemClass} onClick={() => setIsDropdownOpen(false)}>
                        <HeartHandshake size={16} />
                        {t("nav.favorites")}
                      </Link>

                      <Link href="/purchases" className={menuItemClass} onClick={() => setIsDropdownOpen(false)}>
                        <PackageOpen size={16} />
                        {t("nav.purchases")}
                      </Link>

                      <Link href="/don-hang" className={menuItemClass} onClick={() => setIsDropdownOpen(false)}>
                        <Truck size={16} />
                        {t("nav.orders")}
                      </Link>

                      <Link href="/dashboard/hoi-vien" className={menuItemClass} onClick={() => setIsDropdownOpen(false)}>
                        <Repeat size={16} />
                        {t("nav.memberships")}
                      </Link>

                      <Link href="/chat" className={`${menuItemClass} relative`} onClick={() => setIsDropdownOpen(false)}>
                        <MessageCircle size={16} />
                        {t("nav.messages")}
                        <ChatNotificationBadge />
                      </Link>

                      <Link href="/dashboard/cai-dat-ai" className={menuItemClass} onClick={() => setIsDropdownOpen(false)}>
                        <Sparkles size={16} />
                        {t("nav.aiSettings")}
                      </Link>

                      <Link href="/profile/edit" className={menuItemClass} onClick={() => setIsDropdownOpen(false)}>
                        <Settings size={16} />
                        {t("nav.settings")}
                      </Link>

                      {isAdmin && (
                        <Link
                          href="/dashboard/admin"
                          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 rounded-xl hover:bg-red-50 transition cursor-pointer outline-none focus:bg-red-50 dark:hover:bg-red-950/40"
                          onClick={() => setIsDropdownOpen(false)}
                        >
                          <ShieldCheck size={16} />
                          {t("nav.admin")}
                        </Link>
                      )}

                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 rounded-xl hover:bg-red-50 transition outline-none focus:bg-red-50 mt-1 cursor-pointer dark:hover:bg-red-950/40"
                      >
                        <LogOut size={16} />
                        {t("nav.logout")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="text-sm font-semibold text-pgreen hover:text-dblue transition dark:hover:text-fgreen whitespace-nowrap shrink-0"
              >
                {t("auth.login")}
              </Link>
              <Link
                href="/campaigns/create"
                data-btn-type="gradient"
                className="rounded-full px-5 py-2.5 text-sm font-semibold transition-all hover:shadow-lg hover:shadow-green-200 whitespace-nowrap shrink-0"
                style={{
                  background: "var(--app-btn-gradient-bg, linear-gradient(135deg, var(--app-btn-gradient-from, var(--app-pgreen, #2E8B57)), var(--app-btn-gradient-to, var(--app-fgreen, #6BCB77))))",
                  color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))",
                }}
              >
                {t("cta.startCampaign")}
              </Link>
            </>
          )}
        </div>

        {/* Mobile Actions & Hamburger Trigger */}
        <div className="flex items-center gap-0.5 xl:hidden shrink-0">
          {session ? <NotificationBell /> : null}
          <CartDropdown />
          <button
            className="p-2 text-gray-900 focus-ring rounded-lg dark:text-slate-100 cursor-pointer"
            onClick={() => setIsMenuOpen(true)}
            aria-label={t("nav.openMenu")}
            aria-expanded={isMenuOpen}
          >
            <Menu size={22} />
          </button>
        </div>
      </div>
    </nav>
    {menuMounted && createPortal(
      <>
      <div
        className={`fixed inset-0 z-[80] bg-black/60 backdrop-blur-xs transition-opacity duration-300 xl:hidden ${
          isMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setIsMenuOpen(false)}
        aria-hidden={!isMenuOpen}
        inert={!isMenuOpen}
      />

      {/* Mobile drawer sidebar — portaled to body so the header backdrop-filter does not lock its height */}
      <div
        className={`fixed inset-y-0 right-0 z-[90] flex h-[100dvh] max-h-[100dvh] w-[min(86vw,24rem)] flex-col bg-white pt-[env(safe-area-inset-top,0px)] shadow-2xl transition-transform duration-300 ease-in-out xl:hidden dark:bg-slate-900 border-l border-gray-100 dark:border-white/10 ${
          isMenuOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        }`}
        role="dialog"
        aria-modal={isMenuOpen}
        aria-hidden={!isMenuOpen}
        inert={!isMenuOpen}
        aria-label="Menu"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-white/10 shrink-0">
          <Link
            href="/"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center gap-2 cursor-pointer group min-w-0"
          >
            <SiteLogo url={logoUrl} hideWordmark={hideWordmark} />
            {!hideWordmark && (
              <BrandMark className="font-display font-bold text-lg text-dblue group-hover:text-pgreen transition dark:text-slate-100 truncate" />
            )}
          </Link>
          <div className="flex items-center gap-1 shrink-0">
            <ChromeToggles />
            <button
              onClick={() => setIsMenuOpen(false)}
              className="p-2 text-gray-500 hover:text-gray-900 rounded-full hover:bg-gray-100 transition dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-white/10 cursor-pointer"
              aria-label={t("nav.closeMenu")}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* User Card / Auth Prompt */}
        <div className="shrink-0 px-4 pt-3 pb-1">
          {session ? (
            <div className="p-3 rounded-2xl bg-gradient-to-r from-pgreen/8 to-fgreen/8 border border-pgreen/15 flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-pgreen to-fgreen text-white font-bold flex items-center justify-center shrink-0 shadow-sm text-sm">
                {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-dblue truncate dark:text-slate-100">
                  {user?.name || t("nav.userFallback")}
                </div>
                <div className="text-xs text-gray-500 truncate dark:text-slate-400">
                  {user?.email}
                </div>
              </div>
              <span className="text-[0.625rem] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 text-pgreen border border-pgreen/20 shrink-0">
                {isAdmin ? t("nav.roleAdmin") : user?.role === "CREATOR_PRO" || user?.role === "CREATOR" ? t("nav.roleCreator") : t("nav.member")}
              </span>
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 flex items-center gap-2">
              <Link
                href="/auth/login"
                onClick={() => setIsMenuOpen(false)}
                className="flex-1 py-2 text-center text-xs font-semibold rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/10 text-dblue dark:text-slate-100 shadow-xs hover:border-pgreen transition"
              >
                {t("auth.login")}
              </Link>
              <Link
                href="/auth/register"
                onClick={() => setIsMenuOpen(false)}
                className="flex-1 py-2 text-center text-xs font-semibold rounded-xl bg-pgreen text-white shadow-xs hover:bg-pgreen/90 transition"
              >
                {t("auth.register")}
              </Link>
            </div>
          )}
        </div>

        {/* Scrollable Nav List */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4 overscroll-contain">
          {/* Main Navigation */}
          <div>
            <div className="px-3 text-[0.625rem] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-1">
              {t("nav.sectionBrowse")}
            </div>
            <div className="space-y-0.5">
              <Link
                href="/"
                className={drawerItemClass(pathname === "/")}
                onClick={() => setIsMenuOpen(false)}
              >
                <Home size={18} className="shrink-0" />
                <span>{t("nav.home")}</span>
              </Link>
              <Link
                href="/projects"
                className={drawerItemClass(pathname.startsWith("/projects"))}
                onClick={() => setIsMenuOpen(false)}
              >
                <Compass size={18} className="shrink-0" />
                <span>{t("nav.explore")}</span>
              </Link>
              <Link
                href="/products"
                className={drawerItemClass(pathname.startsWith("/products"))}
                onClick={() => setIsMenuOpen(false)}
              >
                <Package size={18} className="shrink-0" />
                <span>{t("nav.products")}</span>
              </Link>
              <Link
                href="/gioi-thieu"
                className={drawerItemClass(pathname === "/gioi-thieu")}
                onClick={() => setIsMenuOpen(false)}
              >
                <Info size={18} className="shrink-0" />
                <span>{t("nav.about")}</span>
              </Link>
              <Link
                href="/blog"
                className={drawerItemClass(pathname.startsWith("/blog"))}
                onClick={() => setIsMenuOpen(false)}
              >
                <Newspaper size={18} className="shrink-0" />
                <span>{t("nav.blog")}</span>
              </Link>
              <Link
                href="/users/search"
                className={drawerItemClass(pathname.startsWith("/users"))}
                onClick={() => setIsMenuOpen(false)}
              >
                <Users size={18} className="shrink-0" />
                <span>{t("nav.users")}</span>
              </Link>
            </div>
          </div>

          {/* User Section (when logged in) */}
          {session && (
            <div>
              <div className="px-3 text-[0.625rem] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-1">
                {t("nav.sectionAccount")}
              </div>
              <div className="space-y-0.5">
                {canUpgrade && (
                  <Link
                    href="/upgrade"
                    className="flex items-center gap-3 px-3.5 py-2.5 text-sm font-bold text-pgreen rounded-xl bg-pgreen/10 hover:bg-pgreen/15 transition-colors"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <Rocket size={18} className="shrink-0" />
                    <span>{user?.role === "CREATOR_PENDING" ? t("nav.upgradePending") : t("nav.upgrade")}</span>
                  </Link>
                )}
                <Link
                  href="/purchases"
                  className={drawerItemClass(pathname === "/purchases")}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <PackageOpen size={18} className="shrink-0" />
                  <span>{t("nav.purchases")}</span>
                </Link>
                <Link
                  href="/don-hang"
                  className={drawerItemClass(pathname === "/don-hang")}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Truck size={18} className="shrink-0" />
                  <span>{t("nav.orders")}</span>
                </Link>
                <Link
                  href="/dashboard/hoi-vien"
                  className={drawerItemClass(pathname.startsWith("/dashboard/hoi-vien"))}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Repeat size={18} className="shrink-0" />
                  <span>{t("nav.memberships")}</span>
                </Link>
                <Link
                  href="/dashboard/favorites"
                  className={drawerItemClass(pathname === "/dashboard/favorites")}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <HeartHandshake size={18} className="shrink-0" />
                  <span>{t("nav.favorites")}</span>
                </Link>
                <Link
                  href="/notifications"
                  className={drawerItemClass(pathname.startsWith("/notifications"))}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Bell size={18} className="shrink-0" />
                  <span>{t("nav.notifications")}</span>
                </Link>
                <Link
                  href="/chat"
                  className={`${drawerItemClass(pathname === "/chat")} relative`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <MessageCircle size={18} className="shrink-0" />
                  <span className="flex-1">{t("nav.messages")}</span>
                  <ChatNotificationBadge />
                </Link>
                <Link
                  href="/dashboard/cai-dat-ai"
                  className={drawerItemClass(pathname.startsWith("/dashboard/cai-dat-ai"))}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Sparkles size={18} className="shrink-0" />
                  <span>{t("nav.aiSettings")}</span>
                </Link>
                <Link
                  href="/profile/edit"
                  className={drawerItemClass(pathname.startsWith("/profile/edit"))}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Settings size={18} className="shrink-0" />
                  <span>{t("nav.settings")}</span>
                </Link>
              </div>
            </div>
          )}

          {/* Management / Admin (when relevant) */}
          {(can("campaign.manage") || isAdmin) && (
            <div>
              <div className="px-3 text-[0.625rem] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-1">
                {t("nav.sectionManage")}
              </div>
              <div className="space-y-0.5">
                {(can("campaign.manage") || isAdmin) && (
                  <Link
                    href="/dashboard/creator"
                    className={drawerItemClass(pathname.startsWith("/dashboard/creator") && !pathname.startsWith("/dashboard/creator/channels"))}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <FolderKanban size={18} className="shrink-0" />
                    <span>{t("nav.manageCampaigns")}</span>
                  </Link>
                )}
                {(can("campaign.manage") || isAdmin) && (
                  <Link
                    href="/dashboard/creator/channels"
                    className={drawerItemClass(pathname.startsWith("/dashboard/creator/channels"))}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <Package size={18} className="shrink-0" />
                    <span>{t("nav.channels")}</span>
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    href="/dashboard/admin"
                    className={drawerAdminItemClass(pathname.startsWith("/dashboard/admin"))}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <ShieldCheck size={18} className="shrink-0" />
                    <span>{t("nav.admin")}</span>
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="shrink-0 p-4 border-t border-gray-100 dark:border-white/10 bg-gray-50/70 dark:bg-slate-900/70 space-y-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
          {(can("campaign.create") || isAdmin || !session) && (
            <Link
              href="/campaigns/create"
              data-btn-type="gradient"
              className="flex w-full items-center justify-center gap-2 py-3 rounded-xl gradient-green font-semibold text-sm shadow-sm hover:shadow-md transition cursor-pointer"
              style={{ color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))" }}
              onClick={() => setIsMenuOpen(false)}
            >
              <Rocket size={16} />
              <span>{t("cta.startCampaign")}</span>
            </Link>
          )}

          {session && (
            <button
              onClick={() => {
                setIsMenuOpen(false);
                handleLogout();
              }}
              className="flex w-full items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition cursor-pointer"
            >
              <LogOut size={16} />
              <span>{t("nav.logout")}</span>
            </button>
          )}
        </div>
      </div>
      </>,
      document.body
    )}
    </>
  );
}
