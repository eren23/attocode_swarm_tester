import { Document, Node, InlineNode } from '../types';
import { render } from '../template';
import { readFile } from 'fs/promises';
import { join } from 'path';

function escapeHtml(str: string): string {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

function renderInline(nodes: InlineNode[]): string {
  return nodes.map(node => {
    switch (node.type) {
      case 'text':
        return escapeHtml(node.value);
      case 'link':
        return `<a href="${escapeHtml(node.url)}">${escapeHtml(node.text)}</a>`;
      case 'image':
        return `<img src="${escapeHtml(node.url)}" alt="${escapeHtml(node.alt)}" />`;
      case 'emphasis':
        return `<em>${renderInline(node.children)}</em>`;
      case 'strong':
        return `<strong>${renderInline(node.children)}</strong>`;
      default:
        return '';
    }
  }).join('');
}

function renderNode(node: Node): string {
  switch (node.type) {
    case 'heading':
      return `<h${node.level}>${renderInline(node.children)}</h${node.level}>`;
    case 'paragraph':
      return `<p>${renderInline(node.children)}</p>`;
    case 'list':
      const tag = node.ordered ? 'ol' : 'ul';
      const items = node.children.map(item => `<li>${item.children.map(renderNode).join('')}</li>`).join('');
      return `<${tag}>${items}</${tag}>`;
    case 'listItem':
      return node.children.map(renderNode).join('');
    case 'codeBlock':
      const langClass = node.language ? ` class="language-${node.language}"` : '';
      return `<pre><code${langClass}>${escapeHtml(node.code)}</code></pre>`;
    case 'blockquote':
      return `<blockquote>${node.children.map(renderNode).join('')}</blockquote>`;
    case 'table':
      if (node.children.length === 0) return '<table></table>';
      const headerRow = node.children[0];
      const thead = `<thead><tr>${headerRow.children.map(cell => `<th>${escapeHtml(cell.text)}</th>`).join('')}</tr></thead>`;
      const bodyRows = node.children.slice(1);
      const tbody = bodyRows.length > 0 ? `<tbody>${bodyRows.map(row => `<tr>${row.children.map(cell => `<td>${escapeHtml(cell.text)}</td>`).join('')}</tr>`).join('')}</tbody>` : '';
      return `<table>${thead}${tbody}</table>`;
    case 'text':
      return escapeHtml(node.value);
    default:
      return '';
  }
}

function renderAstToHtml(ast: Document): string {
  return ast.children.map(renderNode).join('');
}

export async function renderToHtml(ast: Document, layoutName: string, context: Record<string, unknown>, layoutsDir: string = 'layouts'): Promise<string> {
  const htmlFragment = renderAstToHtml(ast);
  const layoutContext = { ...context, content: htmlFragment };
  const layoutPath = join(layoutsDir, `${layoutName}.html`);
  let layoutTemplate: string;
  try {
    layoutTemplate = await readFile(layoutPath, 'utf8');
  } catch (e) {
    throw new Error(`Layout ${layoutName} not found`);
  }
  // Assume no partials for now
  return render(layoutTemplate, layoutContext);
}