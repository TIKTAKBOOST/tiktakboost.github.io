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
    if (url.pathname === "/" || url.pathname === "/studio") {
      const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Studio privé de Mia</title><style>body{font:16px system-ui;background:#10131d;color:#f4f5fb;max-width:960px;margin:40px auto;padding:0 20px}h1{font-size:2rem}p{color:#b9bfd0}button,a{color:#fff;background:#353c60;border:0;border-radius:9px;padding:10px 14px;cursor:pointer}li{padding:18px 0;border-bottom:1px solid #34394c}small{display:block;color:#b9bfd0;margin:8px 0}a{display:inline-block;text-decoration:none}</style></head><body><h1>Studio privé de Mia</h1><p>Bibliothèque des créations archivées. L'accès est réservé au propriétaire.</p><button id="reload">Actualiser</button><p id="status" role="status">Chargement…</p><ul id="files"></ul><script>
      const status=document.getElementById('status'),list=document.getElementById('files');
      async function load(){status.textContent='Lecture de la bibliothèque…';list.replaceChildren();try{
      const res=await fetch('/api/creations',{credentials:'same-origin',cache:'no-store'});const data=await res.json();
      if(!res.ok)throw Error(data.error||'Erreur de chargement');
      status.textContent=data.creations.length+' fichier(s) archivé(s)'+(data.truncated?' — autres fichiers non affichés':'');
      for(const item of data.creations){const li=document.createElement('li'),name=document.createElement('strong'),info=document.createElement('small'),link=document.createElement('a');
      name.textContent=item.key.split('/').pop();info.textContent=new Date(item.uploaded).toLocaleString('fr-FR')+' · '+Math.ceil(item.size/1024)+' Ko';
      link.textContent='Télécharger';link.href='/api/download?key='+encodeURIComponent(item.key);li.append(name,info,link);list.append(li);}
      }catch(e){status.textContent='Impossible de lire la bibliothèque : '+e.message;}}
      document.getElementById('reload').addEventListener('click',load);load();
      </script></body></html>`;
      return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" } });
    }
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
