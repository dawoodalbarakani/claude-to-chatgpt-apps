export interface ToolDefinition<Input=unknown,Output=unknown>{name:string;description:string;inputSchema:Record<string,unknown>;execute(input:Input):Promise<Output>}
export function namespaceTool<T extends ToolDefinition>(pluginId:string,tool:T):T{const p=pluginId.replace(/[^a-zA-Z0-9_-]/g,'-');const n=tool.name.replace(/[^a-zA-Z0-9_-]/g,'-');return{...tool,name:p+'__'+n}}
