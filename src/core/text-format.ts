export interface TextFormat { bom: boolean; newline: string; mixed: boolean }
export function decodeDocument(text: string): { body: string; format: TextFormat } {
  const bom = text.startsWith("\uFEFF");
  const body = bom ? text.slice(1) : text;
  if (body.includes("\0")) throw new Error("This file appears to use an unsupported encoding or contain binary data. Open it in your previous editor; Kora will not convert it.");
  const kinds = new Set(body.match(/\r\n|\r|\n/g) ?? []);
  return { body, format: { bom, newline: kinds.values().next().value ?? "\n", mixed: kinds.size > 1 } };
}
