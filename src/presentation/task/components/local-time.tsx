"use client";

import { useId } from "react";

/**
 * Shows an instant in the browser's timezone and locale with no hydration
 * mismatch and no flash (TD-11 B, Next.js guide "preventing flash before hydration").
 *
 * - Hard load: the server renders its own formatting, then the inline script
 *   rewrites the text while the HTML is parsed, before first paint.
 *   `suppressHydrationWarning` makes React keep that DOM text.
 * - Client render (soft navigation, optimistic row): `toLocaleString()` runs
 *   in the browser, and the script is inert (`text/plain`).
 *
 * If a Content Security Policy is added, the inline script needs a nonce.
 */
export function LocalTime({ dateTime }: { dateTime: string }) {
  const id = useId();
  const rewrite = `{var n=document.getElementById(${toScriptString(id)});if(n)n.textContent=new Date(${toScriptString(dateTime)}).toLocaleString()}`;

  return (
    <>
      <time id={id} dateTime={dateTime} suppressHydrationWarning>
        {new Date(dateTime).toLocaleString()}
      </time>
      <InlineScript html={rewrite} />
    </>
  );
}

/** Executes only when parsed from server HTML; React warns about rendering live scripts on the client. */
function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** A JS string literal that can't close the surrounding <script> element. */
function toScriptString(value: string): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
