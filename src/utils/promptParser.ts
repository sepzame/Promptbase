import { PromptVariable } from '../types';

export function formatLabel(name: string): string {
  return name
    .replace(/[_-]/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

/**
 * Extracts variable placeholders from a prompt string.
 * Supports {{variable}}, [variable], <variable>
 */
export function extractVariables(template: string): PromptVariable[] {
  if (!template) return [];

  const found = new Map<string, PromptVariable>();
  // Match {{variable_name}}, [variable_name], or <variable_name>
  const regex = /(?:\{\{|\<|\[)([a-zA-Z0-9_ -]{2,50})(?:\}\}|\>|\])/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    const rawKey = match[1].trim();
    if (!rawKey) continue;
    // Skip if looks like markdown link or standard code syntax (e.g. [1], [x])
    if (/^[0-9]+$/.test(rawKey) || rawKey.toLowerCase() === 'x') continue;

    const normalizedKey = rawKey.replace(/\s+/g, '_').toLowerCase();
    if (!found.has(normalizedKey)) {
      found.set(normalizedKey, {
        name: rawKey,
        label: formatLabel(rawKey),
        placeholder: `Enter ${formatLabel(rawKey).toLowerCase()}...`,
        defaultValue: '',
      });
    }
  }

  return Array.from(found.values());
}

/**
 * Replaces all placeholders in template with provided values.
 * If value is not provided, leaves the placeholder or replaces with default.
 */
export function replaceVariables(
  template: string,
  values: Record<string, string>,
  useFallbackDefault = false
): string {
  if (!template) return '';

  return template.replace(
    /(?:\{\{|\<|\[)([a-zA-Z0-9_ -]{2,50})(?:\}\}|\>|\])/g,
    (fullMatch, rawKey) => {
      const trimmed = rawKey.trim();
      const normalized = trimmed.replace(/\s+/g, '_').toLowerCase();

      if (values[trimmed] !== undefined && values[trimmed].trim() !== '') {
        return values[trimmed];
      }
      if (values[normalized] !== undefined && values[normalized].trim() !== '') {
        return values[normalized];
      }
      return useFallbackDefault ? `[${trimmed}]` : fullMatch;
    }
  );
}

/**
 * Splits template into text chunks and variable chunks for rich highlighting
 */
export interface TemplatePart {
  text: string;
  isVariable: boolean;
  varName?: string;
}

export function parseTemplateParts(template: string): TemplatePart[] {
  const parts: TemplatePart[] = [];
  const regex = /(?:\{\{|\<|\[)([a-zA-Z0-9_ -]{2,50})(?:\}\}|\>|\])/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        text: template.substring(lastIndex, match.index),
        isVariable: false,
      });
    }

    const rawKey = match[1].trim();
    parts.push({
      text: match[0],
      isVariable: true,
      varName: rawKey,
    });

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < template.length) {
    parts.push({
      text: template.substring(lastIndex),
      isVariable: false,
    });
  }

  return parts;
}
