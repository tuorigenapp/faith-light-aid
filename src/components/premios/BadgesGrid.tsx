import { Lock } from "lucide-react";

type Badge = { id: string; emoji: string; title: string; desc: string; ok: boolean; from: string; to: string };

export function BadgesGrid({ streak, actions, stagesDone }: { streak: number; actions: number; stagesDone: number }) {
  const badges: Badge[] = [
    { id: "semilla", emoji: "🌱", title: "Semilla", desc: "Tu primer paso", ok: actions >= 1, from: "#8FD19E", to: "#3F9B5A" },
    { id: "racha7", emoji: "🔥", title: "7 días", desc: "Racha de una semana", ok: streak >= 7, from: "#FFB36B", to: "#E0662B" },
    { id: "racha30", emoji: "⭐", title: "30 días", desc: "Un mes constante", ok: streak >= 30, from: "#FFD86B", to: "#D99A1E" },
    { id: "racha100", emoji: "👑", title: "100 días", desc: "Fidelidad que inspira", ok: streak >= 100, from: "#F7C75A", to: "#B9781A" },
    { id: "etapa1", emoji: "🕊️", title: "Etapa 1", desc: "Primera etapa lista", ok: stagesDone >= 1, from: "#B9A6FF", to: "#6E4FE0" },
    { id: "etapa4", emoji: "🌳", title: "Mitad del camino", desc: "4 etapas completas", ok: stagesDone >= 4, from: "#A08BFF", to: "#5A3CCB" },
    { id: "etapa8", emoji: "🏆", title: "Camino completo", desc: "Las 8 etapas", ok: stagesDone >= 8, from: "#9F7BFF", to: "#4B2BB0" },
    { id: "acciones50", emoji: "💎", title: "50 acciones", desc: "Constancia real", ok: actions >= 50, from: "#7FD3F0", to: "#2F8FB8" },
  ];
  const got = badges.filter((b) => b.ok).length;
  return (
    <section className="mt-6 border-b border-border pb-6">
      <p className="text-[11px] uppercase tracking-widest font-bold text-primary">Tus insignias</p>
      <h2 className="font-display font-bold text-[19px] leading-tight">{got} de {badges.length} desbloqueadas</h2>
      <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-8">
        {badges.map((b) => (
          <div key={b.id} className="flex flex-col items-center text-center">
            <div className="relative grid h-[68px] w-[60px] place-items-center"
              style={{ clipPath: "polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)", background: b.ok ? `linear-gradient(160deg, ${b.from}, ${b.to})` : "var(--muted)" }}>
              <span className={`text-[28px] ${b.ok ? "" : "opacity-30 grayscale"}`}>{b.emoji}</span>
              {!b.ok && <Lock className="absolute bottom-2 h-3.5 w-3.5 text-muted-foreground" />}
            </div>
            <p className="mt-1.5 text-[12px] font-bold leading-tight">{b.title}</p>
            <p className="text-[10.5px] leading-tight text-muted-foreground">{b.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
