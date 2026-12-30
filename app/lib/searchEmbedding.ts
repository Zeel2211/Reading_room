import { embed } from "ai";
import { embeddingQueryModel } from "./model/model";

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function searchEmbedding(text: string): Promise<number[]> {
    let lastError: unknown = null;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            const { embedding } = await embed({
                model: embeddingQueryModel,
                value: text,
                dimensions: 1536,
            });
            console.log(
                `Embedding query: model=nvidia/nemotron-3.5-embed-1b input_type=query status=ok`
            );
            return embedding;
        } catch (error: unknown) {
            lastError = error;
            const message = error instanceof Error ? error.message : String(error);
            const status = (error as { statusCode?: number })?.statusCode;
            console.log(
                `Embedding query: model=nvidia/nemotron-3.5-embed-1b input_type=query status=${status ?? 'unknown'} attempt=${attempt}/${MAX_RETRIES} error=${message}`
            );

            if (attempt < MAX_RETRIES) {
                const delayMs = BASE_DELAY_MS * Math.pow(2, attempt - 1);
                await sleep(delayMs);
            }
        }
    }

    throw lastError;
}
