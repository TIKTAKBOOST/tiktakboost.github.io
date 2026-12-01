// Cloudflare Worker: add this handler to the existing Worker before its /chat handler.
// Configure BRAVE_SEARCH_API_KEY as a secret in Cloudflare, never in GitHub Pages.
// Keep the existing /chat handler unchanged.
export async function handleSearch(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = origin === "https://miauniverse.github.io";
  const headers = {
    "Access-Control-Allow-Origin": allowed ? origin : "https://miauniverse.github.io",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };
  if (request.method === "OPTIONS") return new Response(null, {status:204, headers});
  if (!allowed) return new Response(JSON.stringify({error:"Origine non autorisée"}), {status:403,headers});
  if (request.method !== "POST") return new Response(JSON.stringify({error:"Méthode non autorisée"}),{status:405,headers});
  if (!env.BRAVE_SEARCH_API_KEY) return new Response(JSON.stringify({error:"Moteur de recherche non configuré"}),{status:503,headers});
  let data;
  try {data=await request.json();} catch {return new Response(JSON.stringify({error:"JSON invalide"}),{status:400,headers});}
  const q=String(data.query||"").trim().slice(0,250);
  if (!q) return new Response(JSON.stringify({error:"Recherche vide"}),{status:400,headers});
  const url="https://api.search.brave.com/res/v1/web/search?q="+encodeURIComponent(q)+"&count=5&search_lang=fr";
  try {
    const res=await fetch(url,{headers:{"Accept":"application/json","X-Subscription-Token":env.BRAVE_SEARCH_API_KEY},signal:AbortSignal.timeout(12000)});
    if (!res.ok) return new Response(JSON.stringify({error:"Recherche indisponible",status:res.status}),{status:502,headers});
    const json=await res.json();
    const results=(json.web?.results||[]).slice(0,5).map(x=>({title:String(x.title||"").slice(0,200),url:x.url,description:String(x.description||"").replace(/<[^>]*>/g,"").slice(0,500)})).filter(x=>/^https:\/\//.test(x.url));
    return new Response(JSON.stringify({results}),{status:200,headers});
  } catch {return new Response(JSON.stringify({error:"Délai de recherche dépassé"}),{status:504,headers});}
}
