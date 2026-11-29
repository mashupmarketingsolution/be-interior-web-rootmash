import { useCallback, useEffect, useState } from "react";
import { useClient } from "sanity";

export type Lead = {
  _id: string; _rev?: string; _createdAt?: string; receivedAt?: string; name?: string; email?: string; phone?: string;
  status?: string; assignedTo?: string; followUpAt?: string; internalNotes?: string; projectInfo?: string;
};
export const STATUSES = ["new", "contacted", "quoted", "won", "lost"] as const;
export const statusLabel: Record<string, string> = { new: "New", contacted: "Contacted", quoted: "Quotation sent", won: "Won", lost: "Lost" };
export const statusTone: Record<string, "primary" | "caution" | "positive" | "critical" | "default"> = { new: "primary", contacted: "caution", quoted: "caution", won: "positive", lost: "default" };

export const leadId = (lead: Lead) => lead._id.replace(/^drafts\./, "");
export const leadStatus = (lead: Lead) => lead.status || "new";
export const formatDate = (value?: string) => value ? new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }) : "";
export const leadDate = (lead: Lead) => formatDate(lead.receivedAt || lead._createdAt) || "date unknown";
export const plural = (n: number) => `${n} ${n === 1 ? "enquiry" : "enquiries"}`;

/** 01XXXXXXXXX, whatever prefix or spacing was typed. */
export const localPhone = (phone = "") => phone.replace(/\D/g, "").replace(/^(?:00)?88(?=01)/, "");
export const telUrl = (phone?: string) => /^01[3-9]\d{8}$/.test(localPhone(phone)) ? "tel:+88" + localPhone(phone) : undefined;
export const whatsappUrl = (phone?: string) => /^01[3-9]\d{8}$/.test(localPhone(phone)) ? "https://wa.me/88" + localPhone(phone) : undefined;

/** Won and lost enquiries need no further follow-up. */
export function followUpState(lead: Lead, now = new Date()): "overdue" | "today" | "upcoming" | undefined {
  if (!lead.followUpAt || ["won", "lost"].includes(leadStatus(lead))) return undefined;
  const at = new Date(lead.followUpAt).getTime();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  return at < start ? "overdue" : at < end ? "today" : "upcoming";
}

/** Enquiries are stored as drafts, so the raw perspective is required; the draft wins when both exist. */
export function mergeLeads(records: Lead[]): Lead[] {
  const map = new Map<string, Lead>();
  for (const row of records) if (!row._id.startsWith("versions.") && (row._id.startsWith("drafts.") || !map.has(leadId(row)))) map.set(leadId(row), row);
  return [...map.values()];
}

const QUERY = '*[_type == "leads"] | order(coalesce(receivedAt,_createdAt) desc){_id,_rev,_createdAt,receivedAt,name,email,phone,status,assignedTo,followUpAt,internalNotes,projectInfo}';

export function useLeads() {
  const client = useClient({ apiVersion: "2026-06-03" });
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const load = useCallback(async () => {
    try {
      setLeads(mergeLeads(await client.fetch<Lead[]>(QUERY, {}, { perspective: "raw" })));
      setError(false);
    } catch { setError(true); } finally { setLoading(false); }
  }, [client]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Loads authenticated remote records asynchronously.
    void load();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sub = client.listen('*[_type == "leads"]', {}, { includeResult: false, visibility: "query" }).subscribe({
      next: () => { clearTimeout(timer); timer = setTimeout(() => void load(), 500); },
      // Live updates are a convenience; the Refresh button still works without them.
      error: () => undefined,
    });
    return () => { clearTimeout(timer); sub.unsubscribe(); };
  }, [client, load]);
  return { client, leads, loading, error, load };
}
