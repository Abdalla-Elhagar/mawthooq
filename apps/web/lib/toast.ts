export type ToastDetail = { kind: "success" | "error"; text: string };
export const TOAST_EVENT = "mawthooq:toast";

export function toast(kind: ToastDetail["kind"], text: string) {
  window.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, { detail: { kind, text } }));
}
