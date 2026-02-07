// Error types for the static site generator

/** Base error class for all static site generator errors */
export abstract class StaticSiteError extends Error {
  /** Error code for programmatic handling */
  abstract readonly code: string;
  
  /** Additional context for the error */
  context?: Record<string, unknown>;
  
  constructor(message: string, context?: Record<string, unknown>) {
    super(message);
    this.name = this.constructor.name;
    this.context = context;
    
    // Maintain proper stack trace in V8 environments
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
  
  /** Convert error to a serializable format */
  toJSON(): { name: string; code: string; message: string; context?: Record<string, unknown> } {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      context: this.context,
    };
  }
}

// ============================================================================
// Configuration Errors
// ============================================================================

/** Configuration-related errors */
export class ConfigError extends StaticSiteError {
  readonly code = 'CONFIG_ERROR';
  
  constructor(
    message: string,
    context?: Record<string, unknown>
  ) {
    super(message, context);
  }
}

/** Config file not found */
export class ConfigNotFoundError extends ConfigError {
  readonly code = 'CONFIG_NOT_FOUND';
  
  constructor(path: string) {
    super(`Configuration file not found: ${path}`, { path });
  }
}

/** Invalid config file format */
export class InvalidConfigError extends ConfigError {
  readonly code = 'INVALID_CONFIG';
  
  constructor(
    message: string,
    context?: Record<string, unknown>
  ) {
    super(`Invalid configuration: ${message}`, context);
  }
}

/** Missing required config field */
export class MissingConfigFieldError extends ConfigError {
  readonly code = 'MISSING_CONFIG_FIELD';
  
  constructor(field: string) {
    super(`Missing required configuration field: ${field}`, { field });
  }
}

// ============================================================================
// File System Errors
// ============================================================================

/** File system operation errors */
export class FileSystemError extends StaticSiteError {
  readonly code = 'FS_ERROR';
  
  constructor(
    message: string,
    context?: Record<string, unknown>
  ) {
    super(message, context);
  }
}

/** File not found */
export class FileNotFoundError extends FileSystemError {
  readonly code = 'FILE_NOT_FOUND';
  
  constructor(path: string) {
    super(`File not found: ${path}`, { path });
  }
}

/** Permission denied */
export class PermissionDeniedError extends FileSystemError {
  readonly code = 'PERMISSION_DENIED';
  
  constructor(path: string, operation: 'read' | 'write') {
    super(`Permission denied ${operation} file: ${path}`, { path, operation });
  }
}

/** Invalid file path */
export class InvalidPathError extends FileSystemError {
  readonly code = 'INVALID_PATH';
  
  constructor(path: string, reason?: string) {
    super(`Invalid file path: ${path}${reason ? ` (${reason})` : ''}`, { path, reason });
  }
}

// ============================================================================
// Plugin Errors
// ============================================================================

/** Plugin-related errors */
export class PluginError extends StaticSiteError {
  readonly code = 'PLUGIN_ERROR';
  
  constructor(
    message: string,
    context?: Record<string, unknown>
  ) {
    super(message, context);
  }
}

/** Plugin not found */
export class PluginNotFoundError extends PluginError {
  readonly code = 'PLUGIN_NOT_FOUND';
  
  constructor(name: string) {
    super(`Plugin not found: ${name}`, { name });
  }
}

/** Plugin load failed */
export class PluginLoadError extends PluginError {
  readonly code = 'PLUGIN_LOAD_FAILED';
  
  constructor(
    name: string,
    reason: string
  ) {
    super(`Failed to load plugin "${name}": ${reason}`, { name, reason });
  }
}

/** Plugin hook error */
export class PluginHookError extends PluginError {
  readonly code = 'PLUGIN_HOOK_ERROR';
  
  constructor(
    pluginName: string,
    hookName: string,
    originalError: Error
  ) {
    super(
      `Plugin "${pluginName}" error in hook "${hookName}": ${originalError.message}`,
      { pluginName, hookName, originalError }
    );
    this.stack = originalError.stack;
  }
}

// ============================================================================
// Parsing Errors
// ============================================================================

/** Content parsing errors */
export class ParseError extends StaticSiteError {
  readonly code = 'PARSE_ERROR';
  
  constructor(
    message: string,
    context?: Record<string, unknown>
  ) {
    super(message, context);
  }
}

/** Frontmatter parsing error */
export class FrontmatterError extends ParseError {
  readonly code = 'FRONTMATTER_ERROR';
  
