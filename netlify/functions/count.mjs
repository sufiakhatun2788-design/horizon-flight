import { getStore } from "@netlify/blobs";

const CORS = {
  "content-type": "application/json",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

  const store = getStore("download-counts");
  const url = new URL(req.url);

  if (req.method === "POST") {
    const key = (url.searchParams.get("key") || "").slice(0, 64);
    if (!/^[a-zA-Z0-9._-]{1,64}$/.test(key)) {
      return new Response(JSON.stringify({ error: "bad key" }), { status: 400, headers: CORS });
    }
    let count = 1;
    try {
      const cur = await store.get(key, { type: "json" });
      count = (typeof cur === "number" ? cur : 0) + 1;
    } catch (e) {}
    await store.setJSON(key, count);
    return new Response(JSON.stringify({ key, count }), { headers: CORS });
  }

  // GET: return every known count
  const out = {};
  try {
    const { blobs } = await store.list();
    for (const b of blobs) {
      const v = await store.get(b.key, { type: "json" });
      out[b.key] = typeof v === "number" ? v : 0;
    }
  } catch (e) {}
  return new Response(JSON.stringify(out), { headers: CORS });
};

export const config = { path: "/api/count" };
