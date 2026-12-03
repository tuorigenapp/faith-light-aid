export type LegalKey = "terminos" | "privacidad" | "reembolsos" | "ia";
type Doc = { title: string; updated: string; sections: { h: string; p: string }[] };

export const LEGAL_DOCS: Record<LegalKey, Doc> = {
  terminos: { title: "Términos de uso", updated: "Dic 2, 2026", sections: [
    { h: "Qué es ORÍGEN", p: "ORÍGEN es una aplicación de acompañamiento espiritual cristiano basada en la experiencia de Ruth Esther y su libro. No sustituye atención médica, psicológica ni psiquiátrica." },
    { h: "Tu cuenta", p: "Eres responsable de mantener tu acceso seguro. Puedes cerrar tu cuenta cuando quieras escribiendo a soporte." },
    { h: "Suscripciones", p: "Los planes de pago se procesan mediante Hotmart. El precio, la renovación y el cobro se muestran antes de pagar." },
    { h: "Uso correcto", p: "En la comunidad pedimos respeto. Podemos retirar contenido ofensivo o que dañe a otras personas." },
  ]},
  privacidad: { title: "Política de privacidad", updated: "Dic 2, 2026", sections: [
    { h: "Qué guardamos", p: "Tu nombre, correo, respuestas del diagnóstico, diario y progreso, solo para personalizar tu camino." },
    { h: "Quién lo ve", p: "Solo tú ves tu diario y tus respuestas. No vendemos tus datos a nadie." },
    { h: "Notificaciones", p: "Si las activas, usamos tu dispositivo para enviarte recordatorios. Puedes desactivarlas en Perfil en cualquier momento." },
    { h: "Borrar tus datos", p: "Escríbenos y eliminamos tu cuenta y tu información." },
  ]},
  reembolsos: { title: "Reembolsos", updated: "Dic 2, 2026", sections: [
    { h: "Garantía", p: "Si ORÍGEN no es para ti, puedes pedir el reembolso dentro del plazo de garantía indicado por Hotmart al comprar." },
    { h: "Cómo pedirlo", p: "Desde tu correo de compra de Hotmart o escribiéndonos a soporte con el correo usado." },
    { h: "Cancelar", p: "Cancelar evita el siguiente cobro. Conservas el acceso hasta el fin del período pagado." },
  ]},
  ia: { title: "Uso de IA", updated: "Dic 2, 2026", sections: [
    { h: "Cómo se usa", p: "Algunas guías y textos se apoyan en herramientas automáticas revisadas con el método ORÍGEN." },
    { h: "Límites", p: "Las respuestas son orientación espiritual, no diagnóstico ni consejo profesional. Ante una crisis busca ayuda profesional." },
  ]},
};

export const FAQS = [
  { q: "¿Cuánto tiempo necesito al día?", a: "Entre 5 y 10 minutos bastan. Cada práctica es corta y puedes escucharla en voz alta." },
  { q: "¿Es una religión nueva?", a: "No. ORÍGEN se basa en la Palabra de Dios y en el libro de Ruth Esther, sin imponer ninguna iglesia." },
  { q: "Ya probé terapia y libros, ¿qué cambia?", a: "Trabajas el origen de tus patrones paso a paso, con etapas, diario y guía diaria, no solo lectura." },
  { q: "¿Cuánto cuesta?", a: "Tienes el plan gratis Explorador. Los planes de pago se ven en Membresía con su precio antes de pagar." },
  { q: "¿Puedo cancelar?", a: "Sí, cuando quieras desde Membresía. No hay cobros escondidos." },
  { q: "¿Funciona en mi teléfono?", a: "Sí, en cualquier teléfono, tablet o computadora. Puedes instalarla en tu pantalla de inicio." },
];
