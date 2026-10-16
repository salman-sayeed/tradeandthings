"use client";

import { useEffect, useState } from "react";
import { buttonClass, primaryButtonClass } from "../../components/classes";
import { unlockSound } from "../sound";

type Result = { error: string | null };
type Props = {
  vapidPublicKey: string | null;
  save: (subscription: unknown) => Promise<Result>;
  remove: (endpoint: string) => Promise<Result>;
  isSaved: (endpoint: string) => Promise<boolean>;
  test: () => Promise<Result & { sent: number }>;
};

type Status = "checking" | "unsupported" | "not_set_up" | "blocked" | "off" | "on";

const SW_PATH = "/admin-sw.js";
const SW_SCOPE = "/admin";

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function currentSubscription() {
  const registration = await navigator.serviceWorker.getRegistration(SW_SCOPE);
  return registration ? registration.pushManager.getSubscription() : null;
}

/** "Turn on order alerts" for this device (ADMIN.md 4.2). One tap per device; off again per device. */
export function AlertSwitch({ vapidPublicKey, save, remove, isSaved, test }: Props) {
  const [status, setStatus] = useState<Status>("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setStatus("unsupported");
      if (!vapidPublicKey) return setStatus("not_set_up");
      if (Notification.permission === "denied") return setStatus("blocked");
      const subscription = await currentSubscription();
      setStatus(subscription && (await isSaved(subscription.endpoint)) ? "on" : "off");
    })();
  }, [vapidPublicKey, isSaved]);

  const turnOn = async () => {
    unlockSound(); // this tap also lets the panel chime play
    setBusy(true);
    setMessage("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "blocked" : "off");
        return;
      }
      const registration = await navigator.serviceWorker.register(SW_PATH, { scope: SW_SCOPE });
      await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidPublicKey!) }));
      const result = await save(subscription.toJSON());
      if (result.error) setMessage(result.error);
      else setStatus("on");
    } catch {
      setMessage("This browser could not turn alerts on.");
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    setMessage("");
    try {
      const subscription = await currentSubscription();
      if (subscription) {
        await remove(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setStatus("off");
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    setBusy(true);
    const result = await test();
    setMessage(result.error ?? `Test alert sent to ${result.sent} device(s).`);
    setBusy(false);
  };

  const text: Record<Status, string> = {
    checking: "Checking this device…",
    unsupported: "This browser cannot show order alerts. On iPhone, add the admin site to the Home Screen first (iOS 16.4 or later).",
    not_set_up: "Order alerts are not set up on this site yet (VAPID keys).",
    blocked: "Notifications are blocked for this site. Allow them in the browser settings, then reload.",
    off: "Order alerts are off on this device.",
    on: "Order alerts are on for this device.",
  };

  return (
    <div className="flex flex-col gap-2 text-sm">
      <p>{text[status]}</p>
      <div className="flex flex-wrap gap-3">
        {status === "off" ? <button type="button" onClick={turnOn} disabled={busy} className={primaryButtonClass}>Turn on order alerts</button> : null}
        {status === "on" ? (
          <>
            <button type="button" onClick={sendTest} disabled={busy} className={buttonClass}>Send a test alert</button>
            <button type="button" onClick={turnOff} disabled={busy} className={buttonClass}>Turn off on this device</button>
          </>
        ) : null}
      </div>
      {message ? <p role="status" className="text-text-muted">{message}</p> : null}
    </div>
  );
}
