import { embedMany } from 'ai'
import { embeddingPassageModel } from './model/model'

const BATCH_SIZE = 32
const MAX_RETRIES = 3
const BASE_DELAY_MS = 1000

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

async function embedWithRetry(
    values: string[],
    batchNum: number,
    totalBatches: number
): Promise<number[][]> {
    let lastError: unknown = null

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            const { embeddings } = await embedMany({
                model: embeddingPassageModel,
                values,
                dimensions: 1536,
            })
            console.log(
                `Embedding batch ${batchNum}/${totalBatches}: model=nvidia/nemotron-3.5-embed-1b input_type=passage status=ok chunks=${values.length}`
            )
            return embeddings
        } catch (error: unknown) {
            lastError = error
            const message = error instanceof Error ? error.message : String(error)
            const status = (error as { statusCode?: number })?.statusCode
            console.log(
                `Embedding batch ${batchNum}/${totalBatches}: model=nvidia/nemotron-3.5-embed-1b input_type=passage status=${status ?? 'unknown'} attempt=${attempt}/${MAX_RETRIES} error=${message}`
            )

            if (attempt < MAX_RETRIES) {
                const delayMs = BASE_DELAY_MS * Math.pow(2, attempt - 1)
                await sleep(delayMs)
            }
        }
    }

    throw lastError
}

export async function generateEmbeddings(chunks: string[]): Promise<number[][]> {
    const totalBatches = Math.ceil(chunks.length / BATCH_SIZE)
    const allEmbeddings: number[][] = []

    for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
        const batch = chunks.slice(i, i + BATCH_SIZE)
        const batchNum = Math.floor(i / BATCH_SIZE) + 1
        const embeddings = await embedWithRetry(batch, batchNum, totalBatches)
        allEmbeddings.push(...embeddings)
    }

    return allEmbeddings
}
