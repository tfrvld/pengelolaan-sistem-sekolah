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

const TARGET_REGEX = /^628\d{7,12}$/;
const MAX_MESSAGE_LENGTH = 1000;

function isOriginAllowed(origin: string | null): boolean {
  return origin !== null && ALLOWED_ORIGINS.includes(origin);
}

function corsHeaders(origin: string | null): HeadersInit {
  const headers: Record<string, string> = {
    Vary: "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-App-Secret",
  };
  if (isOriginAllowed(origin)) {
    headers["Access-Control-Allow-Origin"] = origin!;
  }
  return headers;
}

function constantTimeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const bufA = enc.encode(a);
  const bufB = enc.encode(b);
  const maxLen = Math.max(bufA.length, bufB.length);
  let diff = bufA.length ^ bufB.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (bufA[i] ?? 0) ^ (bufB[i] ?? 0);
  }
  return diff === 0;
}

function jsonResponse(
  data: unknown,
  status: number,
  origin: string | null,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
      ...corsHeaders(origin),
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin");

    if (origin !== null && !isOriginAllowed(origin)) {
      return jsonResponse({ error: "Origin tidak diizinkan" }, 403, origin);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405, origin);
    }

    const secret = request.headers.get("X-App-Secret") || "";
    if (!env.APP_SECRET || !secret || !constantTimeEqual(secret, env.APP_SECRET)) {
      return jsonResponse({ error: "Unauthorized" }, 401, origin);
    }

    let body: { target?: unknown; message?: unknown };
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Body harus JSON" }, 400, origin);
    }

    const target = typeof body.target === "string" ? body.target.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!target || !message) {
      return jsonResponse(
        { error: "target dan message wajib diisi" },
        400,
        origin,
      );
    }
    if (!TARGET_REGEX.test(target)) {
      return jsonResponse({ error: "Format nomor target tidak valid" }, 400, origin);
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      return jsonResponse(
        { error: `Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter` },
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
    } catch {
      return jsonResponse({ error: "Gagal menghubungi layanan WhatsApp" }, 502, origin);
    }
  },
};
