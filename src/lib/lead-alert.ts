import nodemailer from "nodemailer";
import type { LeadInput } from "./lead-validation";

// Header values must stay on one line.
const oneLine = (value: string) => value.replace(/[\r\n\t]+/g, " ").trim();

/** Emails the team about a new enquiry. Returns false when alerts are not configured on the server. */
export async function sendLeadAlert(lead: LeadInput, receivedAt: string): Promise<boolean> {
  const user = process.env.LEAD_ALERT_SMTP_USER;
  // Google shows app passwords in groups of four separated by spaces.
  const pass = process.env.LEAD_ALERT_SMTP_PASS?.replace(/\s+/g, "");
  if (!user || !pass) return false;
  const host = process.env.LEAD_ALERT_SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.LEAD_ALERT_SMTP_PORT) || 465;
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://beinterior.com.bd").replace(/\/$/, "");
  const transport = nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: port !== 465, auth: { user, pass }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000 });
  const when = new Date(receivedAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short", hour12: true });
  try {
    // Plain text only: visitor input is never interpreted as HTML.
    await transport.sendMail({
      from: { name: "Be Interior website", address: user },
      to: process.env.LEAD_ALERT_TO || user,
      replyTo: { name: oneLine(lead.name), address: oneLine(lead.email) },
      subject: `New enquiry: ${oneLine(lead.name)} - ${lead.phone}`,
      text: [
        "New enquiry from the website", "",
        `Name: ${oneLine(lead.name)}`, `Phone: ${lead.phone}`, `Email: ${lead.email}`, `Received: ${when} (Dhaka)`, "",
        `Call: tel:+88${lead.phone}`, `WhatsApp: https://wa.me/88${lead.phone}`, "",
        "Project details:", lead.projectInfo, "",
        `Open in Admin: ${site}/beinterior/studio/enquiries`,
      ].join("\n"),
    });
    return true;
  } finally { transport.close(); }
}
