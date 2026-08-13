export interface Env {
  FONNTE_TOKEN: string;
  APP_SECRET: string;
}

const ALLOWED_ORIGINS = [
  "https://sdn-absensi-sekolah.web.app",
  "https://sdn-106817-sidodadi.web.app",
  "https://sdn-absensi-sekolah.firebaseapp.com",
  "http://localhost:5173",
];

function corsHeaders(origin: string | null): HeadersInit {
  const allowOrigin =
    origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-App-Secret",
  };
}

function jsonResponse(
  data: unknown,
  status: number,
  origin: string | null,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders(origin) });
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405, origin);
    }

    const secret = request.headers.get("X-App-Secret");
    if (!secret || secret !== env.APP_SECRET) {
      return jsonResponse({ error: "Unauthorized" }, 401, origin);
    }

    let body: { target?: string; message?: string };
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Body harus JSON" }, 400, origin);
    }

    const { target, message } = body;
    if (!target || !message) {
      return jsonResponse(
        { error: "target dan message wajib diisi" },
        400,
        origin,
      );
    }

    try {
      const fonnteRes = await fetch("https://api.fonnte.com/send", {
        method: "POST",
        headers: {
          Authorization: env.FONNTE_TOKEN,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ target, message }),
      });

      const fonnteData = await fonnteRes.json();
      return jsonResponse(fonnteData, fonnteRes.ok ? 200 : 502, origin);
    } catch (err) {
      return jsonResponse(
        { error: "Gagal hubungi Fonnte", detail: String(err) },
        502,
        origin,
      );
    }
  },
};
