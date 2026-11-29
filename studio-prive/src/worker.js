import { createRemoteJWKSet, jwtVerify } from "jose";

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

async function authorize(request, env) {
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.OWNER_EMAIL) {
    return { error: json({ error: "Configuration de sécurité manquante" }, 503) };
  }
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return { error: json({ error: "Authentification requise" }, 401) };
  const team = env.ACCESS_TEAM_DOMAIN.replace(/^https?:\/\//, "").replace(/\/$/, "");
  if (!/^[a-zA-Z0-9.-]+\.cloudflareaccess\.com$/.test(team)) {
    return { error: json({ error: "Domaine Access invalide" }, 503) };
  }
  try {
    const jwks = createRemoteJWKSet(new URL(`https://${team}/cdn-cgi/access/certs`));
    const { payload } = await jwtVerify(token, jwks, {
      issuer: `https://${team}`, audience: env.ACCESS_AUD, algorithms: ["RS256"]
    });
    if (typeof payload.email !== "string" ||
        payload.email.toLowerCase() !== env.OWNER_EMAIL.toLowerCase()) {
      return { error: json({ error: "Accès réservé au propriétaire" }, 403) };
    }
    return { email: payload.email };
  } catch {
    return { error: json({ error: "Session invalide ou expirée" }, 401) };
  }
}

export default {
  async fetch(request, env) {
    const auth = await authorize(request, env);
    if (auth.error) return auth.error;
    if (!env.MEDIA) return json({ error: "Stockage privé non configuré" }, 503);
    const url = new URL(request.url);
    if (request.method !== "GET") return json({ error: "Méthode non autorisée" }, 405);
    if (url.pathname === "/api/creations") {
      const objects = await env.MEDIA.list({ prefix: "creations/", limit: 100 });
      return json({ creations: objects.objects.map(o => ({
        key: o.key, size: o.size, uploaded: o.uploaded.toISOString()
      })), truncated: objects.truncated });
    }
    if (url.pathname === "/api/download") {
      const key = url.searchParams.get("key");
      if (!key || !/^creations\/\d{4}-\d{2}-\d{2}\/[a-zA-Z0-9_.-]+$/.test(key)) {
        return json({ error: "Chemin de fichier invalide" }, 400);
      }
      const obj = await env.MEDIA.get(key);
      if (!obj) return json({ error: "Fichier introuvable" }, 404);
      const filename = key.split("/").pop();
      return new Response(obj.body, { headers: {
        "content-type": obj.httpMetadata?.contentType || "application/octet-stream",
        "content-disposition": `attachment; filename="${filename}"`,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff"
      } });
    }
    return json({ error: "Route inconnue" }, 404);
  }
};
