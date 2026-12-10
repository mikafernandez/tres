export const WAITLIST_FALLBACK =
  "Die Adresse konnte gerade nicht gespeichert werden. Bitte später noch einmal versuchen.";

/** Message for a failed sign-up: the API's own (German) text if it sent one,
 *  otherwise a German default. Browser network errors differ per engine
 *  ("Failed to fetch", "Load failed", "NetworkError …") and never reach the user. */
export function waitlistError(cause: unknown): string {
  if (cause && typeof cause === "object" && !(cause instanceof Error)) {
    const msg = (cause as { error?: unknown }).error;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  return WAITLIST_FALLBACK;
}
