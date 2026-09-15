import "server-only";
import {
  env,
  pipeline,
  type FeatureExtractionPipeline,
} from "@huggingface/transformers";

/**
 * Runs fully locally — no API call, no cost, no external key. OpenRouter has
 * no free embedding model (verified against their live model list), so this
 * demo computes embeddings itself with a small open-weights model instead.
 *
 * Tradeoff: on a cold serverless invocation, the ~25MB quantized model has to
 * be downloaded once (cached to /tmp for the lifetime of that container —
 * Vercel's filesystem is read-only outside /tmp). Warm invocations reuse the
 * already-loaded pipeline via the module-level singleton below and are fast.
 */
const MODEL_ID = "Xenova/all-MiniLM-L6-v2";
export const EMBEDDING_DIMENSIONS = 384;

env.cacheDir = "/tmp/.cache/transformers";
env.allowRemoteModels = true;
env.allowLocalModels = false;

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (!extractorPromise) {
    extractorPromise = pipeline("feature-extraction", MODEL_ID, {
      dtype: "q8",
    });
  }
  return extractorPromise;
}

export async function embedText(text: string): Promise<number[]> {
  const extractor = await getExtractor();
  const output = await extractor(text, { pooling: "mean", normalize: true });
  return Array.from(output.data as Float32Array);
}
