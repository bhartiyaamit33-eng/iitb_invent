"use server";

import { redirect } from "next/navigation";

/** Participant self-deletion has been disabled; organisers retain their existing controls. */
export async function deleteMyApplicationAction() {
  redirect("/dashboard");
}
