import { brand, footer } from "@/content/product";

export default function Footer() {
  return (
    <footer className="relative z-30 border-t border-night-3 bg-night">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-12 md:grid-cols-[auto_1fr_auto] md:items-start md:gap-12 md:px-10">
        <p className="t-display text-[1.6rem]">{brand.wordmark}</p>
        <div className="max-w-[44rem] space-y-3 text-[0.92rem] leading-relaxed text-salt-3">
          <p>{footer.disclaimer}</p>
          <p className="text-salt-2">{footer.age}</p>
        </div>
        <ul className="flex gap-5 text-[0.95rem]">
          {footer.links.map((l) => (
            <li key={l.label}>
              <a href={l.href} className="text-salt-2 transition-colors hover:text-salt">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
