import { useCallback, useEffect, useState } from "react";

const storageKey = "wave-invite.visitor";
let visitor;

function visitorId() {
  if (!visitor) {
    visitor = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
      byte.toString(16).padStart(2, "0")
    ).join("");

    try {
      const saved = localStorage.getItem(storageKey);
      if (saved && /^[0-9a-f]{32}$/.test(saved)) {
        visitor = saved;
      } else {
        localStorage.setItem(storageKey, visitor);
      }
    } catch {
      // Storage-blocked browsers still get one ID for the current page.
    }
  }
  return visitor;
}

export function useAnalytics() {
  const [totals, setTotals] = useState(null);
  const [unavailable, setUnavailable] = useState(false);

  const track = useCallback(async (event) => {
    try {
      const response = await fetch("/api/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitor: visitorId(), event }),
        keepalive: true,
      });
      if (!response.ok) throw new Error("Stats request failed");

      const latest = await response.json();
      setTotals((previous) => ({
        visitors: Math.max(previous?.visitors ?? 0, latest.visitors),
        confirms: Math.max(previous?.confirms ?? 0, latest.confirms),
        declines: Math.max(previous?.declines ?? 0, latest.declines),
      }));
      setUnavailable(false);
    } catch {
      setUnavailable(true);
    }
  }, []);

  useEffect(() => {
    void track("visit");
  }, [track]);

  return { totals, unavailable, track };
}
