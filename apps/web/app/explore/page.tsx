import { Suspense } from "react";
import { ExploreClient } from "./ExploreClient";

export const metadata = { title: "استكشف | موثوق" };

export default function ExplorePage() {
  return (
    <Suspense fallback={<p className="text-muted">جاري التحميل...</p>}>
      <ExploreClient />
    </Suspense>
  );
}
