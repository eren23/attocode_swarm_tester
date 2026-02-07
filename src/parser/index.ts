import { Document, Node, Heading, Paragraph, CodeBlock, Blockquote, Table, TableRow, TableCell, List, ListItem, InlineNode, Link, Image, Emphasis, Strong, Text } from '../types';

function parseInline(text: string): InlineNode[] {
  // Simple inline parser; does not handle nested emphasis/strong perfectly, but covers basic cases
  const regex = /(!?\[([^\]]*)\]\(([^)]*)\)|\*\*([^*]*)\*\*|\*([^*]*)\*)/g;

  const nodes: InlineNode[] = [];

  let lastIndex = 0;

  let match;

  while ((match = regex.exec(text)) !== null) {

    if (match.index > lastIndex) {

      nodes.push({ type: 'text', value: text.slice(lastIndex, match.index) });

    }

    const [fullMatch, , altOrText, url, strongText, emphasisText] = match;

    if (fullMatch.startsWith('!')) {

      nodes.push({ type: 'image', alt: altOrText || '', url: url || '' });

    } else if (fullMatch.startsWith('[')) {

      nodes.push({ type: 'link', text: altOrText || '', url: url || '' });

    } else if (strongText !== undefined) {

      nodes.push({ type: 'strong', children: [{ type: 'text', value: strongText }] });

    } else if (emphasisText !== undefined) {

      nodes.push({ type: 'emphasis', children: [{ type: 'text', value: emphasisText }] });

    }

    lastIndex = regex.lastIndex;

  }

  if (lastIndex < text.length) {

    nodes.push({ type: 'text', value: text.slice(lastIndex) });

  }

  // Filter out empty texts

  return nodes.filter(node => node.type !== 'text' || node.value.trim() !== '');

}

function buildList(items: { indent: number; marker: string; content: string }[]): List {
  if (items.length === 0) return { type: 'list', ordered: false, children: [] };

  const ordered = /^\d/.test(items[0].marker);
  const list: List = { type: 'list', ordered, children: [] };
  let j = 0;
  while (j < items.length) {
    const item = items[j];
    const subItems: typeof items = [];
    j++;
    while (j < items.length && items[j].indent > item.indent) {
      subItems.push(items[j]);
      j++;
    }
    const itemNode: ListItem = {
      type: 'listItem',
      children: [{ type: 'paragraph', children: parseInline(item.content) }]
    };
    if (subItems.length > 0) {
      itemNode.children.push(buildList(subItems));
    }
    list.children.push(itemNode);
  }
  return list;
}

function parseListItem(line: string): { indent: number; marker: string; content: string } | null {
  const trimmed = line.trimStart();
  const indent = line.length - trimmed.length;
  const match = trimmed.match(/^([-*+]|\d+\.)\s+(.*)$/);
  if (!match) return null;
  return { indent, marker: match[1], content: match[2] };
}

export function parseMarkdown(md: string): Document {

  const lines = md.split(/\r?\n/);

  const children: Node[] = [];

  let i = 0;

  while (i < lines.length) {

    const line = lines[i].trimEnd(); // trim trailing spaces

    if (line === '') {

      i++;

      continue;

    }

    if (line.startsWith('```')) {

      // Code block

      const lang = line.slice(3).trim();

      i++;

      const codeLines: string[] = [];

      while (i < lines.length && !lines[i].startsWith('```')) {

        codeLines.push(lines[i]);

        i++;

      }

      i++; // skip closing

      children.push({

        type: 'codeBlock',

        language: lang,

        code: codeLines.join('\n')

      });

    } else if (/^#{1,6}\s/.test(line)) {

      // Heading

      const match = line.match(/^(#{1,6})\s+(.+)$/);

      if (match) {

        const level = match[1].length;

        const content = match[2];

        children.push({

          type: 'heading',

          level,

          children: parseInline(content)

        });

      }

      i++;

    } else if (line.startsWith('>')) {

      // Blockquote

      const quoteLines: string[] = [];

      while (i < lines.length && lines[i].startsWith('>')) {

        quoteLines.push(lines[i].slice(1).trimStart());

        i++;

      }

      const innerMd = quoteLines.join('\n');

      const innerDoc = parseMarkdown(innerMd);

      children.push({

        type: 'blockquote',

        children: innerDoc.children

      });

    } else if (line.includes('|')) {

      // Table (simple)

      const tableLines: string[] = [];

      let j = i;

      while (j < lines.length && lines[j].includes('|')) {

        tableLines.push(lines[j]);

        j++;

      }

      if (tableLines.length >= 2) {

        const rows: TableRow[] = [];

        for (let k = 0; k < tableLines.length; k++) {

          if (k === 1) continue; // separator

          const cells = tableLines[k].split('|').map(c => c.trim());

          const isHeader = k === 0;

          const tableCells: TableCell[] = cells.map(cell => ({

            type: 'tableCell',

            text: cell,

            isHeader

          }));

          rows.push({

            type: 'tableRow',

            children: tableCells

          });

        }

        children.push({

          type: 'table',

          children: rows

        });

        i = j;

      } else {

        // Not a table, treat as paragraph

        children.push({

          type: 'paragraph',

          children: parseInline(line)

        });

        i++;

      }

    } else if (/^[-*+]\s/.test(line)) {

      // Unordered list (simple, no nesting)

      const listItems: ListItem[] = [];

      while (i < lines.length && /^[-*+]\s/.test(lines[i])) {

        const itemLine = lines[i].replace(/^[-*+]\s/, '');

        listItems.push({

          type: 'listItem',

          children: [{

            type: 'paragraph',

            children: parseInline(itemLine)

          }]

        });

        i++;

      }

      children.push({

        type: 'list',

        ordered: false,

        children: listItems

      });

    } else if (/^\d+\.\s/.test(line)) {

      // Ordered list

      const listItems: ListItem[] = [];

      while (i < lines.length && /^\d+\.\s/.test(lines[i])) {

        const itemLine = lines[i].replace(/^\d+\.\s/, '');

        listItems.push({

          type: 'listItem',

          children: [{

            type: 'paragraph',

            children: parseInline(itemLine)

          }]

        });

        i++;

      }

      children.push({

        type: 'list',

        ordered: true,

        children: listItems

      });

    } else {

      // Paragraph

      const paraLines: string[] = [];

      while (i < lines.length && lines[i] !== '' && !/^#{1,6}\s/.test(lines[i]) && !lines[i].startsWith('```') && !lines[i].startsWith('>') && !lines[i].includes('|') && !/^[-*+]\s/.test(lines[i]) && !/^\d+\.\s/.test(lines[i])) {

        paraLines.push(lines[i]);

        i++;

      }

      const text = paraLines.join('\n');

      children.push({

        type: 'paragraph',

        children: parseInline(text)

      });

    }

  }

  return { children };

}