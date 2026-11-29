// Draws and rates Postmarks boards for the database's stock (see
// supabase/migrations/20261129000000_room_ladder.sql). The database says what
// it is short of, [{ size, level, want }, ...]; this draws at those sizes for
// a second or so, with the same code the pages have, and hands back what it
// made. It keeps no secrets: each request carries the database's shared
// secret, which the database checks.
//
// POST { short, round }      with the header x-boards-secret
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { drawFor } from "../../../postmarks/difficulty.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const A_GO = 1200; // milliseconds of drawing to one request

async function rpc(name: string, args: Record<string, unknown>) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!response.ok) throw new Error(`${name} failed: ${response.status}`);
  return response.json().catch(() => null);
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const secret = req.headers.get("x-boards-secret") ?? "";
  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad request" }, 400);
  }
  try {
    if (!(await rpc("postmarks_boards_check", { p_secret: secret }))) return json({ error: "Not allowed" }, 401);
    const began = performance.now();
    const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    const made = drawFor(body?.short, random, () => performance.now() - began > A_GO);
    // (handed back even when nothing was made, so that the database asks again while it is short)
    const kept = await rpc("postmarks_boards_put", { p_secret: secret, p_boards: made, p_round: Number(body?.round) || 0 });
    return json({ made: made.length, kept });
  } catch (error) {
    return json({ error: String((error as Error)?.message ?? error).slice(0, 300) }, 500);
  }
});
