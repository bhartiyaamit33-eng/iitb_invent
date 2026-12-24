import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { processConferenceApplication } from "@/lib/conference-submit";
import {
  REGISTRATION_PAUSED_MESSAGE,
  isConferenceRegistrationPaused,
} from "@/lib/registration-pause";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Public apply endpoint. JSON rather than a Server Action so submit works
 * behind the Cloudflare Worker (Host origin.iitbinvent.com vs public site).
 */
export async function POST(req: Request) {
  try {
    if (isConferenceRegistrationPaused()) {
      return NextResponse.json(
        { ok: false, error: REGISTRATION_PAUSED_MESSAGE },
        { status: 403 },
      );
    }
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { ok: false, error: "Please log in to complete registration." },
        { status: 401 },
      );
    }
    const formData = await req.formData();
    const result = await processConferenceApplication(formData);
    if ("error" in result) {
      return NextResponse.json(
        { ok: false, error: result.error },
        { status: 400 },
      );
    }
    const res = NextResponse.json({
      ok: true,
      paymentToken: result.paymentToken,
      feeDue: result.feeDue,
    });
    return res;
  } catch (err) {
    console.error("[api/conference/apply]", err);
    return NextResponse.json(
      {
        ok: false,
        error: "Could not complete your registration. Please try again.",
      },
      { status: 500 },
    );
  }
}
