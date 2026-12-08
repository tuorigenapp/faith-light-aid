import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import ugcMarisol from "@/assets/reviews/ugc-marisol.jpg";
import ugcJonathan from "@/assets/reviews/ugc-jonathan.jpg";
import ugcCarla from "@/assets/reviews/ugc-carla.jpg";
import ugcAndres from "@/assets/reviews/ugc-andres.jpg";
import appScreen from "@/assets/screens-v3/dashboard.jpg";
import { cn } from "@/lib/utils";

type Review = { name: string; place: string; text: string; img: string };

const REVIEWS: Review[] = [
  { name: "Marisol", place: "México", text: "Cuando entiendes qué se repite en tu familia, puedes dejar de culparte y empezar a sanar con Dios.", img: ugcMarisol },
  { name: "Jonathan", place: "Colombia", text: "Un paso concreto de cinco minutos puede ser más fácil de sostener que otra lista de consejos generales.", img: ugcJonathan },
  { name: "Carla", place: "Perú", text: "Mirar tu historia con calma y oración abre una forma distinta de cuidar lo que sientes.", img: ugcCarla },
  { name: "Andrés", place: "República Dominicana", text: "Poner límites sin culpa también es parte de romper los patrones que aprendiste en casa.", img: ugcAndres },
];

export function ReviewsSlider({ compact = false }: { compact?: boolean }) {
  const railRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const onScroll = () => {
      const card = rail.firstElementChild as HTMLElement | null;
      if (!card) return;
      setIndex(Math.round(rail.scrollLeft / (card.offsetWidth + 12)));
    };
    rail.addEventListener("scroll", onScroll, { passive: true });
    return () => rail.removeEventListener("scroll", onScroll);
  }, []);

  function openPlans(event: React.MouseEvent<HTMLAnchorElement>) {
    const plans = document.getElementById("planes");
    if (!plans) return;
    event.preventDefault();
    plans.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function go(direction: number) {
    const rail = railRef.current;
    const card = rail?.firstElementChild as HTMLElement | null;
    rail?.scrollBy({ left: direction * ((card?.offsetWidth ?? 280) + 12), behavior: "smooth" });
  }

  return (
    <section className={cn(compact ? "mt-5" : "mt-12")} aria-labelledby="ugc-stories-title">
      <div className="px-4">
        <p className="text-[12px] font-bold uppercase tracking-[.16em] text-primary">Tu proceso también puede verse así</p>
        <h2 id="ugc-stories-title" className={cn("mt-1 font-display font-extrabold leading-tight", compact ? "text-[21px]" : "text-[26px]")}>Historias para reconocerte y volver a tu origen</h2>
      </div>

      <div ref={railRef} className="mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto touch-pan-x px-4 pb-2 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {REVIEWS.map((r, i) => (
          <article key={r.name} className="relative aspect-[4/5] w-[78%] max-w-[310px] shrink-0 snap-center overflow-hidden rounded-[24px] bg-foreground shadow-[0_8px_30px_rgba(30,25,20,.12)] sm:w-[290px]">
            <img src={r.img} alt={`Retrato ilustrativo de ${r.name}`} loading="lazy" width={816} height={816} className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/95 via-foreground/25 to-transparent" />
            <span className="absolute left-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-card/90 text-primary shadow-soft" aria-hidden><Play className="ml-0.5 h-4 w-4 fill-current" /></span>
            <div className="absolute bottom-4 left-4 right-4 text-primary-foreground">
              <p className="font-display text-[19px] font-bold">{r.name} · {r.place}</p>
              <p className="mt-2 text-[14px] font-medium leading-snug">{r.text}</p>
              <a href="/empezar#planes" onClick={openPlans} className="mt-3 inline-grid h-10 place-items-center rounded-[12px] bg-cta-green px-4 text-[13px] font-bold text-cta-green-foreground">Descubrir ORÍGEN</a>
            </div>
            <div className="absolute right-3 top-16 w-[88px] rotate-6 rounded-[14px] border-[3px] border-card bg-card p-1 shadow-xl" aria-hidden>
              <img src={appScreen} alt="" loading="lazy" className="aspect-[9/16] w-full rounded-[9px] object-cover object-top" />
            </div>
            <span className="sr-only">Historia ilustrativa {i + 1} de {REVIEWS.length}</span>
          </article>
        ))}
      </div>

      <div className="mt-2 flex items-center justify-center gap-3">
        <Button variant="outline" size="icon" aria-label="Historias anteriores" className="h-11 w-11" onClick={() => go(-1)}><ChevronLeft className="h-5 w-5" /></Button>
        <div className="flex items-center gap-1.5">{REVIEWS.map((r, i) => <span key={r.name} className={cn("h-1.5 rounded-full transition-all", i === index ? "w-5 bg-primary" : "w-1.5 bg-border")} />)}</div>
        <Button variant="outline" size="icon" aria-label="Más historias" className="h-11 w-11" onClick={() => go(1)}><ChevronRight className="h-5 w-5" /></Button>
      </div>
      <p className="mt-2 px-4 text-center text-[11px] leading-snug text-muted-foreground">Historias y retratos ilustrativos creados con IA; no son testimonios verificados de clientes.</p>
    </section>
  );
}
