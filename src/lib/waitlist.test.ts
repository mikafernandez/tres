import { test } from "node:test";
import assert from "node:assert/strict";
import { waitlistError, WAITLIST_FALLBACK } from "./waitlist.ts";

test("uses the server's German message when the API sends one", () => {
  assert.equal(waitlistError({ ok: false, error: "Bitte eine gültige E-Mail-Adresse angeben." }), "Bitte eine gültige E-Mail-Adresse angeben.");
});

test("falls back to the German default for Safari's network error", () => {
  assert.equal(waitlistError(new TypeError("Load failed")), WAITLIST_FALLBACK);
});

test("falls back to the German default for a non-JSON 5xx body", () => {
  assert.equal(waitlistError(new SyntaxError("Unexpected token < in JSON")), WAITLIST_FALLBACK);
});

test("falls back when the server sends an empty error", () => {
  assert.equal(waitlistError({ ok: false, error: "" }), WAITLIST_FALLBACK);
});