  constructor(
    message: string,
    path: string,
    line?: number
  ) {
    super(`Frontmatter error in ${path}${line ? `:${line}` : ''}: ${message}`, { path, line });
  }
}

/** Markdown parsing error */
export class MarkdownError extends ParseError {
  readonly code = 'MARKDOWN_ERROR';
  
  constructor(
    message: string,
    path: string,
    line?: number
  ) {
    super(`Markdown error in ${path}${line ? `:${line}` : ''}: ${message}`, { path, line });
  }
}

/** Template parsing error */
export class TemplateError extends ParseError {
  readonly code = 'TEMPLATE_ERROR';
  
  constructor(
    message: string,
    templatePath: string,
    line?: number
  ) {
    super(`Template error in ${templatePath}${line ? `:${line}` : ''}: ${message}`, {
      templatePath,
      line,
    });
  }
}

// ============================================================================
// Rendering Errors
// ============================================================================

/** Content rendering errors */
export class RenderError extends StaticSiteError {
  readonly code = 'RENDER_ERROR';
  
  constructor(
    message: string,
    context?: Record<string, unknown>
  ) {
    super(message, context);
  }
}

/** Template render error */
export class TemplateRenderError extends RenderError {
  readonly code = 'TEMPLATE_RENDER_ERROR';
  
  constructor(
    templatePath: string,
    originalError: Error
  ) {
    super(`Failed to render template ${templatePath}: ${originalError.message}`, {
      templatePath,
      originalError,
    });
    this.stack = originalError.stack;
  }
}

/** Layout not found */
export class LayoutNotFoundError extends RenderError {
  readonly code = 'LAYOUT_NOT_FOUND';
  
  constructor(layoutName: string, documentPath: string) {
    super(`Layout "${layoutName}" not found for document: ${documentPath}`, {
      layoutName,
      documentPath,
    });
  }
}

// ============================================================================
// Build Errors
// ============================================================================

/** Build process errors */
export class BuildError extends StaticSiteError {
  readonly code = 'BUILD_ERROR';
  
  constructor(
    message: string,
    context?: Record<string, unknown>
  ) {
    super(message, context);
  }
}

/** Build cancelled */
export class BuildCancelledError extends BuildError {
  readonly code = 'BUILD_CANCELLED';
  
  constructor() {
    super('Build was cancelled');
  }
}

/** Build timeout */
export class BuildTimeoutError extends BuildError {
  readonly code = 'BUILD_TIMEOUT';
  
  constructor(timeoutMs: number) {
    super(`Build timed out after ${timeoutMs}ms`, { timeoutMs });
  }
}

// ============================================================================
// Watch Errors
// ============================================================================

/** Watch/reload errors */
export class WatchError extends StaticSiteError {
  readonly code = 'WATCH_ERROR';
  
  constructor(
    message: string,
    context?: Record<string, unknown>
  ) {
    super(message, context);
  }
}

/** Watch path invalid */
export class InvalidWatchPathError extends WatchError {
  readonly code = 'INVALID_WATCH_PATH';
  
  constructor(path: string) {
    super(`Cannot watch path: ${path}`, { path });
  }
}

/** Too many files changed */
export class TooManyFilesChangedError extends WatchError {
  readonly code = 'TOO_MANY_FILES_CHANGED';
  
  constructor(count: number) {
    super(`Too many files changed (${count}), aborting watch mode`);
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/** Check if a value is an error type we recognize */
export function isStaticSiteError(value: unknown): value is StaticSiteError {
  return (
    value instanceof Error &&
    'code' in value &&
    typeof (value as { code: unknown }).code === 'string'
  );
}

/** Wrap an unknown error in a StaticSiteError */
export function wrapError(
  error: unknown,
  code: string,
  context?: Record<string, unknown>
): StaticSiteError {
  if (error instanceof StaticSiteError) {
    return error;
  }
  
  const message = error instanceof Error ? error.message : String(error);
  
  return new class AnonymousError extends StaticSiteError {
    readonly code = code;
    
    constructor() {
      super(message, context);
    }
  }();
}

/** Create a user-friendly error message */
export function formatError(error: StaticSiteError): string {
  let message = `[${error.code}] ${error.message}`;
  
  if (error.context && Object.keys(error.context).length > 0) {
    const contextStr = Object.entries(error.context)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
      .join(' ');
    message += ` ${contextStr}`;
  }
  
  return message;
}