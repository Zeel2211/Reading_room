import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

const nvidia = (inputType?: 'passage' | 'query') => {
    if (!process.env.NVIDIA_API_KEY) {
        throw new Error("NVIDIA_API_KEY is not set. Add it to .env (see .env.example).");
    }
    return createOpenAICompatible({
        name: "nvidia",
        baseURL: "https://integrate.api.nvidia.com/v1",
        apiKey: process.env.NVIDIA_API_KEY,
        supportsStructuredOutputs: true,
        fetch: inputType ? async (url, options) => {
            const body = JSON.parse(options?.body as string);
            return fetch(url, {
                ...options,
                body: JSON.stringify({ ...body, input_type: inputType }),
            });
        } : undefined,
    });
}
export const embeddingPassageModel = nvidia('passage').embeddingModel('nvidia/nemotron-3.5-embed-1b')
export const embeddingQueryModel = nvidia('query').embeddingModel('nvidia/nemotron-3.5-embed-1b')

export const model = nvidia().chatModel("nvidia/nemotron-3.5-super-vl-120b-a12b")