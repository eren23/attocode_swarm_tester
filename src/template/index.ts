import { TemplateEngineOptions } from '../types';

function escapeHtml(str: string): string {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

function interpolate(template: string, context: Record<string, unknown>): string {
  return template.replace(/\{\{\{?\s*(\w+)\s*\}\}\}?/g, (match, key) => {
    const value = context[key];
    if (value === undefined) return '';
    const str = String(value);
    if (match.includes('{{{')) {
      return str; // safe
    } else {
      return escapeHtml(str);
    }
  });
}

export function render(template: string, context: Record<string, unknown>, options: TemplateEngineOptions & { maxDepth?: number } = {}): string {
  const { partials = {}, maxDepth = 5 } = options;
  let rendered = template;

  function processPartials(str: string, used: Set<string> = new Set(), depth: number = 0): string {
    if (depth > maxDepth) throw new Error('Max partial depth exceeded');
    return str.replace(/\{\{>\s*(\w+)\s*\}\}/g, (match, partialName) => {
      if (used.has(partialName)) throw new Error(`Circular partial: ${[...used, partialName].join(' -> ')}`);
      const newUsed = new Set(used);
      newUsed.add(partialName);
      const partial = partials[partialName];
      if (!partial) throw new Error(`Partial ${partialName} not found`);
      return processPartials(partial, newUsed, depth + 1);
    });
  }

  try {
    rendered = processPartials(rendered);
  } catch (e) {
    throw e;
  }

  rendered = interpolate(rendered, context);
  return rendered;
}