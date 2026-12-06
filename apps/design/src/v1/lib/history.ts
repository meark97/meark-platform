import { useCallback, useState } from "react";
import type { PresetDraft } from "../types";
import { cloneDraft } from "./presets";

const MAX_HISTORY = 30;
const MERGE_WINDOW_MS = 500;

interface HistoryState {
  past: PresetDraft[];
  present: PresetDraft;
  future: PresetDraft[];
  burstBase: PresetDraft | null;
  burstStart: number;
}

export interface DraftHistory {
  draft: PresetDraft;
  setDraft: (next: PresetDraft) => void;
  undo: () => void;
  redo: () => void;
  reset: (next: PresetDraft) => void;
  canUndo: boolean;
  canRedo: boolean;
}

function sameDraft(a: PresetDraft, b: PresetDraft): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function useDraftHistory(initial: PresetDraft): DraftHistory {
  const [state, setState] = useState<HistoryState>(() => ({
    past: [],
    present: cloneDraft(initial),
    future: [],
    burstBase: null,
    burstStart: 0,
  }));

  const setDraft = useCallback((next: PresetDraft) => {
    setState((current) => {
      if (sameDraft(current.present, next)) return current;
      const now = Date.now();
      const insideBurst = current.burstBase !== null && now - current.burstStart < MERGE_WINDOW_MS;
      if (insideBurst) {
        return {
          ...current,
          present: cloneDraft(next),
          future: [],
          burstStart: now,
        };
      }
      const base = current.present;
      return {
        past: [...current.past, cloneDraft(base)].slice(-MAX_HISTORY),
        present: cloneDraft(next),
        future: [],
        burstBase: cloneDraft(base),
        burstStart: now,
      };
    });
  }, []);

  const undo = useCallback(() => {
    setState((current) => {
      const previous = current.past.at(-1);
      if (!previous) return current;
      return {
        past: current.past.slice(0, -1),
        present: cloneDraft(previous),
        future: [cloneDraft(current.present), ...current.future].slice(0, MAX_HISTORY),
        burstBase: null,
        burstStart: 0,
      };
    });
  }, []);

  const redo = useCallback(() => {
    setState((current) => {
      const next = current.future[0];
      if (!next) return current;
      return {
        past: [...current.past, cloneDraft(current.present)].slice(-MAX_HISTORY),
        present: cloneDraft(next),
        future: current.future.slice(1),
        burstBase: null,
        burstStart: 0,
      };
    });
  }, []);

  const reset = useCallback((next: PresetDraft) => {
    setState({
      past: [],
      present: cloneDraft(next),
      future: [],
      burstBase: null,
      burstStart: 0,
    });
  }, []);

  return {
    draft: state.present,
    setDraft,
    undo,
    redo,
    reset,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}
