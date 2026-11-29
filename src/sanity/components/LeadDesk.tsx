import { useState } from "react";
import { Badge, Box, Button, Card, Checkbox, Dialog, Flex, Select, Stack, Text, TextInput } from "@sanity/ui";
import { followUpState, formatDate, leadDate, leadId, leadStatus, localPhone, plural, statusLabel, statusTone, telUrl, useLeads, whatsappUrl, STATUSES, type Lead } from "../leads";
import { LeadEditor } from "./LeadEditor";

const BATCH = 50;
const VIEWS = [["all", "All"], ["overdue", "Overdue"], ["today", "Follow up today"], ["upcoming", "Upcoming"]] as const;
type View = typeof VIEWS[number][0];
// The Dashboard links straight to a view or status, e.g. ?view=overdue or ?status=new.
const param = (key: string) => typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get(key);
const initialView = (): View => {
  const wanted = param("view");
  return VIEWS.find(([id]) => id === wanted)?.[0] || "all";
};

export function LeadDesk() {
  const { client, leads, loading, error, load } = useLeads();
  const [view, setView] = useState<View>(initialView);
  const [status, setStatus] = useState(() => STATUSES.find(s => s === param("status")) as string || "");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Lead | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // Snapshot of exactly what the confirmation lists, so a lead arriving meanwhile is never included.
  const [pending, setPending] = useState<Lead[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const inView = (l: Lead, v: View) => v === "all" || followUpState(l) === v;
  const phoneCounts = new Map<string, number>();
  for (const l of leads) { const p = localPhone(l.phone); if (p) phoneCounts.set(p, (phoneCounts.get(p) || 0) + 1); }
  const text = search.trim().toLowerCase();
  const digits = /^[\d\s+()-]+$/.test(text) ? localPhone(text) : "";
  const visible = leads.filter(l => inView(l, view) && (!status || leadStatus(l) === status) && (!text
    || [l.name, l.email, l.phone, l.projectInfo, l.assignedTo, l.internalNotes].some(v => v?.toLowerCase().includes(text))
    || (digits !== "" && localPhone(l.phone).includes(digits))));
  if (view !== "all") visible.sort((a, b) => (a.followUpAt || "").localeCompare(b.followUpAt || ""));
  // Only rows on screen can be deleted; a selection hidden by the filter is ignored.
  const chosen = visible.filter(l => selected.has(leadId(l)));
  const allChosen = visible.length > 0 && chosen.length === visible.length;

  function toggle(id: string) { setSelected(prev => { const next = new Set(prev); if (!next.delete(id)) next.add(id); return next; }); }
  function ask(rows: Lead[]) { setNotice(""); setDeleteError(""); setPending(rows); }
  async function remove() {
    setDeleting(true); setDeleteError(""); let done = 0;
    try {
      for (let i = 0; i < pending.length; i += BATCH) {
        const rows = pending.slice(i, i + BATCH); const tx = client.transaction();
        // An enquiry may exist as a draft, a published document, or both.
        for (const row of rows) tx.delete(leadId(row)).delete("drafts." + leadId(row));
        await tx.commit({ visibility: "sync" });
        done += rows.length;
      }
      setNotice(`${plural(done)} deleted.`); setSelected(new Set()); setPending([]);
    } catch {
      setPending(pending.slice(done));
      setDeleteError(`${done ? `${done} deleted, but the rest` : "Nothing was deleted. The enquiries"} could not be deleted. Check your connection and that your Studio account has edit access, then try again.`);
    } finally { await load(); setDeleting(false); }
  }
  function download(rows: Lead[]) {
    const keys: (keyof Lead)[] = ["name", "email", "phone", "receivedAt", "status", "assignedTo", "followUpAt", "projectInfo", "internalNotes"];
    const cell = (v: unknown) => { let s = String(v ?? ""); if (/^[=+@\-\t\r]/.test(s)) s = "'" + s; return '"' + s.replaceAll('"', '""') + '"'; };
    const csv = "﻿" + [keys.join(","), ...rows.map(l => keys.map(k => cell(l[k])).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "be-interior-enquiries.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <Card padding={[3, 3, 4]} height="fill" overflow="auto"><Stack space={4} style={{ maxWidth: 1100, margin: "0 auto" }}>
    <Flex gap={3} align="center" justify="space-between" wrap="wrap">
      <Text as="h1" size={3} weight="bold">Enquiries & follow-up</Text>
      <Flex gap={2} wrap="wrap"><Button mode="ghost" text="Refresh" onClick={() => void load()} /><Button mode="ghost" text="Download CSV" disabled={!visible.length} onClick={() => download(visible)} /></Flex>
    </Flex>
    <Flex gap={2} wrap="wrap">{VIEWS.map(([id, label]) => <Button key={id} mode={view === id ? "default" : "ghost"} tone={id === "overdue" && leads.some(l => inView(l, id)) ? "critical" : view === id ? "primary" : "default"} aria-pressed={view === id} text={`${label} (${leads.filter(l => inView(l, id)).length})`} onClick={() => setView(id)} />)}</Flex>
    <Flex gap={2} wrap="wrap">
      <Box flex={1} style={{ minWidth: 220 }}><TextInput aria-label="Search enquiries" placeholder="Search name, phone, email or notes" value={search} onChange={e => setSearch(e.currentTarget.value)} /></Box>
      <Box style={{ minWidth: 180 }}><Select aria-label="Status" value={status} onChange={e => setStatus(e.currentTarget.value)}><option value="">Any status</option>{STATUSES.map(s => <option key={s} value={s}>{statusLabel[s]}</option>)}</Select></Box>
    </Flex>
    {error && <Card padding={3} tone="critical" radius={2} role="alert"><Text size={1}>Unable to load enquiries. Check your Studio login.</Text></Card>}
    {notice && <Card padding={3} tone="positive" radius={2} role="status"><Text size={1}>{notice}</Text></Card>}
    <Flex gap={4} align="center" wrap="wrap">
      <Flex as="label" gap={2} align="center"><Checkbox checked={allChosen} indeterminate={chosen.length > 0 && !allChosen} disabled={!visible.length} onChange={() => setSelected(allChosen ? new Set() : new Set(visible.map(leadId)))} /><Text size={1}>Select all shown</Text></Flex>
      <Text size={1} muted>{loading ? "Loading…" : plural(visible.length)}</Text>
      {chosen.length > 0 && <Button tone="critical" text={`Delete selected (${chosen.length})`} onClick={() => ask(chosen)} />}
    </Flex>
    {!loading && !error && !visible.length && <Card padding={5} border radius={2}><Text align="center" muted>{leads.length ? "No enquiries match this view." : "No enquiries yet. New ones appear here automatically."}</Text></Card>}
    {visible.map(l => {
      const id = leadId(l), state = followUpState(l), tel = telUrl(l.phone), wa = whatsappUrl(l.phone), name = l.name || "Enquiry", repeats = phoneCounts.get(localPhone(l.phone)) || 0;
      return <Card key={id} padding={3} border radius={2} tone={selected.has(id) ? "caution" : "default"}><Flex gap={3} align="flex-start">
        <Checkbox aria-label={`Select ${name}`} checked={selected.has(id)} onChange={() => toggle(id)} />
        <Flex flex={1} gap={3} wrap="wrap" style={{ minWidth: 0 }}>
          <Box flex={1} style={{ minWidth: 200 }}><Stack space={3}>
            <Flex gap={2} align="center" wrap="wrap"><Text weight="semibold" style={{ overflowWrap: "anywhere" }}>{name}</Text><Badge tone={statusTone[leadStatus(l)] || "default"}>{statusLabel[leadStatus(l)] || leadStatus(l)}</Badge>{state === "overdue" && <Badge tone="critical">Overdue</Badge>}{state === "today" && <Badge tone="caution">Follow up today</Badge>}{repeats > 1 && <Badge>Same phone × {repeats}</Badge>}</Flex>
            <Text size={1} style={{ overflowWrap: "anywhere" }}>{[l.phone, l.email].filter(Boolean).join(" · ")}</Text>
            <Text size={1} muted>{["Received " + leadDate(l), l.followUpAt && "Follow-up " + formatDate(l.followUpAt), l.assignedTo && "Assigned to " + l.assignedTo].filter(Boolean).join(" · ")}</Text>
            {l.projectInfo && <Text size={1} muted textOverflow="ellipsis">{l.projectInfo}</Text>}
          </Stack></Box>
          <Flex gap={2} align="flex-start" wrap="wrap">
            <Button tone="primary" text="Open" aria-label={`Open ${name}`} onClick={() => { setNotice(""); setEditing(l); }} />
            {tel && <Button as="a" href={tel} mode="ghost" text="Call" aria-label={`Call ${name}`} />}
            {wa && <Button as="a" href={wa} target="_blank" rel="noopener noreferrer" mode="ghost" tone="positive" text="WhatsApp" aria-label={`WhatsApp ${name}`} />}
            <Button mode="bleed" tone="critical" text="Delete" aria-label={`Delete ${name}`} onClick={() => ask([l])} />
          </Flex>
        </Flex>
      </Flex></Card>;
    })}
  </Stack>
  {editing && <LeadEditor key={editing._id} lead={editing} client={client} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setNotice("Enquiry saved."); void load(); }} />}
  {pending.length > 0 && <Dialog id="delete-enquiries" width={1} header={`Delete ${plural(pending.length)}?`} onClose={() => { if (!deleting) setPending([]); }} footer={<Flex gap={3} padding={3} justify="flex-end" wrap="wrap"><Button mode="ghost" text="Download backup CSV" disabled={deleting} onClick={() => download(pending)} /><Button mode="ghost" text="Cancel" disabled={deleting} onClick={() => setPending([])} /><Button tone="critical" text={deleting ? "Deleting…" : "Delete permanently"} disabled={deleting} onClick={() => void remove()} /></Flex>}>
    <Box padding={4}><Stack space={4}><Text size={1}>This removes the enquiry together with its follow-up date, status and notes. It cannot be undone here. Download a backup CSV first if you may need it.</Text>{deleteError && <Card padding={3} tone="critical" radius={2} role="alert"><Text size={1}>{deleteError}</Text></Card>}<Stack space={3}>{pending.map(l => <Text key={leadId(l)} size={1}>{l.name || "Enquiry"} · {l.phone || "no phone"} · {statusLabel[leadStatus(l)] || leadStatus(l)} · {leadDate(l)}</Text>)}</Stack></Stack></Box>
  </Dialog>}
  </Card>;
}
