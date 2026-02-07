import { parseMarkdown, parseLine, isHeading, isCodeBlockStart, isTableSeparator, isBlockquote, isListItem, parseInline, escapeHtml } from './parse';

import type { DocumentNode, AstNode } from '../parser';

describe('Markdown Parser', () => {

  describe('parseMarkdown', () => {

    it('should handle empty string', () => {

      const result = parseMarkdown('');

      expect(result).toEqual({ type: 'document', children: [] });

    });

    it('should parse single paragraph', () => {

      const result = parseMarkdown('Hello world');

      expect(result.type).toBe('document');

      expect(result.children).toHaveLength(1);

      const para = result.children[0] as any;

      expect(para.type).toBe('paragraph');

      expect(para.children).toEqual([{ type: 'text', value: 'Hello world' }]);

    });

    it('should parse multiple paragraphs', () => {

      const result = parseMarkdown('First\n\nSecond');

      expect(result.children).toHaveLength(2);

      expect(result.children[0].type).toBe('paragraph');

      expect(result.children[1].type).toBe('paragraph');

    });

    it('should parse heading', () => {

      const result = parseMarkdown('# Title');

      expect(result.children[0]).toMatchObject({

        type: 'heading',

        level: 1,

        children: [{ type: 'text', value: 'Title' }]

      });

    });

    it('should parse multiple headings', () => {

      const result = parseMarkdown('# H1\n\n## H2');

      expect(result.children).toHaveLength(2);

      expect(result.children[0].type).toBe('heading');

      expect(result.children[1].type).toBe('heading');

    });

    it('should parse code block', () => {

      const result = parseMarkdown('```\ncode here\n```');

      expect(result.children[0]).toMatchObject({

        type: 'codeBlock',

        content: 'code here',

        language: undefined

      });

    });

    it('should parse code block with language', () => {

      const result = parseMarkdown('```javascript\ncode\n```');

      expect(result.children[0]).toMatchObject({

        type: 'codeBlock',

        content: 'code',

        language: 'javascript'

      });

    });

    it('should parse unordered list', () => {

      const result = parseMarkdown('- item1\n- item2');

      expect(result.children[0]).toMatchObject({

        type: 'list',

        ordered: false,

        children: [

          { type: 'listItem', children: [{ type: 'text', value: 'item1' }] },

          { type: 'listItem', children: [{ type: 'text', value: 'item2' }] }

        ]

      });

    });

    it('should parse ordered list', () => {

      const result = parseMarkdown('1. item1\n2. item2');

      expect(result.children[0]).toMatchObject({

        type: 'list',

        ordered: true,

        children: [

          { type: 'listItem', children: [{ type: 'text', value: 'item1' }] },

          { type: 'listItem', children: [{ type: 'text', value: 'item2' }] }

        ]

      });

    });

    it('should parse blockquote', () => {

      const result = parseMarkdown('> quote');

      expect(result.children[0]).toMatchObject({

        type: 'blockquote',

        children: [{ type: 'paragraph', children: [{ type: 'text', value: 'quote' }] }]

      });

    });

    it('should parse mixed content', () => {

      const md = '# Title\n\nPara\n\n- list';

      const result = parseMarkdown(md);

      expect(result.children).toHaveLength(3);

      expect(result.children[0].type).toBe('heading');

      expect(result.children[1].type).toBe('paragraph');

      expect(result.children[2].type).toBe('list');

    });

  });

  describe('parseLine', () => {

    it('should return null for empty line', () => {

      expect(parseLine('')).toBeNull();

      expect(parseLine('   ')).toBeNull();

    });

    it('should parse heading', () => {

      const result = parseLine('# Hello');

      expect(result).toMatchObject({

        type: 'heading',

        level: 1,

        children: [{ type: 'text', value: 'Hello' }]

      });

    });

    it('should parse list item', () => {

      const result = parseLine('- item');

      expect(result).toMatchObject({

        type: 'listItem',

        children: [{ type: 'text', value: 'item' }]

      });

    });

    it('should parse blockquote', () => {

      const result = parseLine('> quote');

      expect(result).toMatchObject({

        type: 'blockquote',

        children: [{ type: 'paragraph', children: [{ type: 'text', value: 'quote' }] }]

      });

    });

    it('should parse paragraph', () => {

      const result = parseLine('text');

      expect(result).toMatchObject({

        type: 'paragraph',

        children: [{ type: 'text', value: 'text' }]

      });

    });

  });

  describe('isHeading', () => {

    it('should return correct level', () => {

      expect(isHeading('# H1')).toBe(1);

      expect(isHeading('## H2')).toBe(2);

      expect(isHeading('### H3')).toBe(3);

      expect(isHeading('#### H4')).toBe(4);

      expect(isHeading('##### H5')).toBe(5);

      expect(isHeading('###### H6')).toBe(6);

    });

    it('should return 0 for no #', () => {

      expect(isHeading('Heading')).toBe(0);

    });

    it('should return 0 for no space', () => {

      expect(isHeading('#Heading')).toBe(0);

    });

    it('should return 0 for too many #', () => {

      expect(isHeading('####### H')).toBe(0);

    });

    it('should handle leading spaces', () => {

      expect(isHeading(' # H')).toBe(0);

    });

  });

  describe('isCodeBlockStart', () => {

    it('should detect code block start', () => {

      expect(isCodeBlockStart('```')).toBe(true);

      expect(isCodeBlockStart('```js')).toBe('js');

      expect(isCodeBlockStart('```python')).toBe('python');

    });

    it('should not detect non-start', () => {

      expect(isCodeBlockStart('```code```')).toBe(false);

      expect(isCodeBlockStart('``')).toBe(false);

      expect(isCodeBlockStart('   ```')).toBe(false);

    });

  });

  describe('isTableSeparator', () => {

    it('should detect table separator', () => {

      expect(isTableSeparator('| :-- | :--: |')).toBe(true);

      expect(isTableSeparator('| --- | --- |')).toBe(true);

    });

    it('should not detect non-separator', () => {

      expect(isTableSeparator('text')).toBe(false);

      expect(isTableSeparator('| text |')).toBe(false);

    });

  });

  describe('isBlockquote', () => {

    it('should detect blockquote', () => {

      expect(isBlockquote('> text')).toBe(true);

    });

    it('should not detect non-blockquote', () => {

      expect(isBlockquote('text')).toBe(false);

      expect(isBlockquote(' > text')).toBe(false);

    });

  });

  describe('isListItem', () => {

    it('should detect unordered list', () => {

      expect(isListItem('- item')).toEqual({ ordered: false, marker: '-', index: undefined });

      expect(isListItem('* item')).toEqual({ ordered: false, marker: '*', index: undefined });

      expect(isListItem('+ item')).toEqual({ ordered: false, marker: '+', index: undefined });

    });

    it('should detect ordered list', () => {

      expect(isListItem('1. item')).toEqual({ ordered: true, marker: '1.', index: 1 });

      expect(isListItem('2. item')).toEqual({ ordered: true, marker: '2.', index: 2 });

    });

    it('should handle indented', () => {

      expect(isListItem('  - item')).toEqual({ ordered: false, marker: '-', index: undefined });

    });

    it('should not detect non-list', () => {

      expect(isListItem('item')).toBeNull();

      expect(isListItem('-')).toBeNull();

      expect(isListItem('a. item')).toBeNull();

    });

  });

  describe('parseInline', () => {

    it('should parse plain text', () => {

      expect(parseInline('hello')).toEqual([{ type: 'text', value: 'hello' }]);

    });

    it('should parse link', () => {

      expect(parseInline('[text](url)')).toEqual([

        { type: 'link', url: 'url', children: [{ type: 'text', value: 'text' }] }

      ]);

    });

    it('should parse image', () => {

      expect(parseInline('![alt](src)')).toEqual([

        { type: 'image', alt: 'alt', src: 'src' }

      ]);

    });

    it('should parse code', () => {

      expect(parseInline('`code`')).toEqual([

        { type: 'code', value: 'code' }

      ]);

    });

    it('should parse strong', () => {

      expect(parseInline('**bold**')).toEqual([

        { type: 'strong', children: [{ type: 'text', value: 'bold' }] }

      ]);

    });

    it('should parse emphasis', () => {

      expect(parseInline('*italic*')).toEqual([

        { type: 'emphasis', children: [{ type: 'text', value: 'italic' }] }

      ]);

    });

    it('should parse mixed inline', () => {

      expect(parseInline('text **bold** and *italic*')).toEqual([

        { type: 'text', value: 'text ' },

        { type: 'strong', children: [{ type: 'text', value: 'bold' }] },

        { type: 'text', value: ' and ' },

        { type: 'emphasis', children: [{ type: 'text', value: 'italic' }] }

      ]);

    });

    it('should handle unmatched delimiters as text', () => {

      expect(parseInline('**unclosed')).toEqual([{ type: 'text', value: '**unclosed' }]);

      expect(parseInline('[link')).toEqual([{ type: 'text', value: '[link' }]);

    });

    it('should handle empty', () => {

      expect(parseInline('')).toEqual([]);

    });

  });

  describe('escapeHtml', () => {

    it('should escape special chars', () => {

      expect(escapeHtml('<>&"\'')).toBe('&lt;&gt;&amp;&quot;&#39;');

    });

    it('should not escape normal text', () => {

      expect(escapeHtml('hello')).toBe('hello');

    });

  });

});