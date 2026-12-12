export interface PromptVariable {
  name: string;
  label: string;
  description?: string;
  defaultValue?: string;
  placeholder?: string;
}

export interface PromptItem {
  id: string;
  title: string;
  description: string;
  promptTemplate: string;
  category: string;
  tags: string[];
  author: string;
  platforms: string[];
  variables: PromptVariable[];
  upvotes: number;
  downvotes: number;
  testCount: number;
  createdAt: string;
}

export type SortOption = 'trending' | 'top_rated' | 'newest' | 'most_useful';

export interface PromptFilterState {
  search: string;
  category: string;
  platform: string;
  tag: string;
  sort: SortOption;
}

export interface RunLLMRequest {
  prompt: string;
  systemInstruction?: string;
  model?: string;
  platformPersona?: string;
  temperature?: number;
}

export interface RunLLMResponse {
  result: string;
  durationMs: number;
  tokensEstimate?: number;
  modelUsed: string;
}
