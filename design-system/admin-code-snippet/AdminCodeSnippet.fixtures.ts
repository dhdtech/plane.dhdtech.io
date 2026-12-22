/** Story data for AdminCodeSnippet -- consumed by the generated stories. */
export const copies: string[] = [];

const CODE = '<script>alert(1)</script>\ncurl -X POST https://api.example.com/admin/setup';

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    code: CODE,
    language: 'bash',
    onCopy: (value: string) => {
      copies.push(value);
    },
  },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
