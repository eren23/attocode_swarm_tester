import { parseMarkdown } from '../src/parser';

describe('Markdown Parser', () => {
  it('parses empty string', () => {
    const ast = parseMarkdown('');
    expect(ast.type).toBe('document');
    expect(ast.children).toEqual([]);
  });

  it('parses minimal paragraph for empty document', () => {
    const ast = parseMarkdown('');
    expect(ast.children).toHaveLength(0);
  });

  it('parses heading', () => {
    const ast = parseMarkdown('# Hello');
    expect(ast.children).toHaveLength(1);
    expect(ast.children[0].type).toBe('heading');
    expect((ast.children[0] as any).level).toBe(1);
    expect((ast.children[0] as any).children[0].type).toBe('text');
    expect((ast.children[0] as any).children[0].value).toBe('Hello');
  });

  it('parses paragraph', () => {
    const ast = parseMarkdown('Hello world');
    expect(ast.children[0].type).toBe('paragraph');
    expect((ast.children[0] as any).children[0].value).toBe('Hello world');
  });

  it('parses code block', () => {
    const ast = parseMarkdown('```\ncode\n```');
    expect(ast.children[0].type).toBe('codeBlock');
    expect((ast.children[0] as any).value).toBe('code');
  });

  it('parses list', () => {
    const ast = parseMarkdown('- item1\n- item2');
    expect(ast.children[0].type).toBe('list');
    expect((ast.children[0] as any).ordered).toBe(false);
    expect((ast.children[0] as any).children).toHaveLength(2);
  });

  it('parses blockquote', () => {
    const ast = parseMarkdown('> quote');
    expect(ast.children[0].type).toBe('blockquote');
  });

  it('parses table', () => {
    const ast = parseMarkdown('| a | b |\n|---|---|\n| 1 | 2 |');
    expect(ast.children[0].type).toBe('table');
  });

  it('parses inline elements', () => {
    const ast = parseMarkdown('[link](url) **bold** *italic*');
    const para = ast.children[0] as any;
    expect(para.children).toHaveLength(5); // link, space, strong, space, emphasis
  });
});