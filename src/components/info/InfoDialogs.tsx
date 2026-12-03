import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileText, HelpCircle, Lock, RotateCcw, Sparkles, ChevronDown } from "lucide-react";
import { LEGAL_DOCS, FAQS, type LegalKey } from "@/lib/legal-content";

const ICONS: Record<LegalKey, typeof FileText> = { terminos: FileText, privacidad: Lock, reembolsos: RotateCcw, ia: Sparkles };

export function LegalDialog({ docKey, trigger }: { docKey: LegalKey; trigger: ReactNode }) {
  const doc = LEGAL_DOCS[docKey];
  return (
    <Dialog>
      <DialogTriggerWrap trigger={trigger}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-[16px]">
          <DialogHeader><DialogTitle className="font-display text-[20px]">{doc.title}</DialogTitle></DialogHeader>
          <p className="text-[12px] text-muted-foreground">Actualizado: {doc.updated}</p>
          <div className="space-y-4">
            {doc.sections.map((s) => (
              <section key={s.h}>
                <h3 className="text-[15px] font-semibold">{s.h}</h3>
                <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{s.p}</p>
              </section>
            ))}
          </div>
          <p className="text-[13px] text-muted-foreground">Dudas: <a className="text-primary underline" href="mailto:supportorigenapp@gmail.com">supportorigenapp@gmail.com</a></p>
        </DialogContent>
      </DialogTriggerWrap>
    </Dialog>
  );
}

import { DialogTrigger } from "@/components/ui/dialog";
function DialogTriggerWrap({ trigger, children }: { trigger: ReactNode; children: ReactNode }) {
  return (<><DialogTrigger asChild>{trigger}</DialogTrigger>{children}</>);
}

export function FaqDialog({ trigger }: { trigger: ReactNode }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Dialog>
      <DialogTriggerWrap trigger={trigger}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-[16px]">
          <DialogHeader><DialogTitle className="font-display text-[20px]">Preguntas frecuentes</DialogTitle></DialogHeader>
          <ul className="space-y-2">
            {FAQS.map((f, i) => (
              <li key={f.q} className="rounded-[12px] border border-border">
                <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex min-h-[48px] w-full items-center justify-between gap-3 px-3 text-left text-[14px] font-semibold">
                  {f.q}<ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open === i ? "rotate-180" : ""}`} />
                </button>
                {open === i && <p className="px-3 pb-3 text-[14px] leading-relaxed text-muted-foreground">{f.a}</p>}
              </li>
            ))}
          </ul>
        </DialogContent>
      </DialogTriggerWrap>
    </Dialog>
  );
}

/** Card de "Ayuda y legales" para Perfil. */
export function HelpLegalCard() {
  const row = "flex min-h-[48px] w-full items-center gap-3 rounded-[12px] border border-border px-3 text-left text-[14px] font-semibold active:scale-[.98] transition";
  return (
    <div className="rounded-2xl border border-border p-3">
      <div className="text-[13px] font-semibold">Ayuda y legales</div>
      <div className="mt-2 grid gap-2">
        <FaqDialog trigger={<button type="button" className={row}><HelpCircle className="h-5 w-5 text-primary" />Preguntas frecuentes</button>} />
        {(Object.keys(LEGAL_DOCS) as LegalKey[]).map((k) => {
          const Icon = ICONS[k];
          return <LegalDialog key={k} docKey={k} trigger={<button type="button" className={row}><Icon className="h-5 w-5 text-primary" />{LEGAL_DOCS[k].title}</button>} />;
        })}
      </div>
    </div>
  );
}
