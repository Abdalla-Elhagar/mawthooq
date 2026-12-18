"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ClipboardList, Gauge, Heart, Settings, ShieldCheck, Store, User } from "lucide-react";
import { fetchMe } from "@/lib/api";
import { cn } from "@/lib/utils";

const all = ["user", "inspector", "reviewer", "admin"];
const links = [
  { href: "/profile", label: "حسابي", icon: User, roles: all },
  { href: "/profile/activity", label: "نشاطي", icon: Activity, roles: all },
  { href: "/favorites", label: "المفضلة", icon: Heart, roles: all },
  { href: "/dashboard", label: "أنشطتي التجارية", icon: Store, roles: all },
  { href: "/inspector", label: "مهام التفتيش", icon: ClipboardList, roles: ["inspector"] },
  { href: "/reviewer", label: "المراجعة", icon: ShieldCheck, roles: ["reviewer", "admin"] },
  { href: "/admin", label: "نظرة عامة", icon: Gauge, roles: ["admin"] },
  { href: "/admin/manage", label: "إدارة النظام", icon: Settings, roles: ["admin"] },
];
const prefixes = ["/profile", "/favorites", "/dashboard", "/inspector", "/reviewer", "/admin"];

export function PanelShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const inPanel = prefixes.some((p) => pathname === p || pathname.startsWith(p + "/"));
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    if (!inPanel) return;
    let cancelled = false;
    fetchMe()
      .then((me) => {
        if (!cancelled) setRole(me.role ?? "user");
      })
      .catch(() => {
        if (!cancelled) setRole(null);
      });
    return () => {
      cancelled = true;
    };
  }, [inPanel]);

  if (!inPanel) return <>{children}</>;
  return (
    <div className="grid gap-6 md:grid-cols-[14rem_1fr]">
      <nav aria-label="لوحة التحكم" className="flex gap-2 overflow-x-auto md:h-fit md:flex-col md:rounded-2xl md:border md:border-border md:bg-card md:p-3">
        {links
          .filter((l) => role !== null && l.roles.includes(role))
          .map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={cn("flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition", pathname === href ? "bg-primary text-primary-foreground" : "hover:bg-primary/10")}>
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </Link>
          ))}
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
