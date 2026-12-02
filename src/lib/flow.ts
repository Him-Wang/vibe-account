import type { FlowState } from "../types";

const KEY = "vibe-account:flow:v1";

const EMPTY: FlowState = {
  mode: "receipt",
  imagePaths: [],
  builtin: null,
  ocr: null,
  segment: null,
};

/**
 * The scan/confirm flow used to live in a module variable, so a refresh between
 * /processing and /receipt-confirm wiped the photo and the OCR result and the
 * next screen showed "没有识别结果". It now survives a reload via
 * sessionStorage (per-tab, cleared when the tab closes).
 */

let flow: FlowState = load();

function load(): FlowState {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw) as Partial<FlowState>;
    return { ...EMPTY, ...parsed };
  } catch {
    return { ...EMPTY };
  }
}

function persist(): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(flow));
  } catch {
    // Private mode or a full quota: keep the in-memory copy working. The flow
    // is short-lived, so losing it only costs a re-capture.
  }
}

export function getFlow(): FlowState {
  return flow;
}

export function setFlow(patch: Partial<FlowState>): void {
  flow = { ...flow, ...patch };
  persist();
}

export function resetFlow(): void {
  flow = { ...EMPTY };
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
