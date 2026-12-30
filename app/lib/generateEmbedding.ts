import { embedMany } from 'ai'
import { embeddingPassageModel } from './model/model'

export async function generateEmbeddings(chunks: string[]) {

    const { embeddings } = await embedMany({
        model: embeddingPassageModel,
        values: chunks,
        dimensions: 1536
    })
    return embeddings
}