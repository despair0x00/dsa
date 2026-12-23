import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { CodeLanguage } from '../types';
import { HighlightedCode } from '../utils/highlight';

interface CodeBlockProps {
  code: string;
  language: CodeLanguage;
  filename?: string;
  caption?: string;
}

export function CodeBlock({ code, language, filename, caption }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="code-card">
      <div className="code-header">
        <span className="code-lang-pill">{filename || language}</span>
        <button type="button" className="copy-btn" onClick={handleCopy} aria-label="Copy snippet">
          {copied ? (
            <>
              <Check size={12} /> Copied
            </>
          ) : (
            <>
              <Copy size={12} /> Copy
            </>
          )}
        </button>
      </div>
      <pre className="code-pre">
        <code>
          <HighlightedCode code={code} language={language} />
        </code>
      </pre>
      {caption ? <div className="code-caption">{caption}</div> : null}
    </div>
  );
}
