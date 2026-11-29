import { useCallback, useEffect, useState } from "react";
import { useClient } from "sanity";
import { Box, Button, Card, Checkbox, Dialog, Flex, Select, Stack, Text } from "@sanity/ui";
type Lead = {_id:string;_createdAt?:string;receivedAt?:string;name?:string;email?:string;phone?:string;status?:string;assignedTo?:string;followUpAt?:string;internalNotes?:string;projectInfo?:string};
const BATCH=50;
const leadId=(lead:Lead)=>lead._id.replace(/^drafts\./,"");
const leadDate=(lead:Lead)=>{const date=lead.receivedAt||lead._createdAt;return date?new Date(date).toLocaleString():"date unknown";};
const plural=(n:number)=>`${n} ${n===1?"enquiry":"enquiries"}`;
export function LeadDesk(){
 const client=useClient({apiVersion:"2026-06-03"});const [leads,setLeads]=useState<Lead[]>([]);const [status,setStatus]=useState("");const [error,setError]=useState(false);
 const [selected,setSelected]=useState<Set<string>>(new Set());
 // Snapshot of exactly what the confirmation lists, so a lead arriving meanwhile is never included.
 const [pending,setPending]=useState<Lead[]>([]);const [deleting,setDeleting]=useState(false);const [notice,setNotice]=useState("");const [deleteError,setDeleteError]=useState("");
 const load=useCallback(async()=>{try{const records=await client.fetch<Lead[]>('*[_type == "leads"] | order(coalesce(receivedAt,_createdAt) desc){_id,_createdAt,receivedAt,name,email,phone,status,assignedTo,followUpAt,internalNotes,projectInfo}',{},{perspective:"raw"});const map=new Map<string,Lead>();for(const row of [...records.filter(r=>!r._id.startsWith("drafts.")),...records.filter(r=>r._id.startsWith("drafts."))])map.set(leadId(row),row);setLeads([...map.values()]);setError(false);}catch{setError(true);}},[client]);
 // eslint-disable-next-line react-hooks/set-state-in-effect -- Loads authenticated remote records asynchronously.
 useEffect(()=>{void load();},[load]);const visible=leads.filter(l=>!status||(l.status||"new")===status);
 // Only rows on screen can be deleted; a selection hidden by the filter is ignored.
 const chosen=visible.filter(l=>selected.has(leadId(l)));const allChosen=visible.length>0&&chosen.length===visible.length;
 function toggle(id:string){setSelected(prev=>{const next=new Set(prev);if(!next.delete(id))next.add(id);return next;});}
 function ask(rows:Lead[]){setNotice("");setDeleteError("");setPending(rows);}
 async function remove(){
  setDeleting(true);setDeleteError("");let done=0;
  try{
   for(let i=0;i<pending.length;i+=BATCH){
    const rows=pending.slice(i,i+BATCH);const tx=client.transaction();
    // An enquiry may exist as a draft, a published document, or both.
    for(const row of rows)tx.delete(leadId(row)).delete("drafts."+leadId(row));
    await tx.commit({visibility:"sync"});
    done+=rows.length;
   }
   setNotice(`${plural(done)} deleted.`);setSelected(new Set());setPending([]);
  }catch{
   setPending(pending.slice(done));
   setDeleteError(`${done?`${done} deleted, but the rest`:"Nothing was deleted. The enquiries"} could not be deleted. Check your connection and that your Studio account has edit access, then try again.`);
  }finally{await load();setDeleting(false);}
 }
 function download(rows:Lead[]){const keys:(keyof Lead)[]=["name","email","phone","receivedAt","status","assignedTo","followUpAt","projectInfo","internalNotes"];const cell=(v:unknown)=>{let s=String(v??"");if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};const csv="﻿"+[keys.join(","),...rows.map(l=>keys.map(k=>cell(l[k])).join(","))].join("\r\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="be-interior-enquiries.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <Card padding={4}><Stack space={4}><Text size={3} weight="bold">Enquiries & follow-up</Text><Text size={1}>Open Leads in Content to edit status, assignment, follow-up date and notes. Changes save automatically; do not publish enquiries.</Text><Flex gap={3}><Select value={status} onChange={e=>setStatus(e.currentTarget.value)}><option value="">All enquiries</option>{["new","contacted","quoted","won","lost"].map(s=><option key={s}>{s}</option>)}</Select><Button text="Refresh" onClick={()=>void load()}/><Button text="Download filtered CSV" onClick={()=>download(visible)}/></Flex>{error&&<Text>Unable to load enquiries. Check your Studio login.</Text>}<Text>{visible.length} enquiries</Text>
  <Flex gap={4} align="center" wrap="wrap"><Flex as="label" gap={2} align="center"><Checkbox checked={allChosen} indeterminate={chosen.length>0&&!allChosen} disabled={!visible.length} onChange={()=>setSelected(allChosen?new Set():new Set(visible.map(leadId)))}/><Text size={1}>Select all shown</Text></Flex><Button tone="critical" text={`Delete selected (${chosen.length})`} disabled={!chosen.length} onClick={()=>ask(chosen)}/></Flex>
  {notice&&<Card padding={3} tone="positive" radius={2} role="status"><Text size={1}>{notice}</Text></Card>}
  {visible.map(l=><Card key={leadId(l)} padding={3} border radius={2} tone={selected.has(leadId(l))?"caution":"default"}><Flex gap={3} align="flex-start"><Checkbox aria-label={`Select ${l.name||"enquiry"}`} checked={selected.has(leadId(l))} onChange={()=>toggle(leadId(l))}/><Box flex={1}><Stack space={2}><Text weight="semibold">{l.name || "Enquiry"} — {l.status || "new"}</Text><Text size={1}>{l.phone} · {l.email}</Text><Text size={1} muted>Received: {leadDate(l)}</Text>{l.assignedTo&&<Text size={1}>Assigned to: {l.assignedTo}</Text>}{l.followUpAt&&<Text size={1}>Follow-up: {new Date(l.followUpAt).toLocaleString()}</Text>}</Stack></Box><Button mode="ghost" tone="critical" text="Delete" aria-label={`Delete ${l.name||"enquiry"}`} onClick={()=>ask([l])}/></Flex></Card>)}</Stack>
  {pending.length>0&&<Dialog id="delete-enquiries" width={1} header={`Delete ${plural(pending.length)}?`} onClose={()=>{if(!deleting)setPending([]);}} footer={<Flex gap={3} padding={3} justify="flex-end" wrap="wrap"><Button mode="ghost" text="Download backup CSV" disabled={deleting} onClick={()=>download(pending)}/><Button mode="ghost" text="Cancel" disabled={deleting} onClick={()=>setPending([])}/><Button tone="critical" text={deleting?"Deleting…":"Delete permanently"} disabled={deleting} onClick={()=>void remove()}/></Flex>}>
   <Box padding={4}><Stack space={4}><Text size={1}>This removes the enquiry together with its follow-up date, status and notes. It cannot be undone here. Download a backup CSV first if you may need it.</Text>{deleteError&&<Card padding={3} tone="critical" radius={2} role="alert"><Text size={1}>{deleteError}</Text></Card>}<Stack space={3}>{pending.map(l=><Text key={leadId(l)} size={1}>{l.name||"Enquiry"} · {l.phone||"no phone"} · {l.status||"new"} · {leadDate(l)}</Text>)}</Stack></Stack></Box>
  </Dialog>}
 </Card>;
}
