import { business, contact, patent, specs } from "@/content/product";

export default function Business() {
  const mail = `mailto:${contact.partnerMail}?subject=${encodeURIComponent(contact.partnerSubject)}`;
  return (
    <section id="business" aria-labelledby="business-title" className="relative z-30 bg-limestone text-ink">
      <div className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-36">
        <h2 id="business-title" className="t-display max-w-[56rem] text-[clamp(2.4rem,5.4vw,5.4rem)]">
          {business.title}
        </h2>

        <dl className="mt-16 md:mt-24">
          {business.statements.map((s) => (
            <div
              key={s.big}
              className="grid gap-2 border-t border-ink/15 py-7 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:items-baseline md:gap-10 md:py-9"
            >
              <dt className="t-display text-[clamp(2.4rem,5vw,4.6rem)] text-ink">{s.big}</dt>
              <dd className="t-text max-w-[34rem] text-[1.15rem] text-ink-2 md:text-[1.3rem]">{s.rest}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-12 grid gap-10 border-t border-ink/15 pt-12 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-10">
          <div>
            <a href={mail} className="btn bg-ink text-salt hover:bg-ink-2">
              {business.cta}
              <span aria-hidden>→</span>
            </a>
            <p className="t-text mt-4 max-w-[24rem] text-[1rem] text-ink-2">{business.ctaSub}</p>
          </div>
          <div>
            <p className="t-text max-w-[36rem] text-ink-2">{business.how}</p>

            <details className="group mt-8 border-t border-ink/15">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[1.05rem] font-semibold [&::-webkit-details-marker]:hidden">
                {business.details}
                <span aria-hidden className="text-[1.4rem] transition-transform duration-200 group-open:rotate-45">
                  +
                </span>
              </summary>
              <div className="pb-6">
                <table className="w-full text-left">
                  <caption className="sr-only">Technische Daten</caption>
                  <tbody>
                    {specs.map((r) => (
                      <tr key={r.k} className="border-t border-ink/10 align-baseline">
                        <th scope="row" className="py-3 pr-4 text-[0.95rem] font-normal text-ink-2">
                          {r.k}
                        </th>
                        <td className="py-3 pr-4 text-[1rem] font-semibold whitespace-nowrap tabular-nums">{r.v}</td>
                        <td className="hidden py-3 text-[0.9rem] text-ink-2 sm:table-cell">{r.sub}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <dl className="mt-8 grid gap-3">
                  {patent.rows.map((r) => (
                    <div key={r.k} className="grid gap-1 sm:grid-cols-[12rem_1fr]">
                      <dt className="t-meta text-[0.92rem] text-ink-2">{r.k}</dt>
                      <dd className="text-[0.98rem]">{r.v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="t-text mt-6 text-[1rem] text-ink-2">{patent.core}</p>
              </div>
            </details>
          </div>
        </div>
      </div>
    </section>
  );
}
