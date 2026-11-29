"use client";
import { useEffect, useState } from "react";
import { Badge, Box, Button, Card, Flex, Grid, Stack, Text } from "@sanity/ui";
import { followUpState, formatDate, leadDate, leadId, leadStatus, statusLabel, statusTone, useLeads, type Lead } from "../leads";

const STUDIO = "/beinterior/studio";

function Stat({ label, value, tone, href }: { label: string; value: string | number; tone?: "critical" | "caution" | "positive" | "primary"; href?: string }) {
  const body = <Stack space={3}><Text size={1} muted>{label}</Text><Text size={4} weight="bold">{value}</Text></Stack>;
  return href ? <Card as="a" href={href} padding={4} radius={2} border tone={tone} data-as="a">{body}</Card> : <Card padding={4} radius={2} border tone={tone}>{body}</Card>;
}

function LeadRows({ rows, empty, detail }: { rows: Lead[]; empty: string; detail: (lead: Lead) => string }) {
  if (!rows.length) return <Text size={1} muted>{empty}</Text>;
  return <Stack space={2}>{rows.map(l => <Card key={leadId(l)} padding={3} radius={2} border><Flex gap={3} align="center" justify="space-between" wrap="wrap">
    <Stack space={2}><Text size={1} weight="semibold">{l.name || "Enquiry"}</Text><Text size={1} muted>{[l.phone, detail(l)].filter(Boolean).join(" · ")}</Text></Stack>
    <Badge tone={statusTone[leadStatus(l)] || "default"}>{statusLabel[leadStatus(l)] || leadStatus(l)}</Badge>
  </Flex></Card>)}</Stack>;
}

export function CustomStatsWidget() {
  const { client, leads, loading, error, load } = useLeads();
  const [content, setContent] = useState<{ home: number; office: number; blogs: number; reviews: number } | null>(null);
  useEffect(() => {
    let active = true;
    client.fetch<{ home: number; office: number; blogs: number; reviews: number }>('{"home":count(*[_type=="home-projects"]),"office":count(*[_type=="office-projects"]),"blogs":count(*[_type=="blogs"]),"reviews":count(*[_type=="clients"])}', {}, { perspective: "published" })
      .then(value => { if (active) setContent(value); }).catch(() => undefined);
    return () => { active = false; };
  }, [client]);

  const of = (status: string) => leads.filter(l => leadStatus(l) === status).length;
  const due = leads.filter(l => ["overdue", "today"].includes(followUpState(l) || "")).sort((a, b) => (a.followUpAt || "").localeCompare(b.followUpAt || ""));
  const overdue = due.filter(l => followUpState(l) === "overdue").length;
  const closed = of("won") + of("lost");
  // Never present zero while the real figure is unknown.
  const show = (value: string | number) => loading || error ? "—" : value;
  const projects = (value?: number) => value ?? "—";

  return <Card padding={4} radius={3} border><Stack space={5}>
    <Flex gap={3} align="center" justify="space-between" wrap="wrap"><Text as="h2" size={3} weight="bold">Be Interior overview</Text><Flex gap={2} wrap="wrap"><Button as="a" href={`${STUDIO}/enquiries`} tone="primary" text="Open enquiries" /><Button as="a" href="/" target="_blank" rel="noopener noreferrer" mode="ghost" text="View website" /></Flex></Flex>
    {error && <Card padding={3} tone="critical" radius={2} role="alert"><Flex gap={3} align="center" justify="space-between" wrap="wrap"><Text size={1}>Unable to load enquiries. Check your Studio login.</Text><Button mode="ghost" text="Try again" onClick={() => void load()} /></Flex></Card>}
    <Grid columns={[2, 2, 3, 6]} gap={3}>
      <Stat label="Overdue" value={show(overdue)} tone={overdue ? "critical" : undefined} href={`${STUDIO}/enquiries?view=overdue`} />
      <Stat label="Follow up today" value={show(due.length - overdue)} tone={due.length > overdue ? "caution" : undefined} href={`${STUDIO}/enquiries?view=today`} />
      <Stat label="New" value={show(of("new"))} href={`${STUDIO}/enquiries?status=new`} />
      <Stat label="Quotation sent" value={show(of("quoted"))} href={`${STUDIO}/enquiries?status=quoted`} />
      <Stat label={closed && !error ? `Won (${Math.round(of("won") / closed * 100)}% of closed)` : "Won"} value={show(of("won"))} href={`${STUDIO}/enquiries?status=won`} />
      <Stat label="Total enquiries" value={show(leads.length)} href={`${STUDIO}/enquiries`} />
    </Grid>
    <Grid columns={[1, 1, 1, 2]} gap={5}>
      <Stack space={3}><Text size={1} weight="semibold">Follow-ups due</Text>{!loading && !error && <LeadRows rows={due.slice(0, 5)} empty="Nothing due today." detail={l => formatDate(l.followUpAt)} />}</Stack>
      <Stack space={3}><Text size={1} weight="semibold">Latest enquiries</Text>{!loading && !error && <LeadRows rows={leads.slice(0, 5)} empty="No enquiries yet." detail={leadDate} />}</Stack>
    </Grid>
    <Box><Stack space={3}><Text size={1} weight="semibold">Published content</Text><Grid columns={[2, 2, 4]} gap={3}>
      <Stat label="Home projects" value={projects(content?.home)} href={`${STUDIO}/structure/projects;home-projects`} />
      <Stat label="Office projects" value={projects(content?.office)} href={`${STUDIO}/structure/projects;office-projects`} />
      <Stat label="Blogs" value={projects(content?.blogs)} href={`${STUDIO}/structure/blogs`} />
      <Stat label="Reviews" value={projects(content?.reviews)} href={`${STUDIO}/structure/clients`} />
    </Grid></Stack></Box>
  </Stack></Card>;
}

export const customStatsWidgetPlugin = () => ({
  name: "custom-stats-widget",
  layout: { width: "full" as const },
  component: function component() {
    return <CustomStatsWidget />;
  },
});
