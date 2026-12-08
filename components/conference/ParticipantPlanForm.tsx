"use client";

import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { saveParticipantPlans } from "@/app/(dashboard)/dashboard/plan-actions";

function SubmitButton({ ready }: { ready: boolean }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={!ready || pending}
    className="justify-self-start rounded bg-teal-deep px-5 py-3 font-semibold text-white transition-colors hover:bg-teal disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-teal-deep">
    {pending ? "Saving…" : "Save Plans and Review"}
  </button>;
}

export function ParticipantPlanForm({ children, requiredChoices, initialReady, invitation }: {
  children: ReactNode; requiredChoices: string[]; initialReady: boolean; invitation: boolean;
}) {
  const [ready, setReady] = useState(initialReady);
  return <form action={saveParticipantPlans} className="mt-5 grid gap-4 text-sm"
    onChange={event => {
      const data = new FormData(event.currentTarget);
      const phone = String(data.get("phone") ?? "").trim();
      setReady(Boolean(phone) && phone.length <= 40 &&
        requiredChoices.every(name => ["yes", "no"].includes(String(data.get(name)))) &&
        (!invitation || data.get("acceptInvite") === "yes"));
    }}>
    {children}
    <SubmitButton ready={ready} />
    {!ready && <p className="text-sm text-ink-soft" role="status">Answer every question and complete your contact details to continue.</p>}
  </form>;
}
