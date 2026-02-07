import type {
  AstNode,
  HeadingNode,
  ParagraphNode,
  TextNode,
  EmphasisNode,
  StrongNode,
  LinkNode,
  ImageNode,
  CodeBlockNode,
  ListNode,
  ListItemNode,
  BlockquoteNode,
  TableNode,
  TableRowNode,
  TableCellNode,
  DocumentNode,
  MarkdownDocument,
} from '../parser';

/**
 * Parse markdown string to AST
 * @param md - Raw markdown string
 * @returns Document node with children
 */
export function parseMarkdown(md: string): DocumentNode {
  const lines = md.split('\n');
  const children: AstNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') {
      i++;
      continue;
    }

    // Check for code block
    const codeBlockStart = isCodeBlockStart(line);
    if (codeBlockStart !== false) {
      const { node, newIndex } = parseCodeBlock(lines, i, codeBlockStart);
      children.push(node);
      i = newIndex;
      continue;
    }

    // Check for heading
    const headingLevel = isHeading(line);
    if (headingLevel > 0) {
      children.push(parseHeading(line, headingLevel));
      i++;
      continue;
    }

    // Check for list item
    const listInfo = isListItem(line);
    if (listInfo) {
      const { node, newIndex } = parseList(lines, i, listInfo.ordered, listInfo.marker);
      children.push(node);
      i = newIndex;
      continue;
    }

    // Check for blockquote
    if (isBlockquote(line)) {
      const { node, newIndex } = parseBlockquote(lines, i);
      children.push(node);
      i = newIndex;
      continue;
    }

    // Check for table
    if (looksLikeTable(lines, i)) {
      const { node, newIndex } = parseTable(lines, i);
      children.push(node);
      i = newIndex;
      continue;
    }

    // Default to paragraph
    const { node, newIndex } = parseParagraph(lines, i);
    children.push(node);
    i = newIndex;
  }

  return {
    type: 'document',
    children,
  };
}

/**
 * Parse a single line to determine node type
 * @param line - A single line of markdown
 * @returns AstNode or null if not recognized
 */
export function parseLine(line: string): AstNode | null {
  if (line.trim() === '') return null;

  const headingLevel = isHeading(line);
  if (headingLevel > 0) {
    return parseHeading(line, headingLevel);
  }

  const listInfo = isListItem(line);
  if (listInfo) {
    return parseListItem(line, listInfo.marker);
  }

  if (isBlockquote(line)) {
    return parseBlockquoteLine(line);
  }

  // Default to paragraph
  return parseParagraphLine(line);
}

/**
 * Check if line is a heading
 * @param line - Line to check
 * @returns Heading level (1-6) or 0 if not a heading
 */
