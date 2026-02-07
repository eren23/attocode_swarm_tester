export interface Document {
  type: 'document';
  children: Node[];
}

export type Node =
  | Heading
  | Paragraph
  | List
  | ListItem
  | CodeBlock
  | Blockquote
  | Table
  | Text;

export type InlineNode =
  | Link
  | Image
  | Emphasis
  | Strong
  | Text;

export interface Heading {
  type: 'heading';
  level: number;
  children: InlineNode[];
}

export interface Paragraph {
  type: 'paragraph';
  children: InlineNode[];
}

export interface List {
  type: 'list';
  ordered: boolean;
  children: ListItem[];
}

export interface ListItem {
  type: 'listItem';
  children: Node[];
}

export interface CodeBlock {
  type: 'codeBlock';
  language: string;
  code: string;
}

export interface Blockquote {
  type: 'blockquote';
  children: Node[];
}

export interface Table {
  type: 'table';
  children: TableRow[];
}

export interface TableRow {
  type: 'tableRow';
  children: TableCell[];
}

export interface TableCell {
  type: 'tableCell';
  text: string;
  isHeader: boolean;
  align?: 'left' | 'center' | 'right';
}

export interface Link {
  type: 'link';
  text: string;
  url: string;
}

export interface Image {
  type: 'image';
  alt: string;
  url: string;
}

export interface Emphasis {
  type: 'emphasis';
  children: InlineNode[];
}

export interface Strong {
  type: 'strong';
  children: InlineNode[];
}

export interface Text {
  type: 'text';
  value: string;
}

// Frontmatter types
export interface FrontmatterData {
  title?: string;
  date?: string;
  layout?: string;
  slug?: string;
  draft?: boolean;
  [key: string]: unknown;
}

// Site config
export interface SiteConfig {
  title: string;
  baseUrl?: string;
  description?: string;
  theme?: string;
  [key: string]: unknown;
}

// Template engine
export interface TemplateEngineOptions {
  partials?: Record<string, string>;
  layoutsDir?: string;
}

// Build result
export interface BuildResult {
  pages: string[];
  assets: string[];
  errors: BuildError[];
}

export interface BuildError {
  file?: string;
  message: string;
}