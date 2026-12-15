"use client";

import { useEffect, type RefObject } from "react";

/**
 * Starts a muted YouTube embed on every device, iPhone included.
 *
 * iOS can ignore `autoplay=1` in the address, so we also tell the player to
 * mute and play. iOS can also hold a video back until the user touches the
 * page (Low Power Mode), so we ask once more on the first touch, key or
 * scroll. As soon as the player reports "playing", we stop asking, which
 * keeps a trailer the user paused on purpose paused.
 *
 * The iframe address must carry `enablejsapi=1`.
 */
export function useYouTubeAutoplay(ref: RefObject<HTMLIFrameElement | null>, key?: string) {
  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;

    let stopped = false;
    let boot = 0;
    let after = 0;
    const gestures: (keyof WindowEventMap)[] = ["pointerdown", "touchstart", "keydown", "scroll"];

    const send = (func: string) => {
      const win = frame.contentWindow;
      if (!win) return;
      win.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
      win.postMessage(JSON.stringify({ event: "command", func, args: [], id: 1 }), "*");
    };

    const start = () => {
      send("mute");
      send("playVideo");
    };

    const stop = () => {
      if (stopped) return;
      stopped = true;
      window.clearInterval(boot);
      window.clearTimeout(after);
      gestures.forEach((name) => window.removeEventListener(name, onGesture));
      window.removeEventListener("message", onMessage);
    };

    // One touch is enough: it starts a held-back video.
    const onGesture = () => {
      start();
      window.clearTimeout(after);
      after = window.setTimeout(() => {
        if (!stopped) start();
      }, 700);
    };

    // The player posts its state back; playerState 1 means it is playing.
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.contentWindow || typeof e.data !== "string") return;
      if (/"playerState":\s*1\b/.test(e.data)) stop();
    };

    start();
    // The player boots slowly on phones, so ask again for the first few seconds.
    let tries = 0;
    boot = window.setInterval(() => {
      tries += 1;
      if (tries > 10) {
        window.clearInterval(boot);
        return;
      }
      start();
    }, 500);

    gestures.forEach((name) => window.addEventListener(name, onGesture, { passive: true }));
    window.addEventListener("message", onMessage);

    return stop;
  }, [ref, key]);
}
