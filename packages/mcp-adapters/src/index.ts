export interface ToolDefinition<Input = unknown, Output = unknown> {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute(input: Input): Promise<Output>;
}

function normalizeIdentifier(value: string, label: string): string {
  const normalized = value
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/g, '');
  if (!normalized) throw new TypeError(`${label} must contain at least one letter or number.`);
  return normalized;
}

export function namespaceTool<Input, Output>(
  pluginId: string,
  tool: ToolDefinition<Input, Output>
): ToolDefinition<Input, Output> {
  if (!tool || typeof tool !== 'object') throw new TypeError('Tool definition is required.');
  const plugin = normalizeIdentifier(pluginId, 'Plugin identifier');
  const name = normalizeIdentifier(tool.name, 'Tool name');
  return { ...tool, name: `${plugin}__${name}` };
}
