let loading: Promise<typeof import("maplibre-gl")> | null = null;

/** يحمّل maplibre-gl مرة واحدة ويضبط مسار الـ worker (الملف بيتنسخ لـ public بسكربت predev/prebuild). */
export function loadMapLibre() {
  loading ??= import("maplibre-gl").then((lib) => {
    lib.setWorkerUrl(new URL("/maplibre-gl-worker.mjs", window.location.origin).href);
    return lib;
  });
  return loading;
}
