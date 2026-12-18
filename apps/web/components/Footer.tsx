import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-surface/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-9 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-4 w-4" aria-hidden />
          </span>
          <p>موثوق · الاعتماد مبني على فحص ميداني ومراجعة بشرية، ولا يُشترى.</p>
        </div>
        <div className="flex flex-wrap gap-5 font-semibold">
          <Link href="/search" className="hover:text-primary">بحث متقدم</Link>
          <Link href="/search?sort=distance" className="hover:text-primary">الأقرب لي</Link>
          <Link href="/explore" className="hover:text-primary">الأنشطة</Link>
          <Link href="/submit" className="hover:text-primary">أضف نشاطك</Link>
        </div>
      </div>
    </footer>
  );
}
