"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";

export function ParticipantNotice({ message }: { message: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} aria-labelledby="participant-notice" className="fixed inset-0 m-auto w-[min(90vw,26rem)] rounded-xl border border-line bg-white p-6 shadow-lg backdrop:bg-black/30">
    <h2 id="participant-notice" className="font-display text-2xl">Your conference update</h2>
    <p className="my-4">{message}</p>
    <div className="flex items-center gap-4"><Link href="/dashboard#conference-plans" className="site-btn">Go to dashboard</Link>
    <button type="button" onClick={() => ref.current?.close()}>Close</button></div>
  </dialog>;
}
