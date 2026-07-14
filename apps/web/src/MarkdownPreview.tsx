import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownPreviewProps {
  content: string;
  hasNote: boolean;
}

function stripLeadingYamlFrontmatter(content: string): string {
  const openingDelimiter = /^---(\r?\n)/.exec(content);

  if (!openingDelimiter) {
    return content;
  }

  const lineEnding = openingDelimiter[1];
  const closingDelimiter = `${lineEnding}---${lineEnding}`;
  const closingIndex = content.indexOf(closingDelimiter, 3);

  if (closingIndex === -1) {
    return content;
  }

  return content.slice(closingIndex + closingDelimiter.length);
}

export function MarkdownPreview({ content, hasNote }: MarkdownPreviewProps) {
  const renderedContent = stripLeadingYamlFrontmatter(content).trim();

  if (!hasNote) {
    return (
      <div className="markdown-preview markdown-preview-empty" aria-label="Rendered Markdown">
        No note selected
      </div>
    );
  }

  if (!renderedContent) {
    return (
      <div className="markdown-preview markdown-preview-empty" aria-label="Rendered Markdown">
        No Markdown content
      </div>
    );
  }

  return (
    <div className="markdown-preview" aria-label="Rendered Markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          input: ({ node: _node, ...props }) => (
            <input
              {...props}
              aria-label={props.checked ? "Completed task" : "Incomplete task"}
            />
          ),
        }}
      >
        {renderedContent}
      </ReactMarkdown>
    </div>
  );
}
