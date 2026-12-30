export const LEVELS = {
  summary:  { label: "Summary",       budget: 5,  queries: 1, steps: 1, instruction: "Answer in at most 3 sentences." },
  thinking: { label: "Thinking",      budget: 10, queries: 1, steps: 1, instruction: "Answer clearly in 1 to 3 short paragraphs." },
  high:     { label: "High thinking", budget: 20, queries: 3, steps: 1, instruction: "Give a thorough answer. Explain the reasoning and use the books' own examples and studies." },
  deep:     { label: "Deep thinking", budget: 30, queries: 3, steps: 2, instruction: "Give a deep, well-structured answer: the main idea, supporting evidence, nuances or exceptions, and what it means in practice." },
} as const;

export type Level = keyof typeof LEVELS;