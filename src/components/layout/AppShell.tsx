"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, Home, MessageCircle, Plus, User } from "lucide-react";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { useUserProfile } from "@/components/providers/UserProfileProvider";

const NAV_ITEMS = [
  { id: "home", label: "Start", href: "/main-page", icon: Home },
  { id: "courses", label: "Kursy", href: "/course-page", icon: BookOpen },
  { id: "chat", label: "AI Tutor", href: "/chatpage", icon: MessageCircle },
  { id: "profile", label: "Profil", href: "/profile", icon: User },
] as const;

interface AppShellProps {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
  showBack?: boolean;
  backHref?: string;
  onBack?: () => void;
  fullBleedMain?: boolean;
  children: React.ReactNode;
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/course-page") {
    return pathname === "/course-page" || pathname.startsWith("/course/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  title,
  subtitle,
  leading,
  actions,
  showBack = false,
  backHref,
  onBack,
  fullBleedMain = false,
  children,
}: AppShellProps) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const { avatarSrc, avatarSeed, displayName } = useUserProfile();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  };

  return (
    <div className="min-h-dvh bg-surface text-on-surface flex">
      {/* Desktop / Tablet M3 Navigation Rail */}
      <aside
        aria-label="Nawigacja główna"
        className="hidden md:flex fixed inset-y-0 left-0 z-30 w-20 lg:w-24 flex-col items-center py-4 bg-surface-container-low border-r border-outline-variant/50"
      >
        <Link
          href="/main-page"
          aria-label="Lingaway – strona główna"
          className="m3-state-layer w-11 h-11 rounded-2xl bg-primary text-on-primary flex items-center justify-center font-bold text-lg shadow-sm mb-4"
        >
          L
        </Link>

        <Link
          href="/onboarding"
          aria-label="Nowy kurs"
          title="Stwórz nowy kurs"
          className="m3-state-layer w-14 h-14 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center shadow-sm mb-6 transition-transform active:scale-[0.97]"
        >
          <Plus className="w-6 h-6" aria-hidden="true" />
        </Link>

        <nav className="flex flex-col items-center gap-3 w-full px-1">
          {NAV_ITEMS.map(({ id, label, href, icon: Icon }) => {
            const active = isRouteActive(pathname, href);
            return (
              <Link
                key={id}
                href={href}
                aria-current={active ? "page" : undefined}
                className="group flex flex-col items-center gap-1 w-full py-1 text-center"
              >
                <span
                  className={`m3-state-layer flex items-center justify-center w-14 h-8 rounded-full transition-colors ${
                    active
                      ? "bg-secondary-container text-on-secondary-container"
                      : "text-on-surface-variant group-hover:bg-surface-container-high"
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span
                  className={`text-[11px] leading-4 font-medium ${
                    active ? "text-on-surface" : "text-on-surface-variant"
                  }`}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto pt-4">
          <Link
            href="/profile"
            aria-label={`Profil użytkownika ${displayName}`}
            title={displayName}
            className="block rounded-full ring-2 ring-transparent hover:ring-primary/50 transition-all"
          >
            <UserAvatar
              src={avatarSrc}
              name={displayName}
              seed={avatarSeed}
              size="sm"
            />
          </Link>
        </div>
      </aside>

      {/* Content column */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-20 lg:pl-24">
        {/* M3 Sticky Top App Bar */}
        <header className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-outline-variant/40">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {showBack && (
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label="Wróć"
                  className="m3-state-layer -ml-2 p-2.5 rounded-full text-on-surface shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
              {leading}
              <div className="min-w-0">
                <h1 className="text-[20px] sm:text-[22px] leading-7 font-medium text-on-surface truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-on-surface-variant truncate">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {actions}
              {pathname !== "/profile" && pathname !== "/main-page" && (
                <Link
                  href="/profile"
                  aria-label={`Profil użytkownika ${displayName}`}
                  title={displayName}
                  className="md:hidden rounded-full ring-2 ring-transparent hover:ring-primary/50 transition-all"
                >
                  <UserAvatar
                    src={avatarSrc}
                    name={displayName}
                    seed={avatarSeed}
                    size="sm"
                  />
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Single <main> landmark per page */}
        <main
          id="main-content"
          className={
            fullBleedMain
              ? "flex-1 flex flex-col w-full max-w-5xl mx-auto pb-20 md:pb-0"
              : "flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 md:pb-10"
          }
        >
          {children}
        </main>
      </div>

      {/* Mobile M3 Navigation Bar */}
      <nav
        aria-label="Nawigacja mobilna"
        className="md:hidden fixed inset-x-0 bottom-0 z-30 h-20 pb-[env(safe-area-inset-bottom)] bg-surface-container border-t border-outline-variant/50 flex items-center justify-around px-2"
      >
        {NAV_ITEMS.map(({ id, label, href, icon: Icon }) => {
          const active = isRouteActive(pathname, href);
          return (
            <Link
              key={id}
              href={href}
              aria-current={active ? "page" : undefined}
              className="flex flex-col items-center justify-center gap-1 flex-1 h-full"
            >
              <span
                className={`m3-state-layer flex items-center justify-center w-16 h-8 rounded-full transition-colors ${
                  active
                    ? "bg-secondary-container text-on-secondary-container"
                    : "text-on-surface-variant"
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <span
                className={`text-[11px] leading-4 font-medium ${
                  active ? "text-on-surface" : "text-on-surface-variant"
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
