import { useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import AuthContext from "../contexts/AuthContext";

export const FONT_SIZES: readonly number[] = [14, 16, 18, 20, 22, 24];
export const LINE_HEIGHTS: readonly number[] = [1.4, 1.6, 1.7, 1.8, 2];
export interface ReadingAppearance {
  fontSize: number | null;
  lineHeight: number;
  textAlign: "left" | "justify";
}

const DEFAULT: ReadingAppearance = { fontSize: null, lineHeight: 1.7, textAlign: "left" };
const PREFIX = "almanac:reading-appearance:v1:";
const CHANGE_EVENT = "almanac:reading-appearance-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function isAppearance(value: unknown): value is ReadingAppearance {
  if (!value || typeof value !== "object") return false;
  return (
    "fontSize" in value &&
    (value.fontSize === null ||
      (typeof value.fontSize === "number" && FONT_SIZES.includes(value.fontSize))) &&
    "lineHeight" in value &&
    typeof value.lineHeight === "number" &&
    LINE_HEIGHTS.includes(value.lineHeight) &&
    "textAlign" in value &&
    (value.textAlign === "left" || value.textAlign === "justify")
  );
}

export function useReadingAppearance(explicitUserId?: string) {
  const auth = useContext(AuthContext);
  const userId = explicitUserId ?? auth?.user?.id;
  const getSnapshot = useCallback(() => {
    if (!userId) return null;
    try {
      return window.localStorage.getItem(`${PREFIX}${userId}`);
    } catch (error) {
      console.error("Unable to read saved reading appearance", error);
      return null;
    }
  }, [userId]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const appearance = useMemo(() => {
    if (!snapshot) return DEFAULT;
    try {
      const value: unknown = JSON.parse(snapshot);
      if (!isAppearance(value)) throw new Error("Invalid reading appearance");
      return value;
    } catch (error) {
      console.error("Unable to use saved reading appearance", error);
      return DEFAULT;
    }
  }, [snapshot]);
  const saveAppearance = useCallback(
    (value: ReadingAppearance) => {
      if (!userId) throw new Error("Sign in to save reading appearance");
      if (!isAppearance(value)) throw new Error("Invalid reading appearance");
      window.localStorage.setItem(`${PREFIX}${userId}`, JSON.stringify(value));
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [userId]
  );
  return { appearance, saveAppearance };
}
