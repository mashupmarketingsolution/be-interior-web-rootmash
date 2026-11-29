import { useState } from "react";
import type { SanityClient } from "sanity";
import { Box, Button, Card, Dialog, Flex, Grid, Select, Stack, Text, TextArea, TextInput } from "@sanity/ui";
import { STATUSES, leadDate, leadStatus, statusLabel, telUrl, whatsappUrl, type Lead } from "../leads";

const toInput = (value?: string) => {
  if (!value) return "";
  const d = new Date(value), p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const inDays = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(10, 0, 0, 0); return toInput(d.toISOString()); };

export function LeadEditor({ lead, client, onClose, onSaved }: { lead: Lead; client: SanityClient; onClose: () => void; onSaved: () => void }) {
  const initial = { status: leadStatus(lead), assignedTo: lead.assignedTo || "", followUpAt: toInput(lead.followUpAt), internalNotes: lead.internalNotes || "" };
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [error, setError] = useState("");
  const keys = Object.keys(initial) as (keyof typeof initial)[];
  const changed = keys.filter(k => form[k] !== initial[k]);
  const edit = (patch: Partial<typeof initial>) => { setConfirmClose(false); setForm(prev => ({ ...prev, ...patch })); };
  const close = () => { if (saving) return; if (changed.length && !confirmClose) setConfirmClose(true); else onClose(); };

  async function save() {
    setSaving(true); setError("");
    const set: Record<string, string> = {}, unset: string[] = [];
    for (const k of changed) {
      const value = form[k].trim();
      if (!value) unset.push(k);
      else set[k] = k === "followUpAt" ? new Date(value).toISOString() : value;
    }
    try {
      let patch = client.patch(lead._id).set(set).unset(unset);
      // Refuse to overwrite a colleague's newer edit.
      if (lead._rev) patch = patch.ifRevisionId(lead._rev);
      await patch.commit({ visibility: "sync" });
      onSaved();
    } catch (e) {
      setError((e as { statusCode?: number }).statusCode === 409
        ? "Someone else changed this enquiry while it was open. Copy your notes, close this window and open it again."
        : "Could not save. Check your connection and that your Studio account has edit access, then try again.");
      setSaving(false);
    }
  }

  const tel = telUrl(lead.phone), wa = whatsappUrl(lead.phone);
  return <Dialog id="lead-editor" width={1} header={lead.name || "Enquiry"} onClose={close} footer={
    <Flex gap={3} padding={3} justify="flex-end" align="center" wrap="wrap">
      {confirmClose && <Text size={1}>You have unsaved changes.</Text>}
      <Button mode="ghost" tone={confirmClose ? "critical" : "default"} text={confirmClose ? "Discard changes" : "Close"} disabled={saving} onClick={close} />
      <Button tone="primary" text={saving ? "Saving…" : "Save"} disabled={saving || !changed.length} onClick={() => void save()} />
    </Flex>}>
    <Box padding={4}><Stack space={4}>
      <Stack space={3}>
        <Text weight="semibold">{lead.phone || "No phone"}</Text>
        <Text size={1} muted>{[lead.email, "Received " + leadDate(lead)].filter(Boolean).join(" · ")}</Text>
        <Flex gap={2} wrap="wrap">
          {tel && <Button as="a" href={tel} text="Call" mode="ghost" />}
          {wa && <Button as="a" href={wa} target="_blank" rel="noopener noreferrer" text="WhatsApp" mode="ghost" tone="positive" />}
        </Flex>
      </Stack>
      <Card padding={3} radius={2} tone="transparent" border><Stack space={3}><Text size={1} weight="semibold">Project details</Text><Text size={1} style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{lead.projectInfo || "None given"}</Text></Stack></Card>
      {error && <Card padding={3} tone="critical" radius={2} role="alert"><Text size={1}>{error}</Text></Card>}
      <Grid columns={[1, 1, 2]} gap={4}>
        <Stack space={2}><Text as="label" htmlFor="lead-status" size={1} weight="semibold">Status</Text><Select id="lead-status" value={form.status} onChange={e => edit({ status: e.currentTarget.value })}>{STATUSES.map(s => <option key={s} value={s}>{statusLabel[s]}</option>)}</Select></Stack>
        <Stack space={2}><Text as="label" htmlFor="lead-assigned" size={1} weight="semibold">Assigned to</Text><TextInput id="lead-assigned" value={form.assignedTo} onChange={e => edit({ assignedTo: e.currentTarget.value })} /></Stack>
      </Grid>
      <Stack space={2}>
        <Text as="label" htmlFor="lead-follow" size={1} weight="semibold">Next follow-up</Text>
        <TextInput id="lead-follow" type="datetime-local" value={form.followUpAt} onChange={e => edit({ followUpAt: e.currentTarget.value })} />
        <Flex gap={2} wrap="wrap">{([["Tomorrow", 1], ["In 3 days", 3], ["In 1 week", 7]] as const).map(([label, days]) => <Button key={label} mode="ghost" fontSize={1} padding={2} text={label} onClick={() => edit({ followUpAt: inDays(days) })} />)}{form.followUpAt && <Button mode="bleed" fontSize={1} padding={2} text="Clear" onClick={() => edit({ followUpAt: "" })} />}</Flex>
      </Stack>
      <Stack space={2}><Text as="label" htmlFor="lead-notes" size={1} weight="semibold">Internal notes</Text><TextArea id="lead-notes" rows={5} value={form.internalNotes} onChange={e => edit({ internalNotes: e.currentTarget.value })} /></Stack>
    </Stack></Box>
  </Dialog>;
}
