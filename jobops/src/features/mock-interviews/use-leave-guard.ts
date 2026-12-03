"use client";
import { useEffect } from "react";
import { useLeaveGuard } from "@/features/applications/views/page/notes-editor";
import { readHistoryIndex } from "@/lib/history-index";

/** Also guards same-document Back/Forward, which does not fire beforeunload. */
export function useMockLeaveGuard(dirty: boolean, busy = false) {
  useLeaveGuard(dirty || busy);
  useEffect(() => {
    if (!dirty && !busy) return;
    const origin = {
      url: window.location.href,
      state: window.history.state,
      index: readHistoryIndex(),
    };
    let restoring = false;
    const guard = (event: PopStateEvent) => {
      if (restoring) {
        event.stopImmediatePropagation();
        restoring = false;
        return;
      }
      if (!busy && window.confirm("Leave this page? Your unsaved changes will be lost.")) return;
      // Run in capture phase before Next handles the traversal and unmounts the draft.
      event.stopImmediatePropagation();
      const index = readHistoryIndex();
      if (
        origin.index !== undefined &&
        index !== undefined &&
        origin.index >= 0 &&
        index >= 0 &&
        origin.index !== index
      ) {
        restoring = true;
        window.history.go(origin.index - index);
      } else {
        // Older engines have no history-entry index. Restore this URL and router state.
        // Avoid Next's pushState wrapper restoring the just-popped route's React tree.
        History.prototype.pushState.call(window.history, origin.state, "", origin.url);
      }
    };
    window.addEventListener("popstate", guard, true);
    return () => window.removeEventListener("popstate", guard, true);
  }, [dirty, busy]);
}
