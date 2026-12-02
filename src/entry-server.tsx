import { StrictMode } from "react";
import { prerenderToNodeStream } from "react-dom/static";
import { StaticRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import App from "./App";

// Render one route to an HTML string at build time (used by scripts/prerender.mjs).
// prerenderToNodeStream waits for lazy() pages to load before resolving.
export async function render(url: string): Promise<string> {
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <HelmetProvider>
        <StaticRouter location={url}>
          <App />
        </StaticRouter>
      </HelmetProvider>
    </StrictMode>,
    // Never outline large Suspense boundaries into hidden blocks + scripts;
    // crawlers should get plain inline HTML.
    { progressiveChunkSize: Number.POSITIVE_INFINITY },
  );

  const decoder = new TextDecoder();
  let html = "";
  // prelude is a Node Readable at runtime; DOM typings describe it differently.
  for await (const chunk of prelude as unknown as AsyncIterable<Uint8Array>)
    html += decoder.decode(chunk, { stream: true });
  return html;
}
