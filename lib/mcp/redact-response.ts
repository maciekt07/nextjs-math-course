type MCPContentItem = {
  text?: string;
  type: string;
};

type MCPResponse = {
  content: MCPContentItem[];
};

type Redaction = {
  field: string;
  replacement: string;
};

const jsonFenceStart = "```json\n";
const jsonFenceEnd = "\n```";

export function redactResponse<T extends MCPResponse>(
  response: T,
  redactions: readonly Redaction[],
): T {
  const replacements = new Map(
    redactions.map(({ field, replacement }) => [field, replacement] as const),
  );

  return {
    ...response,
    content: response.content.map((item) =>
      typeof item.text === "string"
        ? { ...item, text: redactText(item.text, replacements) }
        : item,
    ),
  } as T;
}

export function redactField(
  field: string,
  replacement = "[redacted]",
): Redaction {
  return { field, replacement };
}

function redactText(text: string, replacements: Map<string, string>): string {
  return redactUnfencedJson(redactFencedJson(text, replacements), replacements);
}

function redactFencedJson(
  text: string,
  replacements: Map<string, string>,
): string {
  let result = "";
  let lastIndex = 0;

  while (true) {
    const fenceIndex = text.indexOf(jsonFenceStart, lastIndex);
    if (fenceIndex === -1) break;

    const valueStart = fenceIndex + jsonFenceStart.length;
    let valueEnd = text.indexOf(jsonFenceEnd, valueStart);
    let redacted: string | null = null;

    while (valueEnd !== -1) {
      redacted = redactJson(text.slice(valueStart, valueEnd), replacements);
      if (redacted !== null) break;
      valueEnd = text.indexOf(jsonFenceEnd, valueEnd + 1);
    }

    if (redacted === null) break;

    result += text.slice(lastIndex, valueStart) + redacted;
    lastIndex = valueEnd;
  }

  return lastIndex === 0 ? text : result + text.slice(lastIndex);
}

// find-by-id returns the document as unfenced JSON
function redactUnfencedJson(
  text: string,
  replacements: Map<string, string>,
): string {
  const valueStart = text.search(/[{[]/);
  if (valueStart === -1) return text;

  const valueEnd = text.lastIndexOf(text[valueStart] === "{" ? "}" : "]");
  if (valueEnd <= valueStart) return text;

  const redacted = redactJson(
    text.slice(valueStart, valueEnd + 1),
    replacements,
  );
  if (redacted === null) return text;

  return text.slice(0, valueStart) + redacted + text.slice(valueEnd + 1);
}

function redactJson(
  json: string,
  replacements: Map<string, string>,
): string | null {
  try {
    return JSON.stringify(redactValue(JSON.parse(json), replacements)) ?? null;
  } catch {
    return null;
  }
}

function redactValue(
  value: unknown,
  replacements: Map<string, string>,
): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, replacements));
  }

  if (!value || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => {
      const replacement = replacements.get(key);
      return [
        key,
        replacement !== undefined
          ? replacement
          : redactValue(child, replacements),
      ];
    }),
  );
}