export function isHeading(line: string): number {
  const match = line.match(/^(#{1,6})\s+/);
  return match ? match[1].length : 0;
}

/**
 * Check if line is a code block start
 * @param line - Line to check
 * @returns Language string or true if no language
 */
export function isCodeBlockStart(line: string): string | boolean {
  const match = line.match(/^```(\w*)$/);
  if (match) {
    return match[1] || true;
  }
  return false;
}

/**
 * Check if line is a table separator
 * @param line - Line to check
 * @returns true if table separator
 */
export function isTableSeparator(line: string): boolean {
  return /^[\s]*\|[\s]*:?-+:?[\s]*\|[\s]*(:?-+:?[\s]*\|[\s]*)*$/.test(line);
}

/**
 * Check if line starts a blockquote
 * @param line - Line to check
 * @returns true if blockquote
 */
export function isBlockquote(line: string): boolean {
  return line.startsWith('>');
}

/**
 * Check if line is a list marker
 * @param line - Line to check
 * @returns List info object or null
 */
export function isListItem(line: string): { ordered: boolean; marker: string; index?: number } | null {
  const unorderedMatch = line.match(/^(\s*)([-*+])\s+/);
  if (unorderedMatch) {
    return {
      ordered: false,
      marker: unorderedMatch[2],
      index: undefined,
    };
  }

  const orderedMatch = line.match(/^(\s*)(\d+)\.\s+/);
  if (orderedMatch) {
    return {
      ordered: true,
      marker: orderedMatch[2] + '.',
      index: parseInt(orderedMatch[2], 10),
    };
  }

  return null;
}

/**
 * Parse inline content (links, emphasis, etc.)
 * @param text - Inline text content
 * @returns Array of inline nodes
 */
export function parseInline(text: string): AstNode[] {
  // Simple implementation, can be improved
  const nodes: AstNode[] = [];
  let remaining = text;

  // Parse images first
  remaining = parseImages(remaining, nodes);

  // Parse links
  remaining = parseLinks(remaining, nodes);

  // Parse code
  remaining = parseInlineCode(remaining, nodes);

  // Parse strong emphasis
  remaining = parseStrong(remaining, nodes);

  // Parse emphasis
  remaining = parseEmphasis(remaining, nodes);

  // Add remaining as text
  if (remaining.trim()) {
    nodes.push({ type: 'text', value: remaining });
  }

  return nodes;
}

/**
 * Escape HTML special characters
 * @param text - Text to escape
 * @returns Escaped text
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Helper functions

function parseHeading(line: string, level: number): HeadingNode {
  const content = line.replace(/^#{1,6}\s+/, '').trim();
  return {
    type: 'heading',
    level,
    children: parseInline(content),
  };
}

function parseParagraph(lines: string[], start: number): { node: ParagraphNode; newIndex: number } {
  let content = '';
  let i = start;
  while (i < lines.length && !isBlockElement(lines[i])) {
    content += lines[i] + '\n';
    i++;
  }
  content = content.trim();
  return {
    node: {
      type: 'paragraph',
      children: parseInline(content),
    },
    newIndex: i,
  };
}

function parseParagraphLine(line: string): ParagraphNode {
  return {
    type: 'paragraph',
    children: parseInline(line.trim()),
  };
}

function parseCodeBlock(lines: string[], start: number, language: string | boolean): { node: CodeBlockNode; newIndex: number } {
  const contentLines: string[] = [];
  let i = start + 1;
  while (i < lines.length && !lines[i].startsWith('```')) {
    contentLines.push(lines[i]);
    i++;
  }
  return {
    node: {
      type: 'codeBlock',
      content: contentLines.join('\n'),
      language: typeof language === 'string' ? language : undefined,
    },
    newIndex: i + 1,
  };
}

function parseList(lines: string[], start: number, ordered: boolean, initialMarker: string): { node: ListNode; newIndex: number } {
  const items: ListItemNode[] = [];
  let i = start;
  while (i < lines.length) {
    const listInfo = isListItem(lines[i]);
    if (!listInfo || listInfo.ordered !== ordered) break;
    const { node: item, newIndex } = parseListItemFull(lines, i, listInfo.marker);
    items.push(item);
    i = newIndex;
  }
  return {
    node: {
      type: 'list',
      ordered,
      children: items,
    },
    newIndex: i,
  };
}

function parseListItem(line: string, marker: string): ListItemNode {
  const content = line.replace(/^(\s*)([-*+]|\d+\.)\s+/, '').trim();
  return {
    type: 'listItem',
    children: parseInline(content),
  };
}

function parseListItemFull(lines: string[], start: number, marker: string): { node: ListItemNode; newIndex: number } {
  let content = '';
  let i = start;
  const indent = lines[i].match(/^(\s*)/)?.[1].length || 0;
  i++;
  while (i < lines.length && (lines[i].startsWith(' '.repeat(indent + 1)) || lines[i].trim() === '')) {
    if (lines[i].trim()) content += lines[i].slice(indent) + '\n';
    i++;
  }
  content = content.trim();
  return {
    node: {
      type: 'listItem',
      children: parseInline(content),
    },
    newIndex: i,
  };
}

function parseBlockquote(lines: string[], start: number): { node: BlockquoteNode; newIndex: number } {
  const children: AstNode[] = [];
  let i = start;
  while (i < lines.length && isBlockquote(lines[i])) {
    const line = lines[i].replace(/^>\s?/, '');
    // Parse line as sub-block
    const subNode = parseLine(line);
    if (subNode) children.push(subNode);
    i++;
  }
  return {
    node: {
      type: 'blockquote',
      children,
    },
    newIndex: i,
  };
}

function parseBlockquoteLine(line: string): BlockquoteNode {
  const content = line.replace(/^>\s?/, '');
  return {
    type: 'blockquote',
    children: parseInline(content),
  };
}

function looksLikeTable(lines: string[], start: number): boolean {
  if (start + 2 >= lines.length) return false;
  const row1 = lines[start].trim();
  const row2 = lines[start + 1].trim();
  return row1.includes('|') && isTableSeparator(row2);
}

function parseTable(lines: string[], start: number): { node: TableNode; newIndex: number } {
  const headerCells = parseTableRow(lines[start]);
  const separator = lines[start + 1];
  const alignments = parseTableAlignments(separator);
  const rows: TableRowNode[] = [];
  let i = start + 2;
  while (i < lines.length && lines[i].includes('|')) {
    rows.push(parseTableRow(lines[i]));
    i++;
  }
  return {
    node: {
      type: 'table',
      header: headerCells,
      rows,
      alignments,
    },
    newIndex: i,
  };
}

function parseTableRow(line: string): TableRowNode {
  const cells = line.split('|').slice(1, -1).map(cell => cell.trim());
  return {
    type: 'tableRow',
    cells: cells.map(cell => ({
      type: 'tableCell',
      children: parseInline(cell),
    })),
  };
}

function parseTableAlignments(separator: string): Array<'left' | 'center' | 'right' | 'none'> {
  const cells = separator.split('|').slice(1, -1);
  return cells.map(cell => {
    const trimmed = cell.trim();
    if (trimmed.startsWith(':') && trimmed.endsWith(':')) return 'center';
    if (trimmed.startsWith(':')) return 'left';
    if (trimmed.endsWith(':')) return 'right';
    return 'none';
  });
}

function isBlockElement(line: string): boolean {
  return !!(
    isHeading(line) ||
    isCodeBlockStart(line) !== false ||
    isListItem(line) ||
    isBlockquote(line) ||
    looksLikeTable([line], 0)
  );
}

// Inline parsing helpers

function parseImages(text: string, nodes: AstNode[]): string {
  const regex = /!\[([^\]]*)\]\(([^)]+)\)/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    // Add text before
    if (match.index > lastIndex) {
      nodes.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const alt = match[1];
    const urlTitle = match[2].split(' ');
    const url = urlTitle[0];
    const title = urlTitle.slice(1).join(' ').replace(/"/g, '');
    nodes.push({
      type: 'image',
      url,
      alt,
      title: title || undefined,
    });
    lastIndex = regex.lastIndex;
  }
  return text.slice(lastIndex);
}

function parseLinks(text: string, nodes: AstNode[]): string {
  const regex = /\[([^\]]*)\]\(([^)]+)\)/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const linkText = match[1];
    const urlTitle = match[2].split(' ');
    const url = urlTitle[0];
    const title = urlTitle.slice(1).join(' ').replace(/"/g, '');
    nodes.push({
      type: 'link',
      url,
      title: title || undefined,
      children: parseInline(linkText),
    });
    lastIndex = regex.lastIndex;
  }
  return text.slice(lastIndex);
}

function parseInlineCode(text: string, nodes: AstNode[]): string {
  const regex = /`([^`]+)`/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    nodes.push({ type: 'text', value: match[1] }); // For simplicity, treat as text, but should be code
    lastIndex = regex.lastIndex;
  }
  return text.slice(lastIndex);
}

function parseStrong(text: string, nodes: AstNode[]): string {
  const regex = /\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    nodes.push({
      type: 'strong',
      children: parseInline(match[1]),
    });
    lastIndex = regex.lastIndex;
  }
  return text.slice(lastIndex);
}

function parseEmphasis(text: string, nodes: AstNode[]): string {
  const regex = /\*([^*]+)\*/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    nodes.push({
      type: 'emphasis',
      children: parseInline(match[1]),
    });
    lastIndex = regex.lastIndex;
  }
  return text.slice(lastIndex);
}