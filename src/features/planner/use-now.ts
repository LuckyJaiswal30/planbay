"use client";

import { useEffect, useState } from "react";
import { minutesNow, today } from "@/lib/dates";

/** Today's date and the current minute, refreshed every 30 seconds. */
export function useNow(every = 30_000) {
  const [now, setNow] = useState(() => ({ date: today(), minute: minutesNow() }));
  useEffect(() => {
    const timer = setInterval(() => setNow({ date: today(), minute: minutesNow() }), every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}
