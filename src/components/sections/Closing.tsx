"use client";

import { useState } from "react";
import { contact, partner, preorder } from "@/content/product";

type State = "idle" | "sending" | "done" | "error";

export default function Closing() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");
  const mail = `mailto:${contact.partnerMail}?subject=${encodeURIComponent(contact.partnerSubject)}`;

  async function submit(e: React.SyntheticEvent) {
    e.preventDefault();
    setState("sending");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Fehlgeschlagen");
      setState("done");
    } catch (err) {
      setState("error");
      setMessage(
        err instanceof Error && err.message !== "Failed to fetch"
          ? err.message
          : "Die Adresse konnte gerade nicht gespeichert werden. Bitte später noch einmal versuchen.",
      );
    }
  }

  return (
    <section id="liste" aria-labelledby="liste-title" className="relative z-30 overflow-hidden bg-night">
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(55%_60%_at_25%_100%,rgba(224,164,60,0.22),transparent_70%)]"
      />
      <div className="relative mx-auto grid max-w-[1440px] gap-16 px-5 py-24 md:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] md:gap-20 md:px-10 md:py-40">
        <div>
          <h2 id="liste-title" className="t-display text-[clamp(2.6rem,6vw,6rem)]">
            {preorder.title}
          </h2>
          <p className="t-text mt-6 max-w-[30rem] text-salt-2">{preorder.body}</p>

          <div className="mt-10 max-w-[34rem]">
            {state === "done" ? (
              <p role="status" className="t-head text-[1.5rem] text-tequila">
                {preorder.success}
              </p>
            ) : (
              <form onSubmit={submit} noValidate>
                <label htmlFor="waitlist-email" className="t-cap block text-[0.78rem] text-salt-3">
                  {preorder.label}
                </label>
                <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                  <input
                    id="waitlist-email"
                    type="email"
                    required
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (state === "error") setState("idle");
                    }}
                    placeholder={preorder.placeholder}
                    aria-invalid={state === "error"}
                    aria-describedby={state === "error" ? "waitlist-error" : "waitlist-fine"}
                    className="min-h-12 flex-1 rounded-full border border-night-3 bg-night-2 px-5 text-[1rem] text-salt placeholder:text-salt-3 focus:border-tequila focus:outline-none"
                  />
                  <button type="submit" disabled={state === "sending"} className="btn justify-center disabled:opacity-60">
                    {state === "sending" ? preorder.sending : preorder.button}
                  </button>
                </div>
                {state === "error" ? (
                  <p id="waitlist-error" role="alert" className="mt-3 text-[0.95rem] text-tequila-lt">
                    {message}
                  </p>
                ) : (
                  <p id="waitlist-fine" className="mt-3 text-[0.9rem] text-salt-3">
                    {preorder.fine}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>

        <aside aria-labelledby="partner-title" className="self-end border-t border-night-3 pt-8 md:border-t-0 md:border-l md:pt-0 md:pl-10">
          <h3 id="partner-title" className="t-head text-[1.8rem]">
            {partner.title}
          </h3>
          <p className="t-text mt-4 text-salt-2">{partner.body}</p>
          <a href={mail} className="btn btn-ghost mt-7">
            {partner.cta}
            <span aria-hidden>→</span>
          </a>
        </aside>
      </div>
    </section>
  );
}
