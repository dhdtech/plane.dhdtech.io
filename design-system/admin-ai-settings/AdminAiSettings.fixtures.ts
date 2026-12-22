/** Story data for AdminAiSettings -- consumed by the generated stories. */
import type { AdminAiConfig } from './AdminAiSettings';

export const submissions: Array<AdminAiConfig> = [];

const base = {
  initialValues: {
    provider: 'openai',
    model: 'gpt-4.1',
    apiKey: 'sk-live-ai-secret-123',
    address: 'https://api.openai.com/v1',
  },
  providers: [
    { value: 'openai', label: 'OpenAI' },
    { value: 'anthropic', label: 'Anthropic' },
  ],
  onSubmit: (config: AdminAiConfig) => {
    submissions.push(config);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  saving: { ...base, saving: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
