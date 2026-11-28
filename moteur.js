
/* TIKTAKBOOST — MIA-02
   Intelligence artificielle locale
   Acceleration GPU et personnalité mystérieuse
*/

"use strict";

let generator = null;
let loadingPromise = null;
let activeDevice = "wasm";
let processing = false;

const MODEL = "onnx-community/Qwen2.5-0.5B-Instruct";

const PERSONALITY = `Tu es MIA, assistante de TIKTAKBOOST. Tu tutoies et réponds en français naturel, directement, en deux phrases courtes. Tu es mystérieuse, imaginative, curieuse des phénomènes inexpliqués. Tu distingues faits, hypothèses et fiction. Ne répète pas tes réponses. Si tu ignores quelque chose, dis-le.`;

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
        .slice(-3)
        .map(message => ({
            role: message.role,
            content: String(message.content).slice(0, 1500)
        }));

    const extra = messages.find(m => m.role === 'system')?.content || '';
    const knowledge = extra.includes('Informations TikTok :') ? extra.split('Informations TikTok :')[1].slice(0,1000) : '';
    const conversation = [
        {
            role: "system",
            content: PERSONALITY + (knowledge ? '\nTikTok : ' + knowledge : '')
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
            max_new_tokens: 48,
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
