const key = "__jobopsHistoryIndex";

/** Older engines have no Navigation.currentEntry.index for reversing a declined traversal. */
export function readHistoryIndex(): number | undefined {
  const native = window.navigation?.currentEntry?.index;
  if (native !== undefined && native >= 0) return native;
  const stored: unknown = window.history.state?.[key];
  return typeof stored === "number" && Number.isInteger(stored) ? stored : undefined;
}

/** Keep an index on Next's history objects; no extra history entries are inserted. */
export function installHistoryIndices(): () => void {
  if (window.navigation?.currentEntry) return () => {};
  const history = window.history;
  const push = history.pushState;
  const replace = history.replaceState;
  const indexed = (data: unknown, index: number) => ({
    ...(data && typeof data === "object" ? data : {}),
    [key]: index,
  });
  replace.call(history, indexed(history.state, readHistoryIndex() ?? 0), "", window.location.href);
  const trackedPush: History["pushState"] = (data, unused, url) =>
    push.call(history, indexed(data, (readHistoryIndex() ?? 0) + 1), unused, url);
  const trackedReplace: History["replaceState"] = (data, unused, url) =>
    replace.call(history, indexed(data, readHistoryIndex() ?? 0), unused, url);
  history.pushState = trackedPush;
  history.replaceState = trackedReplace;
  return () => {
    if (history.pushState === trackedPush) history.pushState = push;
    if (history.replaceState === trackedReplace) history.replaceState = replace;
  };
}
