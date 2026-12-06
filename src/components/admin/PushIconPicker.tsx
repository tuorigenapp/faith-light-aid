import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getCustomPushIcons, saveCustomPushIcons } from "@/lib/marketing.functions";
import { PUSH_ICONS, type CustomPushIcon } from "@/lib/marketing-render";
import { cn } from "@/lib/utils";

const KEY = ["admin-custom-push-icons"];

export function PushIconPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const getIcons = useServerFn(getCustomPushIcons);
  const saveIcons = useServerFn(saveCustomPushIcons);
  const query = useQuery({ queryKey: KEY, queryFn: () => getIcons() });
  const [busy, setBusy] = useState(false);
  const custom = query.data?.icons ?? [];
  const mutation = useMutation({
    mutationFn: (icons: CustomPushIcon[]) => saveIcons({ data: { icons } }),
    onSuccess: (r) => qc.setQueryData(KEY, r),
  });

  async function upload(file: File | undefined) {
    if (!file) return;
    if (file.type !== "image/png") return toast.error("El ícono debe ser un archivo PNG.");
    if (file.size > 512 * 1024) return toast.error("El PNG debe pesar menos de 512 KB.");
    setBusy(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Vuelve a iniciar sesión.");
      const path = `push-icons/${auth.user.id}/${Date.now()}.png`;
      const up = await supabase.storage.from("content-covers").upload(path, file, { contentType: "image/png", upsert: false });
      if (up.error) throw up.error;
      const signed = await supabase.storage.from("content-covers").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
      if (signed.error || !signed.data) throw signed.error ?? new Error("No pudimos preparar el ícono.");
      const icon: CustomPushIcon = { key: `custom-${Date.now().toString(36)}`, label: file.name.replace(/\.png$/i, "").slice(0, 40) || "Ícono propio", src: signed.data.signedUrl };
      const result = await mutation.mutateAsync([...custom, icon].slice(-12));
      onChange(icon.src);
      qc.setQueryData(KEY, result);
      toast.success("Ícono PNG agregado y seleccionado");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No pudimos subir el ícono.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="mt-3">
      <span className="mb-1 block text-[12px] font-semibold text-muted-foreground">Ícono grande (el logo de ORÍGEN va siempre al lado)</span>
      <div className="flex flex-wrap gap-2">
        {PUSH_ICONS.map((i) => <IconButton key={i.key} icon={i} selected={value === i.key} onClick={() => onChange(i.key)} />)}
        {custom.map((i) => <IconButton key={i.key} icon={i} selected={value === i.src} onClick={() => onChange(i.src)} />)}
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="grid h-12 w-12 place-items-center rounded-[12px] border-2 border-dashed border-primary/50 bg-primary/5 text-primary disabled:opacity-50" aria-label="Subir ícono PNG" title="Subir ícono PNG">
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
        </button>
        <input ref={inputRef} type="file" accept="image/png,.png" className="hidden" onChange={(e) => void upload(e.target.files?.[0])} />
      </div>
      <p className="mt-1 text-[12px] text-muted-foreground">Puedes subir hasta 12 PNG propios, de menos de 512 KB. Se conservan para tus próximas campañas.</p>
    </div>
  );
}

function IconButton({ icon, selected, onClick }: { icon: CustomPushIcon; selected: boolean; onClick: () => void }) {
  return <button type="button" title={icon.label} aria-label={icon.label} onClick={onClick} className={cn("grid h-12 w-12 place-items-center rounded-[12px] border-2 bg-background", selected ? "border-primary" : "border-transparent")}><img src={icon.src} alt="" className="h-9 w-9 object-contain" /></button>;
}
