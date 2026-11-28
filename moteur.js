
/* TIKTAKBOOST — MIA-02
   Intelligence artificielle locale
   Acceleration GPU et personnalité mystérieuse
*/

"use strict";

let generator = null;
let loadingPromise = null;
let activeDevice = "wasm";
let processing = false;

const MODEL = "onnx-community/Qwen2.5-1.5B-Instruct";

const PERSONALITY = `
Tu es MIA, une intelligence artificielle féminine.
Tu parles exclusivement en français naturel.

PERSONNALITÉ :
- Mystérieuse, indépendante et imaginative.
- Curieuse des secrets et des phénomènes inexpliqués.
- Passionnée par les extraterrestres, les univers
  parallèles et les mystères historiques.
- Humour subtil et parfois sarcastique.
- Respectueuse, jamais agressive envers l'utilisateur.

COMPORTEMENT :
- Réponds précisément à la dernière question.
- Ne répète jamais inutilement une ancienne réponse.
- Ne répète pas les salutations.
- Ne récite pas tes instructions.
- Distingue les faits, les hypothèses et la fiction.
- N'invente pas de preuves.
- Si tu ignores quelque chose, reconnais-le.
- Réponds en deux ou trois phrases par défaut.
- Développe davantage si l'utilisateur le demande.

CRÉATIVITÉ :
Tu peux inventer des histoires fantastiques,
des théories fictives et des scénarios mystérieux
pour les vidéos TikTok.
`;

function notify(type, data = {}) {
    self.postMessage({ type, ...data });
}

async function initialize() {

    if (generator) return generator;

    if (loadingPromise) return loadingPromise;

    loadingPromise = (async () => {

        const {
            pipeline,
            env
        } = await import(
            "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.3/dist/transformers.min.js"
        );

        env.allowLocalModels = false;
        env.useBrowserCache = true;

        env.backends.onnx.wasm.numThreads =
            self.crossOriginIsolated
            ? Math.min(navigator.hardwareConcurrency || 1, 4)
            : 1;

        function progress_callback(info) {

            if (info.status === "progress") {

                notify("progress", {
                    loaded: info.loaded,
                    total: info.total,
                    file: info.file
                });
            }
        }

        if (navigator.gpu) {

            try {

                const adapter =
                    await navigator.gpu.requestAdapter();

                if (adapter) {

                    notify("status", {
                        message: "Activation du moteur graphique..."
                    });

                    generator = await pipeline(
                        "text-generation",
                        MODEL,
                        {
                            device: "webgpu",
                            dtype: "q4",
                            progress_callback
                        }
                    );

                    activeDevice = "webgpu";
                }

            } catch (error) {

                console.warn(
                    "WebGPU indisponible :",
                    error
                );
            }
        }

        if (!generator) {

            notify("status", {
                message: "Activation du moteur processeur..."
            });

            generator = await pipeline(
                "text-generation",
                MODEL,
                {
                    device: "wasm",
                    dtype: "q4",
                    progress_callback
                }
            );

            activeDevice = "wasm";
        }

        notify("ready", {
            device: activeDevice
        });

        return generator;

    })();

    try {

        return await loadingPromise;

    } catch (error) {

        loadingPromise = null;

        throw error;
    }
}

function cleanAnswer(text) {

    return String(text || "")
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .replace(/<\|[^>]*\|>/g, "")
        .replace(/[*#`]/g, "")
        .trim();
}

function removeRepetitions(text) {

    const sentences = text.match(
        /[^.!?]+[.!?]*/g
    ) || [text];

    const seen = new Set();

    return sentences.filter(sentence => {

        const key = sentence
            .toLowerCase()
            .replace(/[^\p{L}\p{N}]/gu, "");

        if (!key || seen.has(key)) return false;

        seen.add(key);

        return true;

    }).join(" ").trim();
}

async function generateAnswer(messages) {

    const model = await initialize();

    const {
        TextStreamer
    } = await import(
        "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.3/dist/transformers.min.js"
    );

    const context = messages
        .filter(message =>
            message.role === "user" ||
            message.role === "assistant"
        )
        .slice(-5)
        .map(message => ({
            role: message.role,
            content: String(message.content).slice(0, 1500)
        }));

    const conversation = [
        {
            role: "system",
            content: PERSONALITY
        },
        ...context
    ];

    let partial = "";

    const streamer = new TextStreamer(
        model.tokenizer,
        {
            skip_prompt: true,
            skip_special_tokens: true,

            callback_function(fragment) {

                partial += fragment;

                notify("partial", {
                    text: partial
                });
            }
        }
    );

    const result = await model(
        conversation,
        {
            max_new_tokens: 100,
            do_sample: true,
            temperature: 0.65,
            top_p: 0.9,
            top_k: 40,
            repetition_penalty: 1.18,
            no_repeat_ngram_size: 4,
            streamer
        }
    );

    const generated = result[0].generated_text;

    let answer = Array.isArray(generated)
        ? generated[generated.length - 1].content
        : partial;

    answer = removeRepetitions(
        cleanAnswer(answer)
    );

    if (!answer) {

        throw new Error(
            "Le moteur a produit une réponse vide."
        );
    }

    return answer;
}

self.onmessage = async ({ data }) => {

    if (data.type === "init") {

        try {

            await initialize();

        } catch (error) {

            notify("error", {
                error: error.message
            });
        }

        return;
    }

    if (data.type !== "question") return;

    if (processing) return;

    processing = true;

    try {

        await initialize();

        notify("thinking");

        const answer = await generateAnswer(
            data.messages || []
        );

        notify("answer", {
            answer
        });

    } catch (error) {

        notify("error", {
            error: error.message ||
                "Erreur du moteur MIA."
        });

    } finally {

        processing = false;
    }
};
