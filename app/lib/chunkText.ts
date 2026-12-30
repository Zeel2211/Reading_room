import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'

export async function chunkText(text: string): Promise<string[]> {
    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1200,
        chunkOverlap: 200
    })
    return await splitter.splitText(text)
}