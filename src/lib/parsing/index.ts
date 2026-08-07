export type ParsedDocument = {
  text: string;
  pageCount: number | null;
  sections: { heading: string; start: number; end: number }[];
};

const HEADING_LINE = /^(#{1,4}\s+.+|[A-Z][A-Za-z0-9 ,'&/-]{3,80}:?\s*$|(?:Chapter|Lecture|Unit|Section|Part)\s+\d+.*)$/;

/** Lightweight structural pass: detect probable section headings so cards can cite "source section". */
export function detectSections(text: string): { heading: string; start: number; end: number }[] {
  const lines = text.split("\n");
  const sections: { heading: string; start: number; end: number }[] = [];
  let offset = 0;
  let current: { heading: string; start: number } | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length > 3 && trimmed.length < 90 && HEADING_LINE.test(trimmed) && !trimmed.endsWith(".")) {
      if (current) sections.push({ heading: current.heading, start: current.start, end: offset });
      current = { heading: trimmed.replace(/^#+\s*/, ""), start: offset };
    }
    offset += line.length + 1;
  }
  if (current) sections.push({ heading: current.heading, start: current.start, end: text.length });
  return sections;
}

export async function parseTxtOrMd(buffer: Buffer): Promise<ParsedDocument> {
  const text = buffer.toString("utf-8");
  return { text, pageCount: null, sections: detectSections(text) };
}

export async function parsePdf(buffer: Buffer): Promise<ParsedDocument> {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return { text: result.text, pageCount: result.pages.length || null, sections: detectSections(result.text) };
  } finally {
    await parser.destroy();
  }
}

export async function parseDocx(buffer: Buffer): Promise<ParsedDocument> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return { text: result.value, pageCount: null, sections: detectSections(result.value) };
}

export const SUPPORTED_EXTENSIONS = ["pdf", "txt", "md", "markdown", "docx"] as const;
export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number];

export function getExtension(filename: string): string {
  return filename.split(".").pop()?.toLowerCase() ?? "";
}

export async function parseDocument(filename: string, buffer: Buffer): Promise<ParsedDocument> {
  const ext = getExtension(filename);
  switch (ext) {
    case "pdf":
      return parsePdf(buffer);
    case "docx":
      return parseDocx(buffer);
    case "txt":
    case "md":
    case "markdown":
      return parseTxtOrMd(buffer);
    default:
      throw new UnsupportedFileTypeError(ext);
  }
}

export class UnsupportedFileTypeError extends Error {
  constructor(public extension: string) {
    super(`Unsupported file type: .${extension}. Supported: ${SUPPORTED_EXTENSIONS.join(", ")}`);
    this.name = "UnsupportedFileTypeError";
  }
}

export function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function estimatedStudyMinutes(words: number): number {
  return Math.max(1, Math.round(words / 200));
}
