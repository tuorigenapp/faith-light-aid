import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Trash2, Eye, EyeOff, Megaphone, Home, Users, ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { confirmDeletion } from "@/lib/deletion-confirmation";
import { getTenureUsers } from "@/lib/marketing.functions";
import { TENURE_SEGMENTS, tenureLabel, type TenureSegment } from "@/lib/tenure";

type Placement = "inicio" | "comunidad";
type Promo = { id: string; title: string; image_url: string; link_url: string | null; is_active: boolean; starts_at: string | null; ends_at: string | null; created_at: string; placement: string; days: number; shows_per_day: number; tenure_months: number | null };
const input = "min-h-12 w-full rounded-[10px] border border-border bg-background px-3 text-[14px] outline-none focus:border-primary";

/** Campañas emergentes por ubicación y antigüedad real de la cuenta. */
export function PromoManager() {
  const qc = useQueryClient();
  const fetchTenureUsers = useServerFn(getTenureUsers);
  const [placement, setPlacement] = useState<Placement>("inicio");
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const [days, setDays] = useState("7");
  const [perDay, setPerDay] = useState("1");
  const [tenure, setTenure] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);

  const { data: promos = [], isLoading } = useQuery({
    queryKey: ["admin-promos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("promo_campaigns").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Promo[];
    },
  });
  const tenureUsers = useQuery({
    queryKey: ["admin-tenure-users", tenure],
    enabled: tenure > 0,
    queryFn: () => fetchTenureUsers({ data: { months: tenure as TenureSegment } }),
  });
  const mine = promos.filter((p) => (p.placement || "inicio") === placement);

  async function create() {
    if (!file) return setNote({ text: "Elige la imagen de la campaña.", error: true });
    if (link && !/^https?:\/\//i.test(link)) return setNote({ text: "El enlace debe empezar con https://", error: true });
    setBusy(true);
    setNote(null);
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `promos/${Date.now()}.${ext}`;
      const up = await supabase.storage.from("content-covers").upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) throw up.error;
      const signed = await supabase.storage.from("content-covers").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
      if (signed.error || !signed.data) throw signed.error ?? new Error("No pudimos preparar la imagen.");
      const d = Math.max(1, Math.min(365, Number(days) || 7));
      const { error } = await supabase.from("promo_campaigns").insert({
        title: title.trim(), image_url: signed.data.signedUrl, link_url: link.trim() || null, placement,
        days: d, shows_per_day: Math.max(1, Math.min(5, Number(perDay) || 1)), ends_at: new Date(Date.now() + d * 86400000).toISOString(), is_active: true,
        tenure_months: tenure || null,
      });
      if (error) throw error;
      setFile(null); setTitle(""); setLink(""); setDays("7"); setPerDay("1"); setTenure(0);
      setNote({ text: `Publicada en ${placement === "inicio" ? "Inicio" : "Comunidad"}${tenure ? ` para ${tenureLabel(tenure).toLowerCase()}` : " para todas las antigüedades"}.` });
      void qc.invalidateQueries({ queryKey: ["admin-promos"] });
    } catch (e) {
      setNote({ text: e instanceof Error ? e.message : "No pudimos guardar la campaña.", error: true });
    }
    setBusy(false);
  }

  async function toggle(p: Promo) {
    const { error } = await supabase.from("promo_campaigns").update({ is_active: !p.is_active }).eq("id", p.id);
    if (error) return setNote({ text: "No pudimos cambiar el estado. Intenta de nuevo.", error: true });
    void qc.invalidateQueries({ queryKey: ["admin-promos"] });
  }
  async function remove(p: Promo) {
    if (!await confirmDeletion("Esta campaña emergente se eliminará.")) return;
    const { error } = await supabase.from("promo_campaigns").delete().eq("id", p.id);
    if (error) return setNote({ text: "No pudimos eliminar la campaña. Intenta de nuevo.", error: true });
    void qc.invalidateQueries({ queryKey: ["admin-promos"] });
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {([{ v: "inicio" as Placement, label: "Inicio", icon: Home }, { v: "comunidad" as Placement, label: "Comunidad", icon: Users }]).map(({ v, label, icon: Icon }) => (
          <button key={v} onClick={() => setPlacement(v)} className={cn("inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[12px] border text-[14px] font-bold", placement === v ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground")}>
            <Icon className="h-4 w-4" /> {label}<span className="rounded-full bg-muted px-2 text-[12px]">{promos.filter((p) => (p.placement || "inicio") === v).length}</span>
          </button>
        ))}
      </div>

      <div className="rounded-[16px] border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-primary/10 text-primary"><Megaphone className="h-5 w-5" /></span>
          <div><h2 className="font-display text-[18px] font-bold">Nueva campaña en {placement === "inicio" ? "Inicio" : "Comunidad"}</h2><p className="text-[13px] text-muted-foreground">Elige la imagen, la duración y si debe llegar a todos o a un grupo por antigüedad.</p></div>
        </div>
        <div className="mt-4 grid gap-3">
          <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border-2 border-dashed border-border bg-muted/30 p-4 text-[13px] font-semibold text-muted-foreground">
            {file ? <img src={URL.createObjectURL(file)} alt="" className="max-h-48 rounded-[10px] object-contain" /> : <><ImagePlus className="h-6 w-6" /> Elegir imagen</>}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <input className={input} placeholder="Nombre interno (ej. Navidad 2026)" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input className={input} placeholder="Enlace al tocar la imagen (https://…)" value={link} onChange={(e) => setLink(e.target.value)} />
          <label className="text-[13px] font-semibold text-foreground/80">Antigüedad de la cuenta
            <select className={cn(input, "mt-1")} value={tenure} onChange={(e) => setTenure(Number(e.target.value))}>
              <option value={0}>Todas las antigüedades</option>
              {TENURE_SEGMENTS.map((m) => <option key={m} value={m}>{tenureLabel(m)}</option>)}
            </select>
          </label>
          {tenure > 0 && (
            <details className="rounded-[12px] bg-muted/40 p-3">
              <summary className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold"><Users className="h-4 w-4 text-primary" />{tenureUsers.isLoading ? "Buscando personas…" : `${tenureUsers.data?.users.length ?? 0} personas en este grupo`}<ChevronDown className="ml-auto h-4 w-4" /></summary>
              {tenureUsers.isError && <p className="mt-2 text-[13px] text-destructive">No pudimos cargar el listado. Intenta de nuevo.</p>}
              <ul className="mt-2 max-h-56 divide-y divide-border overflow-auto">
                {(tenureUsers.data?.users ?? []).map((u) => <li key={u.id} className="py-2 text-[12px]"><p className="font-semibold">{u.name}</p><p className="text-muted-foreground">{u.email || "Sin correo"} · desde {new Date(u.created_at).toLocaleDateString("es")}</p></li>)}
              </ul>
            </details>
          )}
          <div className="grid grid-cols-2 gap-3">
            <label className="text-[13px] font-semibold text-foreground/80">Cuántos días se muestra<input type="number" min={1} max={365} className={cn(input, "mt-1")} value={days} onChange={(e) => setDays(e.target.value)} /></label>
            <label className="text-[13px] font-semibold text-foreground/80">Veces por día<input type="number" min={1} max={5} className={cn(input, "mt-1")} value={perDay} onChange={(e) => setPerDay(e.target.value)} /></label>
          </div>
          <button onClick={() => void create()} disabled={busy} className="min-h-[52px] rounded-[12px] bg-primary font-bold text-primary-foreground disabled:opacity-60">{busy ? "Publicando…" : "Publicar campaña"}</button>
          {note && <p className={cn("text-[13px] font-semibold", note.error ? "text-destructive" : "text-success")}>{note.text}</p>}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading && <div className="h-40 animate-pulse rounded-[16px] bg-muted" />}
        {!isLoading && mine.length === 0 && <p className="text-[14px] text-muted-foreground">Aún no hay campañas en {placement === "inicio" ? "Inicio" : "Comunidad"}. La primera que publiques aparecerá aquí.</p>}
        {mine.map((p) => (
          <article key={p.id} className="overflow-hidden rounded-[16px] border border-border bg-card">
            <img src={p.image_url} alt={p.title} className={cn("aspect-[4/5] w-full object-cover", !p.is_active && "opacity-50")} />
            <div className="p-3">
              <p className="truncate font-bold">{p.title || "Campaña"}</p><p className="truncate text-[12px] text-muted-foreground">{p.link_url || "Sin enlace"}</p>
              <p className="mt-1 text-[12px] font-semibold text-primary">{tenureLabel(p.tenure_months)}</p>
              <p className="text-[12px] text-muted-foreground">{p.days || 7} días · {p.shows_per_day || 1} vez/día{p.ends_at ? ` · hasta ${new Date(p.ends_at).toLocaleDateString("es")}` : ""}</p>
              <div className="mt-2 flex gap-2">
                <button onClick={() => void toggle(p)} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-[10px] bg-primary/10 text-[13px] font-bold text-primary">{p.is_active ? <><EyeOff className="h-4 w-4" /> Pausar</> : <><Eye className="h-4 w-4" /> Reactivar</>}</button>
                <button onClick={() => void remove(p)} aria-label="Eliminar" className="grid min-h-11 w-11 place-items-center rounded-[10px] bg-destructive/10 text-destructive"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
    </div>
  );
}
