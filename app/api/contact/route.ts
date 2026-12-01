import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { store, type Lead } from "@/lib/db";
import { notifyAdmins } from "@/lib/notify";
import { sendLeadNotification } from "@/lib/email";
import { runTool, aiEnabled } from "@/lib/ai";
import { readJson } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await readJson(req);
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim();
    const message = String(body.message || "").trim();

    if (!name || (!email && !body.phone)) {
      return NextResponse.json(
        { error: "Please provide your name and either an email or phone number." },
        { status: 400 }
      );
    }

    const lead = store.insert<Lead>("leads", {
      name,
      company: body.company ? String(body.company) : null,
      email: email || null,
      phone: body.phone ? String(body.phone) : null,
      service: body.service ? String(body.service) : null,
      message: message || null,
      source: "Website",
      status: "NEW",
      value: 0,
      updatedAt: new Date().toISOString(),
    });

    // Notify staff in-app + email.
    notifyAdmins(
      "New website enquiry",
      `${name}${body.service ? ` - ${body.service}` : ""}`,
      "LEAD",
      "/dashboard/leads"
    );

    const contactEmail = process.env.CONTACT_EMAIL || "info@selectgroup.co.za";
    sendLeadNotification(contactEmail, lead).catch(() => {});

    // Optional AI triage (never blocks the enquiry if AI is unavailable).
    if (aiEnabled()) {
      runTool("triage", {
        name,
        company: body.company,
        email,
        phone: body.phone,
        service: body.service,
        message,
      })
        .then((result) => {
          notifyAdmins(
            "AI triage ready",
            `${name}: ${result.slice(0, 120)}...`,
            "LEAD",
            "/dashboard/leads"
          );
        })
        .catch(() => {});
    }

    return NextResponse.json({ ok: true, id: lead.id });
  } catch (e) {
    console.error("[contact]", e);
    return NextResponse.json(
      { error: "We couldn't submit your enquiry. Please try again." },
      { status: 500 }
    );
  }
}