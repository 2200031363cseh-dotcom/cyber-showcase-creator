// The heavy files (film, voices, models) can live on a second host, named by the "files" tag in the page.
// If that host is missing, slow or down, the copy next to the page is used instead.
export const far = { base: document.querySelector('meta[name="files"]')?.content || '' };
export async function grab(path) {
  if (far.base) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 7000);
    try { const r = await fetch(far.base + path, { signal: stop.signal }); clearTimeout(t); if (!r.ok) throw r.status; return new Response(await r.arrayBuffer()); } catch { clearTimeout(t); far.base = ''; }
  }
  return fetch('./' + path);
}
