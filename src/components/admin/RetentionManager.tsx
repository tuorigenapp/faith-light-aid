import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FileDown, ArrowDownCircle, ArrowUpCircle, CalendarClock, Check, HeartHandshake, Lock, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { graceState, longDate, type GraceRow } from "@/lib/grace";
import { confirmDeletion } from "@/lib/deletion-confirmation";
import { cn } from "@/lib/utils";

type Tab = "gracia" | "cancelaciones" | "cambios";

/** Control de calidad: período de gracia, cancelaciones con motivo y cambios de plan. */
export function RetentionManager() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("gracia");
  const q = useQuery({
    queryKey: ["admin-retention"],
    queryFn: async () => {
      await supabase.rpc("purge_retention_older_180" as never);
      const [g, c, p] = await Promise.all([
        supabase.from("grace_periods").select("*").order("created_at", { ascending: false }).limit(2000),
        supabase.from("cancellation_surveys").select("*").order("created_at", { ascending: false }).limit(2000),
        supabase.from("plan_change_requests").select("*").order("created_at", { ascending: false }).limit(2000),
      ]);
      const ids = [...new Set([...(g.data ?? []), ...(c.data ?? []), ...(p.data ?? [])].map((r) => r.user_id))];
      const prof = ids.length ? (await supabase.from("profiles").select("id, display_name, full_name, email").in("id", ids)).data ?? [] : [];
      return { grace: (g.data ?? []) as GraceRow[], cancels: c.data ?? [], changes: p.data ?? [], prof: new Map(prof.map((x) => [x.id, x])) };
    },
  });
  const who = (id: string) => {
    const p = q.data?.prof.get(id);
    return { name: p?.display_name || p?.full_name || "Sin nombre", email: p?.email || id.slice(0, 8) };
  };
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-retention"] });

  const setGrace = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Record<string, unknown> }) => {
      const { error } = await supabase.from("grace_periods").update(patch as never).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Período actualizado"); refresh(); },
    onError: () => toast.error("No pudimos actualizar el período"),
  });
  const markChange = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("plan_change_requests").update({ status: "done" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Cambio marcado como hecho"); refresh(); },
  });

  const grace = q.data?.grace ?? [];
  const counts = useMemo(() => {
    const st = grace.map((r) => graceState(r).kind);
    return { req: st.filter((k) => k === "requested").length, act: st.filter((k) => k === "active").length, lock: st.filter((k) => k === "locked").length };
  }, [grace]);
  const finals = (q.data?.cancels ?? []).filter((c) => c.kind !== "grace");

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={HeartHandshake} label="Solicitudes de gracia" value={counts.req} />
        <Stat icon={CalendarClock} label="En período 7/14 días" value={counts.act} />
        <Stat icon={Lock} label="Bloqueados por pago" value={counts.lock} />
        <Stat icon={XCircle} label="Cancelaciones" value={finals.length} />
      </div>
      <RetentionChart grace={grace} cancels={q.data?.cancels ?? []} changes={q.data?.changes ?? []} onPdf={() => exportPdf(grace, q.data?.cancels ?? [], q.data?.changes ?? [], who)} />
      <p className="text-xs text-muted-foreground">Los registros se guardan 180 días y luego se borran solos. Puedes eliminarlos antes manualmente.</p>
      <div role="tablist" className="flex gap-2 overflow-x-auto">
        {([["gracia", "Período de gracia"], ["cancelaciones", "Cancelaciones y motivos"], ["cambios", "Cambios de plan"]] as const).map(([id, l]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("h-10 shrink-0 rounded-full px-4 text-sm font-semibold", tab === id ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>{l}</button>
        ))}
      </div>
      {q.isLoading && <div className="h-40 animate-pulse rounded-[16px] bg-muted" />}

      {tab === "gracia" && !q.isLoading && (
        <div className="space-y-2">
          {grace.length === 0 && <Empty text="Nadie ha pedido período de gracia todavía." />}
          {grace.map((r) => {
            const s = graceState(r);
            const u = who(r.user_id);
            return (
              <article key={r.id} className="rounded-[16px] border border-border/60 bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0"><p className="font-bold">{u.name}</p><p className="text-xs text-muted-foreground">{u.email} · {r.from_plan ?? "sin plan"}</p></div>
                  <span className={cn("rounded-full px-3 py-1 text-xs font-bold", s.kind === "locked" ? "bg-destructive/10 text-destructive" : s.kind === "active" ? (s.warn ? "bg-warning/20 text-foreground" : "bg-primary/10 text-primary") : "bg-muted text-foreground")}>
                    {s.kind === "requested" ? "Pendiente" : s.kind === "active" ? `Día ${s.day} de ${r.days}` : s.kind === "locked" ? `Bloqueado · borra el ${longDate(s.purgeAt)}` : r.status}
                  </span>
                </div>
                <p className="mt-2 rounded-[10px] bg-muted/60 p-2 text-sm">«{r.reason}»</p>
                {r.ends_at && <p className="mt-1 text-xs text-muted-foreground">Termina el {longDate(new Date(r.ends_at))}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Btn onClick={() => setGrace.mutate({ id: r.id, patch: { status: "active", days: 7, starts_at: new Date().toISOString() } })}>Dar 7 días</Btn>
                  <Btn onClick={() => setGrace.mutate({ id: r.id, patch: { status: "active", days: 14, starts_at: new Date().toISOString() } })}>Dar 14 días</Btn>
                  <Btn tone="green" onClick={() => setGrace.mutate({ id: r.id, patch: { status: "resolved" } })}>Pagó · quitar bloqueo</Btn>
                  <button aria-label="Eliminar registro" onClick={async () => { if (await confirmDeletion(`Se eliminará el período de gracia de ${u.name}.`)) { await supabase.from("grace_periods").delete().eq("id", r.id); refresh(); } }} className="grid h-10 w-10 place-items-center rounded-[10px] bg-destructive/10 text-destructive"><Trash2 className="h-4 w-4" /></button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {tab === "cancelaciones" && !q.isLoading && (
        <div className="space-y-2">
          {(q.data?.cancels ?? []).length === 0 && <Empty text="Sin cancelaciones registradas." />}
          {(q.data?.cancels ?? []).map((c) => {
            const u = who(c.user_id);
            return (
              <article key={c.id} className="rounded-[16px] border border-border/60 bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><p className="font-bold">{u.name}</p><p className="text-xs text-muted-foreground">{u.email} · {c.from_plan ?? "sin plan"} · {new Date(c.created_at).toLocaleDateString("es")}</p></div>
                  <span className={cn("rounded-full px-3 py-1 text-xs font-bold", c.kind === "grace" ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive")}>{c.kind === "grace" ? "Pidió gracia" : "Cancelación definitiva"}</span>
                </div>
                <p className="mt-2 text-sm font-semibold">{c.reason}</p>
                {c.comment && <p className="mt-1 rounded-[10px] bg-muted/60 p-2 text-sm">«{c.comment}»</p>}
                <div className="mt-3 flex justify-end"><button aria-label="Eliminar cancelación" onClick={async () => { if (await confirmDeletion(`Se eliminará la cancelación de ${u.name}.`)) { await supabase.from("cancellation_surveys").delete().eq("id", c.id); refresh(); } }} className="grid h-10 w-10 place-items-center rounded-[10px] bg-destructive/10 text-destructive"><Trash2 className="h-4 w-4" /></button></div>
              </article>
            );
          })}
        </div>
      )}

      {tab === "cambios" && !q.isLoading && (
        <div className="space-y-2">
          {(q.data?.changes ?? []).length === 0 && <Empty text="Nadie ha pedido cambio de plan." />}
          {(q.data?.changes ?? []).map((c) => {
            const u = who(c.user_id);
            const Up = c.direction === "up" ? ArrowUpCircle : ArrowDownCircle;
            return (
              <article key={c.id} className="flex flex-wrap items-center gap-3 rounded-[16px] border border-border/60 bg-card p-4">
                <Up className={cn("h-6 w-6", c.direction === "up" ? "text-primary" : "text-muted-foreground")} />
                <div className="min-w-0 flex-1"><p className="font-bold">{u.name}</p><p className="text-xs text-muted-foreground">{u.email} · {c.from_plan ?? "sin plan"} → <b>{c.to_plan}</b> ({c.direction === "up" ? "superior" : "inferior"})</p></div>
                {c.status === "done" ? <span className="flex items-center gap-1 text-xs font-bold text-primary"><Check className="h-4 w-4" />Hecho</span> : <Btn onClick={() => markChange.mutate(c.id)}>Marcar hecho</Btn>}
                <button aria-label="Eliminar cambio" onClick={async () => { if (await confirmDeletion(`Se eliminará el cambio de plan de ${u.name}.`)) { await supabase.from("plan_change_requests").delete().eq("id", c.id); refresh(); } }} className="grid h-10 w-10 place-items-center rounded-[10px] bg-destructive/10 text-destructive"><Trash2 className="h-4 w-4" /></button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Lock; label: string; value: number }) {
  return <div className="rounded-[16px] border border-border/60 bg-card p-3"><Icon className="h-5 w-5 text-primary" /><p className="mt-1 font-display text-2xl font-bold">{value}</p><p className="text-xs text-muted-foreground">{label}</p></div>;
}
function Btn({ children, onClick, tone }: { children: React.ReactNode; onClick: () => void; tone?: "green" }) {
  return <button onClick={onClick} className={cn("h-10 rounded-[10px] px-3 text-sm font-semibold", tone === "green" ? "bg-cta-green text-cta-green-foreground" : "bg-primary/10 text-primary")}>{children}</button>;
}
function Empty({ text }: { text: string }) {
  return <p className="rounded-[16px] bg-muted/60 p-6 text-center text-sm text-muted-foreground">{text}</p>;
}

type Row = { created_at: string; kind?: string | null };
type Gran = "dia" | "semana" | "mes";
function bucketKey(d: Date, g: Gran) {
  if (g === "mes") return d.toLocaleDateString("es", { month: "short", year: "2-digit" });
  if (g === "semana") { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return "Sem " + x.toLocaleDateString("es", { day: "numeric", month: "short" }); }
  return d.toLocaleDateString("es", { day: "numeric", month: "short" });
}
function buildSeries(grace: Row[], cancels: Row[], changes: Row[], g: Gran) {
  const map = new Map<string, { t: number; label: string; Cancelaciones: number; Gracia: number; Cambios: number }>();
  const add = (rows: Row[], f: "Cancelaciones" | "Gracia" | "Cambios") => rows.forEach((r) => {
    const d = new Date(r.created_at); const k = bucketKey(d, g);
    const e = map.get(k) ?? { t: d.getTime(), label: k, Cancelaciones: 0, Gracia: 0, Cambios: 0 };
    e[f]++; e.t = Math.min(e.t, d.getTime()); map.set(k, e);
  });
  add(cancels.filter((c) => c.kind !== "grace"), "Cancelaciones"); add(grace, "Gracia"); add(changes, "Cambios");
  return [...map.values()].sort((a, b) => a.t - b.t).slice(-(g === "dia" ? 31 : g === "semana" ? 26 : 12));
}
function RetentionChart({ grace, cancels, changes, onPdf }: { grace: Row[]; cancels: Row[]; changes: Row[]; onPdf: () => void }) {
  const [g, setG] = useState<Gran>("mes");
  const data = useMemo(() => buildSeries(grace, cancels, changes, g), [grace, cancels, changes, g]);
  const peak = data.reduce<null | (typeof data)[number]>((m, d) => (!m || d.Cancelaciones + d.Gracia > m.Cancelaciones + m.Gracia ? d : m), null);
  const low = data.reduce<null | (typeof data)[number]>((m, d) => (!m || d.Cancelaciones + d.Gracia < m.Cancelaciones + m.Gracia ? d : m), null);
  return (
    <div className="rounded-[16px] border border-border/60 bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">Volumen de cancelaciones y gracia</p>
        <div className="flex gap-2">
          {([["dia", "Día"], ["semana", "Semana"], ["mes", "Mes"]] as const).map(([id, l]) => (
            <button key={id} onClick={() => setG(id)} className={cn("h-9 rounded-full px-3 text-xs font-semibold", g === id ? "bg-primary text-primary-foreground" : "bg-muted")}>{l}</button>
          ))}
          <button onClick={onPdf} className="flex h-9 items-center gap-1 rounded-full bg-cta-green px-3 text-xs font-semibold text-cta-green-foreground"><FileDown className="h-4 w-4" />PDF</button>
        </div>
      </div>
      {data.length === 0 ? <Empty text="Aún no hay movimientos para graficar." /> : (
        <>
          <div className="mt-3 h-56"><ResponsiveContainer><BarChart data={data}><CartesianGrid strokeDasharray="3 3" opacity={0.2} /><XAxis dataKey="label" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} width={28} /><Tooltip /><Legend /><Bar dataKey="Cancelaciones" fill="hsl(0 70% 55%)" radius={[4,4,0,0]} /><Bar dataKey="Gracia" fill="hsl(38 90% 55%)" radius={[4,4,0,0]} /><Bar dataKey="Cambios" fill="hsl(150 55% 42%)" radius={[4,4,0,0]} /></BarChart></ResponsiveContainer></div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            {peak && <p className="rounded-[10px] bg-destructive/10 p-2">Más alto: <b>{peak.label}</b> ({peak.Cancelaciones + peak.Gracia})</p>}
            {low && <p className="rounded-[10px] bg-primary/10 p-2">Más flojo: <b>{low.label}</b> ({low.Cancelaciones + low.Gracia})</p>}
          </div>
        </>
      )}
    </div>
  );
}
type AnyRow = { user_id: string; created_at: string; [k: string]: unknown };
async function exportPdf(grace: AnyRow[], cancels: AnyRow[], changes: AnyRow[], who: (id: string) => { name: string; email: string }) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  let y = 50;
  const line = (t: string, size = 10, bold = false) => { if (y > 790) { doc.addPage(); y = 50; } doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); doc.text(doc.splitTextToSize(t, 510), 42, y); y += size + 6; };
  line("ORÍGEN · Gracia, cancelaciones y cambios de plan", 16, true);
  line(`Generado el ${new Date().toLocaleString("es")} · últimos 180 días`, 9);
  const fin = cancels.filter((c) => c.kind !== "grace");
  line(`Cancelaciones: ${fin.length} · Solicitudes de gracia: ${grace.length} · Cambios de plan: ${changes.length}`, 11, true);
  y += 6; line("Cancelaciones y motivos", 13, true);
  fin.forEach((c) => { const u = who(c.user_id); line(`${new Date(c.created_at).toLocaleDateString("es")} · ${u.name} (${u.email}) · ${String(c.from_plan ?? "sin plan")} · ${String(c.reason)}${c.comment ? " — " + String(c.comment) : ""}`, 9); });
  y += 6; line("Períodos de gracia", 13, true);
  grace.forEach((r) => { const u = who(r.user_id); line(`${new Date(r.created_at).toLocaleDateString("es")} · ${u.name} · ${String(r.from_plan ?? "sin plan")} · ${String(r.days)} días · ${String(r.status)} · ${String(r.reason)}`, 9); });
  y += 6; line("Cambios de plan", 13, true);
  changes.forEach((c) => { const u = who(c.user_id); line(`${new Date(c.created_at).toLocaleDateString("es")} · ${u.name} · ${String(c.from_plan ?? "sin plan")} → ${String(c.to_plan)} (${c.direction === "up" ? "superior" : "inferior"}) · ${String(c.status)}`, 9); });
  doc.save(`origen-retencion-${new Date().toISOString().slice(0, 10)}.pdf`);
}
