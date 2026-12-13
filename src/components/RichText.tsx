import { Check, Copy } from "lucide-react";
import { useState } from "react";

interface RichTextProps {
  content: string;
  onCopy?: (text: string) => void;
}

interface TextSegment {
  type: "text" | "code";
  content: string;
  language?: string;
}

function parseSegments(raw: string): TextSegment[] {
  const segments: TextSegment[] = [];
  const fenceRegex = /```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        content: raw.slice(lastIndex, match.index),
      });
    }
    segments.push({
      type: "code",
      language: match[1] || "code",
      content: match[2].replace(/\n$/, ""),
    });
    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < raw.length) {
    segments.push({
      type: "text",
      content: raw.slice(lastIndex),
    });
  }

  return segments;
}

function renderInline(line: string) {
  const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-mono text-[0.88em] px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-violet-700 dark:text-violet-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function CodeFence({
  language,
  code,
  onCopy,
}: {
  language: string;
  code: string;
  onCopy?: (text: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      onCopy?.(code);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onCopy?.("");
    }
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-900/90 text-xs text-slate-400">
        <span className="font-mono">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-xs sm:text-sm font-mono leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function RichText({ content, onCopy }: RichTextProps) {
  const segments = parseSegments(content);

  return (
    <div className="space-y-2.5 text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
      {segments.map((seg, idx) => {
        if (seg.type === "code") {
          return (
            <CodeFence
              key={idx}
              language={seg.language || "code"}
              code={seg.content}
              onCopy={onCopy}
            />
          );
        }

        const lines = seg.content.split("\n");
        return (
          <div key={idx} className="space-y-1.5">
            {lines.map((rawLine, lineIdx) => {
              const line = rawLine.trimEnd();
              if (!line.trim()) {
                return <div key={lineIdx} className="h-1" />;
              }
              if (line.startsWith("### ")) {
                return (
                  <h4
                    key={lineIdx}
                    className="font-semibold text-base text-slate-900 dark:text-white pt-1"
                  >
                    {renderInline(line.slice(4))}
                  </h4>
                );
              }
              if (line.startsWith("## ")) {
                return (
                  <h3
                    key={lineIdx}
                    className="font-semibold text-lg text-slate-900 dark:text-white pt-1.5"
                  >
                    {renderInline(line.slice(3))}
                  </h3>
                );
              }
              if (/^[-*•]\s+/.test(line)) {
                return (
                  <div key={lineIdx} className="flex gap-2.5 pl-1">
                    <span className="text-violet-600 dark:text-violet-400 select-none">
                      •
                    </span>
                    <span className="flex-1 min-w-0">
                      {renderInline(line.replace(/^[-*•]\s+/, ""))}
                    </span>
                  </div>
                );
              }
              if (/^\d+\.\s+/.test(line)) {
                const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
                if (numMatch) {
                  return (
                    <div key={lineIdx} className="flex gap-2.5 pl-1">
                      <span className="font-mono text-xs pt-1 text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {numMatch[1]}
                      </span>
                      <span className="flex-1 min-w-0">
                        {renderInline(numMatch[2])}
                      </span>
                    </div>
                  );
                }
              }
              return <p key={lineIdx}>{renderInline(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
}
