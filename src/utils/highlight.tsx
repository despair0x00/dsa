import React from 'react';
import type { CodeLanguage } from '../types';

interface Token {
  type: 'plain' | 'keyword' | 'string' | 'comment' | 'number' | 'func' | 'decorator' | 'type' | 'operator';
  value: string;
}

const PYTHON_KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
  'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally',
  'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
  'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
]);

const PYTHON_BUILTINS = new Set([
  'print', 'len', 'range', 'int', 'str', 'float', 'bool', 'list', 'dict',
  'set', 'tuple', 'open', 'type', 'isinstance', 'enumerate', 'zip', 'sum',
  'min', 'max', 'sorted', 'super', 'property', 'classmethod', 'staticmethod',
  'Exception', 'ValueError', 'TypeError', 'KeyError', 'FileNotFoundError',
  'ZeroDivisionError', 'RuntimeError', 'IndexError', 'AttributeError',
  'Optional', 'Annotated', 'Any', 'Depends', 'HTTPException', 'Path',
]);

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET',
  'DELETE', 'CREATE', 'TABLE', 'DROP', 'ALTER', 'ADD', 'COLUMN', 'PRIMARY',
  'KEY', 'FOREIGN', 'REFERENCES', 'NOT', 'NULL', 'UNIQUE', 'DEFAULT', 'CHECK',
  'INDEX', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'ON', 'AS',
  'GROUP', 'BY', 'HAVING', 'ORDER', 'ASC', 'DESC', 'LIMIT', 'OFFSET', 'AND',
  'OR', 'IN', 'IS', 'LIKE', 'ILIKE', 'BETWEEN', 'DISTINCT', 'COUNT', 'SUM',
  'AVG', 'MIN', 'MAX', 'BEGIN', 'COMMIT', 'ROLLBACK', 'TRANSACTION', 'INTEGER',
  'TEXT', 'REAL', 'BOOLEAN', 'SERIAL', 'VARCHAR', 'TIMESTAMP', 'NUMERIC',
  'AUTO_INCREMENT', 'AUTOINCREMENT', 'CONSTRAINT', 'CASCADE', 'RETURNING',
  'EXISTS', 'IF', 'UNION', 'ALL', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
]);

const BASH_KEYWORDS = new Set([
  'git', 'python', 'python3', 'pip', 'pytest', 'uvicorn', 'alembic', 'curl',
  'psql', 'source', 'cd', 'mkdir', 'ls', 'cp', 'mv', 'rm', 'echo', 'export',
  'cat', 'ruff', 'black', 'docker', 'gunicorn', 'poetry', 'uv',
]);

const HTTP_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'HTTP/1.1', 'HTTP/2']);

