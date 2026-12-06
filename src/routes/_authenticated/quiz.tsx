import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Medal, Puzzle, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { quizRound } from "@/lib/quiz-origen";
import { cn } from "@/lib/utils";
import book3d from "@/assets/e3d-book.png";
import star3d from "@/assets/e3d-star.png";
import heart3d from "@/assets/e3d-heartgem.png";

export const Route = createFileRoute("/_authenticated/quiz")({
  head: () => ({
    meta: [
      { title: "Quiz Bíblico Diario — ORÍGEN" },
      { name: "description", content: "Cinco preguntas rápidas de la Biblia para mantener tu fe activa cada día." },
      { property: "og:title", content: "Quiz Bíblico Diario — ORÍGEN" },
      { property: "og:description", content: "Responde 5 preguntas y sube de nivel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: QuizPage,
});

const today = () => new Date().toISOString().slice(0, 10);
const LEVELS_TO_PRIZE = 3;
const ENCOURAGEMENT = [
  "Cada respuesta es un momento para recordar su Palabra.",
  "No necesitas sabértelo todo: estás aquí para aprender.",
  "Un paso pequeño también acerca tu corazón a Dios.",
  "Respira con calma y confía en lo que has aprendido.",
  "Terminar esta ronda ya es una victoria.",
];

function QuizPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { data: done, isLoading } = useQuery({
    queryKey: ["quiz-rounds", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { count } = await supabase.from("quiz_answers").select("id", { count: "exact", head: true }).eq("user_id", user!.id).eq("source", "app");
      return Math.floor((count ?? 0) / 5);
    },
  });
  const [extra, setExtra] = useState(0);
  const level = (done ?? 0) + 1 + extra;
  const round = useMemo(() => quizRound(today(), level), [level]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const finished = results.length === 5;

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function choose(k: number) {
    if (picked !== null || !user) return;
    const q = round[i];
    if (!q) return;
    const ok = k === q.answer;
    setPicked(k);
    const { error } = await supabase.from("quiz_answers").insert({ user_id: user.id, level, question_id: q.id, answer: q.options[k]!, correct: ok, source: "app" });
    if (error && error.code !== "23505") toast.error("Tu respuesta quedó en esta pantalla, pero no pudimos guardarla. Revisa tu conexión.");
    timer.current = setTimeout(() => {
      setResults((r) => [...r, ok]);
      setPicked(null);
      setI((n) => n + 1);
    }, 1050);
  }

  function nextLevel() {
    setExtra((e) => e + 1);
    setI(0);
    setResults([]);
    setPicked(null);
    void qc.invalidateQueries({ queryKey: ["quiz-rounds", user?.id] });
  }

  if (isLoading) return <main className="mx-auto min-h-dvh max-w-md bg-background p-4"><div className="h-11 animate-pulse rounded-[12px] bg-muted" /><div className="mt-16 h-24 animate-pulse rounded-[24px] bg-muted" /><div className="mt-8 h-56 animate-pulse rounded-[24px] bg-muted" /></main>;

  if (finished) {
    const score = results.filter(Boolean).length;
    const good = score >= 3;
    const toPrize = LEVELS_TO_PRIZE - ((level - 1) % LEVELS_TO_PRIZE) - 1;
    const r = 70, c = 2 * Math.PI * r;
    return (
      <main className="min-h-dvh bg-background px-4 pb-8 pt-4 text-foreground" style={{ background: "radial-gradient(90% 45% at 50% 0%, color-mix(in oklab, var(--primary) 13%, var(--background)), var(--background))" }}>
        <div className="mx-auto max-w-md">
          <Header />
          <div className="mt-7 flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
            <img src={good ? star3d : heart3d} alt="" className="h-24 w-24 object-contain drop-shadow-xl" />
            <div className="relative -mt-3 h-52 w-52">
              <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" role="img" aria-label={`${score} de 5 respuestas correctas`}>
                <circle cx="80" cy="80" r={r} fill="none" strokeWidth="15" className="stroke-muted" />
                <circle cx="80" cy="80" r={r} fill="none" strokeWidth="15" strokeLinecap="round" className={good ? "stroke-cta-green" : "stroke-primary/60"} strokeDasharray={c} strokeDashoffset={c - (c * score) / 5} style={{ transition: "stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)" }} />
              </svg>
              <div className="absolute inset-0 grid place-items-center">
                <div><p className={cn("font-display text-[46px] font-extrabold leading-none", good && "text-cta-green dark:text-success")}>{score}/5</p><p className="mt-1 text-[14px] font-semibold text-muted-foreground">Nivel {level}</p></div>
              </div>
            </div>
            <h1 className="-mt-2 font-display text-[28px] font-extrabold leading-tight">{score === 5 ? "¡Cinco respuestas, una gran alegría!" : good ? "¡Mira todo lo que avanzaste!" : "Este intento también cuenta"}</h1>
            <p className="mt-2 max-w-xs text-[16px] leading-relaxed text-muted-foreground">{good ? "Seguiste hasta el final. Que esta Palabra te acompañe durante el día." : "No tienes que acertarlas todas para crecer. Vuelve a intentarlo con calma; cada ronda te enseña algo nuevo."}</p>
          </div>
          <div className="mt-7 flex items-center gap-4 rounded-[16px] bg-card p-4 shadow-soft">
            <div className="flex-1">
              <p className="font-display text-[16px] font-bold">{toPrize === 0 ? "¡Premio desbloqueado en la ruleta!" : `Solo faltan ${toPrize} ${toPrize === 1 ? "nivel" : "niveles"}`}</p>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-muted"><div className="h-3 rounded-full bg-primary transition-all duration-500" style={{ width: `${(((level - 1) % LEVELS_TO_PRIZE) + 1) / LEVELS_TO_PRIZE * 100}%` }} /></div>
            </div>
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Puzzle className="h-7 w-7" /></span>
          </div>
          <button onClick={nextLevel} className="mt-6 grid h-14 w-full place-items-center rounded-[12px] bg-primary text-[17px] font-bold text-primary-foreground shadow-glow transition active:scale-[.97]">Jugar el siguiente nivel</button>
          <Link to="/dashboard" className="mt-2 grid h-12 place-items-center text-[14px] font-semibold text-muted-foreground">Volver al inicio</Link>
        </div>
      </main>
    );
  }

  const q = round[i];
  if (!q) return null;
  const answeredRight = picked === q.answer;
  return (
    <main className="min-h-dvh bg-background px-4 pb-8 pt-4 text-foreground" style={{ background: "radial-gradient(95% 48% at 50% 0%, color-mix(in oklab, var(--primary) 15%, var(--background)), var(--background))" }}>
      <div className="mx-auto max-w-md">
        <Header progress={results} level={level} />
        <div className="mt-5 text-center animate-in fade-in duration-300">
          <img src={book3d} alt="Biblia en relieve" className="mx-auto h-24 w-24 object-contain drop-shadow-[0_12px_20px_color-mix(in_oklab,var(--primary)_28%,transparent)]" />
          <p className="mt-2 text-[12px] font-bold uppercase tracking-[.18em] text-primary">Un momento con su Palabra</p>
          <p className="mx-auto mt-2 min-h-10 max-w-xs text-[14px] leading-snug text-muted-foreground">{ENCOURAGEMENT[i]}</p>
        </div>
        <section key={q.id} className="relative mt-5 rounded-[24px] bg-card p-5 shadow-soft animate-in fade-in slide-in-from-bottom-3 duration-300">
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-[18px] font-bold">Pregunta {i + 1}</p>
            <span className="rounded-[10px] bg-primary/10 px-2.5 py-1 text-[12px] font-bold text-primary">de 5</span>
          </div>
          <h1 className="mt-5 text-[20px] font-semibold leading-snug">{q.q}</h1>
          {picked !== null && (
            <div className={cn("mt-5 flex items-center gap-2 rounded-[12px] px-3 py-2.5 text-[14px] font-semibold animate-in fade-in slide-in-from-bottom-2", answeredRight ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive")} role="status">
              {answeredRight ? <Check className="h-5 w-5 shrink-0" /> : <img src={heart3d} alt="" className="h-7 w-7 object-contain" />}
              {answeredRight ? "¡Muy bien! Gloria a Dios." : "No pasa nada: la próxima es una nueva oportunidad."}
            </div>
          )}
        </section>
        <div className="mt-4 grid gap-3">
          {q.options.map((o, k) => {
            const state = picked === null ? "idle" : k === q.answer ? "right" : k === picked ? "wrong" : "dim";
            return (
              <button key={o} onClick={() => void choose(k)} disabled={picked !== null} className={cn("flex min-h-14 items-center gap-3 rounded-[16px] px-4 text-left text-[16px] font-medium shadow-soft transition active:scale-[.98]",
                state === "idle" && "bg-card hover:bg-primary/5", state === "right" && "bg-cta-green text-cta-green-foreground", state === "wrong" && "bg-destructive/15 text-destructive", state === "dim" && "bg-muted text-muted-foreground")}>
                <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-[10px] text-[13px] font-bold", state === "right" ? "bg-cta-green-foreground/15" : "bg-primary/10 text-primary")}>{String.fromCharCode(65 + k)}</span>
                <span className="flex-1">{o}</span>
                {state === "right" && <Check className="h-6 w-6 shrink-0" strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}

function Header({ progress, level }: { progress?: boolean[]; level?: number }) {
  return (
    <div className="flex min-h-11 items-center gap-3">
      <Link to="/dashboard" aria-label="Cerrar quiz y volver al inicio" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card text-muted-foreground shadow-soft transition active:scale-95"><X className="h-5 w-5" /></Link>
      {progress ? (
        <div className="flex-1">
          <div className="mb-1.5 flex items-center justify-between text-[12px] font-semibold"><span className="text-muted-foreground">Nivel {level}</span><span className="text-primary">{progress.length}/5</span></div>
          <div className="flex gap-1.5">{Array.from({ length: 5 }).map((_, k) => <span key={k} className={cn("h-2.5 flex-1 rounded-full transition-colors duration-300", k < progress.length ? (progress[k] ? "bg-cta-green" : "bg-destructive/60") : "bg-muted")} />)}</div>
        </div>
      ) : <h1 className="flex-1 text-center font-display text-[22px] font-bold">Tu resultado</h1>}
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary/10"><Medal className="h-6 w-6 text-primary" /></span>
    </div>
  );
}
