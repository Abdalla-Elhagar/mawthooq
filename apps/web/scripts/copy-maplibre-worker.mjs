// maplibre-gl v6 بيحمّل الـ worker بمسار نسبي لـ import.meta.url، وده بيتكسر جوه Next/Turbopack
// ("Worker failed to load"). الحل: نقدّم ملف الـ worker من public ونحدد مساره صراحةً (lib/maplibre.ts).
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const dist = path.join(path.dirname(require.resolve("maplibre-gl/package.json")), "dist");
const publicDir = path.join(import.meta.dirname, "..", "public");

mkdirSync(publicDir, { recursive: true });
copyFileSync(path.join(dist, "maplibre-gl-worker.mjs"), path.join(publicDir, "maplibre-gl-worker.mjs"));
console.log("maplibre worker copied to public/");
