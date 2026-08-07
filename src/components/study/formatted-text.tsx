import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import "katex/dist/katex.min.css";
import { cn } from "@/lib/utils";

/**
 * Renders term/definition/example/question text with markdown, LaTeX
 * formulas ($inline$ or $$block$$), and syntax-highlighted code blocks.
 * Used everywhere study content is displayed so STEM/CS material (formulas,
 * code snippets) renders correctly instead of as raw text.
 */
export function FormattedText({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("prose prose-sm dark:prose-invert max-w-none [&_p]:my-0 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex, rehypeHighlight]}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
