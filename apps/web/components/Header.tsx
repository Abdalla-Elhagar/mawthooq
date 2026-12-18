"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Menu, Search, ShieldCheck, X } from "lucide-react";
import { tokenStore } from "@/lib/api";
import { btn } from "@/lib/ui";
import { cn } from "@/lib/utils";

const links = [
  { href: "/search", label: "البحث", icon: Search },
  { href: "/explore", label: "الأنشطة" },
  { href: "/submit", label: "أضف نشاطك" },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const signedIn = useSyncExternalStore(tokenStore.subscribe, () => tokenStore.get() !== null, () => false);
  const close = () => setOpen(false);

  const items = (
    <>
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          onClick={close}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition hover:bg-surface hover:text-primary",
            pathname.startsWith(l.href) && "bg-surface text-primary",
          )}
        >
          {l.icon && <l.icon className="h-4 w-4" aria-hidden />}
          {l.label}
        </Link>
      ))}
      {signedIn && (
        <Link
          href="/favorites"
          onClick={close}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition hover:bg-surface hover:text-primary",
            pathname.startsWith("/favorites") && "bg-surface text-primary",
          )}
        >
          <Heart className="h-4 w-4" aria-hidden />
          المفضلة
        </Link>
      )}
      <Link href={signedIn ? "/profile" : "/login"} onClick={close} className={btn + " rounded-full px-5"}>
        {signedIn ? "حسابي" : "تسجيل الدخول"}
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
        <Link href="/" onClick={close} className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" aria-hidden />
            <span className="absolute -bottom-0.5 -start-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-accent" aria-hidden />
          </span>
          <span>موثوق</span>
        </Link>
        <div className="hidden items-center gap-1.5 md:flex">{items}</div>
        <button
          className="rounded-xl p-2 hover:bg-surface md:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label="القائمة"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>
      {open && <div className="flex flex-col gap-1.5 border-t border-border bg-card px-4 py-3 md:hidden">{items}</div>}
    </header>
  );
}
