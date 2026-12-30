import { embed } from "ai";
import { embeddingQueryModel } from "./model/model";

export async function searchEmbedding(text: string) {
    const { embedding } = await embed({
        model: embeddingQueryModel,
        value: text,
        dimensions: 1536
    })
    return embedding
}