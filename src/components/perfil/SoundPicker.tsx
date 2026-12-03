import { useEffect, useState } from "react";
import { Bell, Check } from "lucide-react";
import { SOUNDS, getSound, setSound, playSound, type SoundId } from "@/lib/notification-sounds";

export function SoundPicker() {
  const [sel, setSel] = useState<SoundId>("campana");
  useEffect(() => setSel(getSound()), []);
  return (
    <div className="rounded-2xl border border-border p-3">
      <div className="flex items-center gap-2 text-[13px] font-semibold"><Bell className="h-4 w-4 text-primary" />Sonido de los avisos</div>
      <div className="text-[11.5px] text-muted-foreground">Toca uno para escucharlo y elegirlo.</div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {SOUNDS.map((s) => (
          <button key={s.id} type="button" onClick={() => { setSel(s.id); setSound(s.id); playSound(s.id); }}
            className={`flex min-h-[44px] items-center justify-between gap-2 rounded-[10px] border px-3 text-left text-[13px] font-semibold active:scale-[.97] transition ${sel === s.id ? "border-2 border-primary bg-primary/10" : "border-border"}`}>
            {s.label}{sel === s.id && <Check className="h-4 w-4 shrink-0 text-primary" />}
          </button>
        ))}
      </div>
    </div>
  );
}