function tokenizeLine(line: string, lang: CodeLanguage): Token[] {
  if (lang === 'text' || lang === 'markdown') {
    if (lang === 'markdown') {
      if (line.startsWith('#')) return [{ type: 'keyword', value: line }];
      if (line.startsWith('```')) return [{ type: 'comment', value: line }];
      if (line.trimStart().startsWith('- ') || line.trimStart().startsWith('* ')) {
        return [{ type: 'func', value: line }];
      }
    }
    return [{ type: 'plain', value: line }];
  }

  if (lang === 'gitignore') {
    if (line.trimStart().startsWith('#')) return [{ type: 'comment', value: line }];
    if (line.trimStart().startsWith('!')) return [{ type: 'decorator', value: line }];
    return [{ type: 'string', value: line }];
  }

  if (lang === 'http') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('//') || trimmed.startsWith('#')) {
      return [{ type: 'comment', value: line }];
    }
    const headerMatch = /^([A-Za-z-]+)(:\s*)(.*)$/.exec(line);
    if (headerMatch && !HTTP_METHODS.has(headerMatch[1])) {
      return [
        { type: 'func', value: headerMatch[1] },
        { type: 'operator', value: headerMatch[2] },
        { type: 'string', value: headerMatch[3] },
      ];
    }
  }

  const tokens: Token[] = [];
  let i = 0;
  const n = line.length;

  while (i < n) {
    const ch = line[i];

    // Comments
    if (
      (lang === 'python' || lang === 'bash' || lang === 'yaml' || lang === 'ini') &&
      ch === '#'
    ) {
      tokens.push({ type: 'comment', value: line.slice(i) });
      break;
    }
    if (lang === 'sql' && ch === '-' && line[i + 1] === '-') {
      tokens.push({ type: 'comment', value: line.slice(i) });
      break;
    }

    // Python decorators
    if (lang === 'python' && ch === '@' && (i === 0 || /\s/.test(line[i - 1]))) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_.]/.test(line[j])) j++;
      tokens.push({ type: 'decorator', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Strings (single/double/backtick, with optional f/r/b prefix in Python)
    if (
      lang === 'python' &&
      /[frbFRB]/.test(ch) &&
      (line[i + 1] === '"' || line[i + 1] === "'") &&
      (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))
    ) {
      const quote = line[i + 1];
      let j = i + 2;
      while (j < n) {
        if (line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      tokens.push({ type: 'string', value: line.slice(i, j) });
      i = j;
      continue;
    }

    if (ch === '"' || ch === "'" || (lang === 'bash' && ch === '`')) {
      const quote = ch;
      let j = i + 1;
      // Handle triple quote start on same line
      if (lang === 'python' && line.slice(i, i + 3) === quote.repeat(3)) {
        const endIdx = line.indexOf(quote.repeat(3), i + 3);
        j = endIdx === -1 ? n : endIdx + 3;
      } else {
        while (j < n) {
          if (line[j] === '\\') {
            j += 2;
            continue;
          }
          if (line[j] === quote) {
            j++;
            break;
          }
          j++;
        }
      }
      tokens.push({ type: 'string', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
      let j = i + 1;
      while (j < n && /[0-9._]/.test(line[j])) j++;
      tokens.push({ type: 'number', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Identifiers / keywords
    if (/[A-Za-z_]/.test(ch)) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_/-]/.test(line[j]) && (lang === 'http' || (line[j] !== '-' && line[j] !== '/'))) {
        j++;
      }
      const word = line.slice(i, j);
      const nextChar = line[j];

      if (lang === 'python') {
        if (PYTHON_KEYWORDS.has(word)) {
          tokens.push({ type: 'keyword', value: word });
        } else if (PYTHON_BUILTINS.has(word)) {
          tokens.push({ type: 'type', value: word });
        } else if (nextChar === '(') {
          tokens.push({ type: 'func', value: word });
        } else {
          tokens.push({ type: 'plain', value: word });
        }
      } else if (lang === 'sql') {
        if (SQL_KEYWORDS.has(word.toUpperCase())) {
          tokens.push({ type: 'keyword', value: word });
        } else if (nextChar === '(') {
          tokens.push({ type: 'func', value: word });
        } else {
          tokens.push({ type: 'plain', value: word });
        }
      } else if (lang === 'json') {
        if (word === 'true' || word === 'false' || word === 'null') {
          tokens.push({ type: 'keyword', value: word });
        } else {
          tokens.push({ type: 'plain', value: word });
        }
      } else if (lang === 'bash') {
        if (BASH_KEYWORDS.has(word) && (i === 0 || line[i - 1] === ' ' || line[i - 1] === '|')) {
          tokens.push({ type: 'func', value: word });
        } else {
          tokens.push({ type: 'plain', value: word });
        }
      } else if (lang === 'http') {
        if (HTTP_METHODS.has(word)) {
          tokens.push({ type: 'keyword', value: word });
        } else {
          tokens.push({ type: 'plain', value: word });
        }
      } else if (lang === 'yaml' || lang === 'ini') {
        if (line[j] === ':' || line[j] === '=') {
          tokens.push({ type: 'func', value: word });
        } else if (word === 'true' || word === 'false' || word === 'null') {
          tokens.push({ type: 'keyword', value: word });
        } else {
          tokens.push({ type: 'plain', value: word });
        }
      } else {
        tokens.push({ type: 'plain', value: word });
      }
      i = j;
      continue;
    }

    // Bash flags
    if (lang === 'bash' && ch === '-' && /[A-Za-z-]/.test(line[i + 1] ?? '') && (i === 0 || /\s/.test(line[i - 1]))) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_-]/.test(line[j])) j++;
      tokens.push({ type: 'type', value: line.slice(i, j) });
      i = j;
      continue;
    }

    // Operators / punctuation
    tokens.push({ type: 'plain', value: ch });
    i++;
  }

  return tokens;
}

export function HighlightedCode({ code, language }: { code: string; language: CodeLanguage }) {
  const lines = code.split('\n');
  return (
    <>
      {lines.map((line, lineIdx) => {
        const tokens = tokenizeLine(line, language);
        return (
          <React.Fragment key={lineIdx}>
            {tokens.map((tok, tokIdx) =>
              tok.type === 'plain' ? (
                <React.Fragment key={tokIdx}>{tok.value}</React.Fragment>
              ) : (
                <span key={tokIdx} className={`tok-${tok.type}`}>
                  {tok.value}
                </span>
              )
            )}
            {lineIdx < lines.length - 1 ? '\n' : null}
          </React.Fragment>
        );
      })}
    </>
  );
}

/**
 * Minimal safe inline formatter supporting **bold** and `code`.
 */
export function InlineText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const seg = match[0];
    if (seg.startsWith('**') && seg.endsWith('**')) {
      parts.push(<strong key={key++}>{seg.slice(2, -2)}</strong>);
    } else if (seg.startsWith('`') && seg.endsWith('`')) {
      parts.push(
        <code key={key++} className="inline-code">
          {seg.slice(1, -1)}
        </code>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <>{parts}</>;
}
