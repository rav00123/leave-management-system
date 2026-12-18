"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError, sessionFlag } from "@/lib/api";

// Seconds of inactivity before logout. Keep it equal to app.session.idle-timeout-seconds on the backend.
const IDLE_SECONDS = Number(process.env.NEXT_PUBLIC_IDLE_SECONDS ?? 900);
const IDLE_MS = IDLE_SECONDS * 1000;
const WARNING_MS = Math.min(60_000, IDLE_MS / 3);   // show the warning this long before logout
const HEARTBEAT_MS = Math.min(240_000, IDLE_MS / 4); // tell the server we're alive

const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart"];

export default function IdleLogout() {
  const { user, logout } = useAuth();
  const router = useRouter();

  // Starts at 0 on purpose: the real time is set inside effects, never during render
  const lastActivity = useRef(0);
  const pingNeeded = useRef(false); // true when the user did something since the last heartbeat
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  function expire() {
    sessionFlag.set(); // the login page will explain what happened
    logout();
    router.replace("/login");
  }

  function stay() {
    lastActivity.current = Date.now();
    pingNeeded.current = false;
    setSecondsLeft(null);
    // Reset the server's idle clock right away
    api("/session/heartbeat", { method: "POST" }).catch((err) => {
      if (err instanceof ApiError && err.status === 401) expire();
    });
  }

  // 1. Watch for user activity
  useEffect(() => {
    if (!user) return;
    lastActivity.current = Date.now();

    const onActivity = () => {
      // While the warning is showing, only the "Stay signed in" button counts
      if (Date.now() - lastActivity.current >= IDLE_MS - WARNING_MS) return;
      lastActivity.current = Date.now();
      pingNeeded.current = true;
    };

    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    return () => ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity));
  }, [user]);

  // 2. Every second, check how long the user has been idle
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => {
      const idle = Date.now() - lastActivity.current;
      if (idle >= IDLE_MS) {
        expire();
      } else if (idle >= IDLE_MS - WARNING_MS) {
        setSecondsLeft(Math.ceil((IDLE_MS - idle) / 1000));
      } else {
        setSecondsLeft(null);
      }
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // 3. Heartbeat: while the user is active but not calling other endpoints
  //    (for example just reading), keep the server session alive
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => {
      if (!pingNeeded.current) return; // user was idle, so don't keep the session alive
      pingNeeded.current = false;
      api("/session/heartbeat", { method: "POST" }).catch((err) => {
        if (err instanceof ApiError && err.status === 401) expire();
      });
    }, HEARTBEAT_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user || secondsLeft === null) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm space-y-4 rounded-lg bg-white p-6 shadow-lg">
        <h2 className="text-lg font-semibold">Are you still there?</h2>
        <p className="text-sm text-gray-600">
          You will be signed out in <strong>{secondsLeft}</strong> seconds because of inactivity.
        </p>
        <div className="flex gap-2">
          <button
            onClick={stay}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Stay signed in
          </button>
          <button
            onClick={expire}
            className="rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100"
          >
            Sign out now
          </button>
        </div>
      </div>
    </div>
  );
}