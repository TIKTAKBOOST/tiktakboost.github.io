export default {
  async fetch(request, env) {
    const headers = {
      "Access-Control-Allow-Origin": "https://miauniverse.github.io",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json"
    };

    const reply = (data, status = 200) =>
      new Response(JSON.stringify(data), { status, headers });

    if (request.method === "OPTIONS")
      return new Response(null, { headers });

    if (request.method === "GET")
      return reply({ service: "Mia Video", online: true });

    if (request.method !== "POST")
      return reply({ error: "Méthode refusée" }, 405);

    try {
      const body = await request.json();
    if (body.action === "contact") {
      const email = typeof body.email === "string" ? body.email.trim() : "";
      const category = typeof body.category === "string" ? body.category : "";
      const message = typeof body.message === "string" ? body.message.trim() : "";
      const categories = ["Problème technique", "Question", "Suggestion", "Collaboration", "Autre demande"];
      if (!env.CONTACT_EMAIL)
        return reply({ error: "Contact indisponible" }, 503);
      if (email.length > 254 || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email))
        return reply({ error: "Adresse e-mail invalide" }, 400);
      if (!categories.includes(category) || !message || message.length > 5000)
        return reply({ error: "Formulaire invalide" }, 400);

      const limiter = env["VIDEO-LIMITER"] || env.VIDEO_LIMITER;
      if (!limiter)
        return reply({ error: "Limiteur absent" }, 503);
      const limit = await limiter.limit({
        key: "contact:" + (request.headers.get("CF-Connecting-IP") || "unknown")
      });
      if (!limit.success)
        return reply({ error: "Trop de messages. Réessaie dans une minute." }, 429);

      const delivery = await fetch(
        "https://formsubmit.co/ajax/" + encodeURIComponent(env.CONTACT_EMAIL),
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({
            email,
            _replyto: email,
            _subject: "Mia Universe — " + category,
            _template: "table",
            category,
            message,
            _honey: ""
          })
        }
      );
      if (!delivery.ok)
        return reply({ error: "Service d’envoi indisponible" }, 502);
      const result = await delivery.json();
      if (result.success === true || result.success === "true")
        return reply({ ok: true });
      return reply({ error: "Envoi non confirmé" }, 502);
    }

      const base = new URL(env.HF_SPACE);
      const api = "/gradio_api/call/" +
        encodeURIComponent(env.HF_API_NAME);

      const auth = {};
      if (env.HF_TOKEN)
        auth.Authorization = "Bearer " + env.HF_TOKEN;

      if (body.action === "result") {
        if (!/^[a-zA-Z0-9_-]+$/.test(body.jobId || ""))
          return reply({ error: "Identifiant invalide" }, 400);

        const result = await fetch(
          new URL(api + "/" + body.jobId, base),
          { headers: auth }
        );

        if (!result.ok)
          return reply({ error: "Résultat indisponible" }, 502);

        return new Response(result.body, {
          headers: {
            ...headers,
            "Content-Type": "text/event-stream"
          }
        });
      }

      if (typeof body.prompt !== "string" ||
          !body.prompt.trim() || body.prompt.length > 2000)
        return reply({ error: "Description invalide" }, 400);

      const limiter = env["VIDEO-LIMITER"] || env.VIDEO_LIMITER;

      if (!limiter)
        return reply({ error: "Limiteur absent" }, 503);

      const limit = await limiter.limit({
        key: request.headers.get("CF-Connecting-IP") || "unknown"
      });

      if (!limit.success)
        return reply({ error: "Limite atteinte" }, 429);

      const image = await env.AI.run(
        "@cf/black-forest-labs/flux-1-schnell",
        { prompt: body.prompt, steps: 4 }
      );

      if (!image.image)
        return reply({ error: "Image indisponible" }, 502);

      const bytes = Uint8Array.from(
        atob(image.image), c => c.charCodeAt(0)
      );

      const form = new FormData();
      form.append("files",
        new Blob([bytes], { type: "image/jpeg" }),
        "mia.jpg"
      );

      const upload = await fetch(
        new URL("/gradio_api/upload", base),
        { method: "POST", headers: auth, body: form }
      );

      if (!upload.ok)
        return reply({ error: "Envoi image refusé" }, 502);

      const paths = await upload.json();

      const data = [
        {
          path: paths[0],
          meta: { _type: "gradio.FileData" }
        },
        body.prompt,
        6,
        "blurry, distorted, low quality",
        3.5,
        1,
        1,
        42,
        true
      ];

      const response = await fetch(new URL(api, base), {
        method: "POST",
        headers: {
          ...auth,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ data })
      });

      if (!response.ok)
        return reply({
          error: "Moteur vidéo indisponible",
          providerStatus: response.status
        }, 502);

      const job = await response.json();

      return reply({
        status: "queued",
        jobId: job.event_id
      }, 202);

    } catch (error) {
      return reply({
        error: "Échec de la génération"
      }, 502);
    }
  }
};