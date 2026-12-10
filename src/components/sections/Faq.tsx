import { faq } from "@/content/product";

export default function Faq() {
  return (
    <section id="fragen" aria-labelledby="faq-title" className="relative z-30 bg-night">
      <div className="faq mx-auto grid max-w-[1440px] gap-10 px-5 py-24 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:px-10 md:py-36">
        <h2 id="faq-title" className="t-display text-[clamp(2.2rem,4.4vw,4.4rem)]">
          {faq.title}
        </h2>
        <div>
          {faq.items.map((it) => (
            <details key={it.q} name="faq" className="group border-t border-night-3 last:border-b">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-5 text-[1.15rem] font-semibold md:text-[1.25rem] [&::-webkit-details-marker]:hidden">
                {it.q}
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-full border border-night-3 text-tequila transition-transform duration-200 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="t-text max-w-[40rem] pb-7 text-salt-2">{it.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
