// Minimal mock of the `vscode` API for unit tests outside a real VS Code
// host. A live run inside actual VS Code is src/test/ (see tasks.md
// 4.1/4.2) — this does not replace it, it covers what can be verified
// without it.

import { vi } from "vitest";

export enum TreeItemCollapsibleState {
  None = 0,
  Collapsed = 1,
  Expanded = 2,
}

export enum ProgressLocation {
  Notification = 15,
}

export enum ViewColumn {
  Beside = -2,
}

export enum ColorThemeKind {
  Light = 1,
  Dark = 2,
  HighContrast = 3,
  HighContrastLight = 4,
}

export enum TextEditorRevealType {
  Default = 0,
  InCenter = 1,
  InCenterIfOutsideViewport = 2,
  AtTop = 3,
}

export class Selection {
  constructor(public readonly anchor: unknown, public readonly active: unknown) { }
}

export class Position {
  constructor(public readonly line: number, public readonly character: number) { }
}

export class Range {
  constructor(public readonly start: Position, public readonly end: Position) { }
}

export class EventEmitter<T> {
  private listeners: Array<(e: T) => void> = [];
  readonly event = (listener: (e: T) => void) => {
    this.listeners.push(listener);
    return { dispose: () => { } };
  };
  fire(value: T): void {
    for (const listener of this.listeners) listener(value);
  }
}

export class ThemeIcon {
  // The colour is the real API's second argument, and a tree item now
  // carries its standing there (the-icon-carries-the-colour). A mock that
  // dropped it would let the colour go missing with every test green.
  constructor(public readonly id: string, public readonly color?: ThemeColor) { }
}

export class ThemeColor {
  constructor(public readonly id: string) { }
}

export class TreeItem {
  label?: string;
  description?: string;
  contextValue?: string;
  iconPath?: unknown;
  command?: { command: string; title: string; arguments?: unknown[] };
  constructor(label: string, public collapsibleState?: TreeItemCollapsibleState) {
    this.label = label;
  }
}

export class Uri {
  private constructor(
    public readonly fsPath: string,
    public readonly scheme = "file",
    public readonly path = fsPath,
    /** A document served by a content provider carries what it was built
     * from here (changes-shows-one-change-and-who-owns-it). */
    public readonly query = "",
  ) { }
  static parse(value: string): Uri {
    const url = new URL(value);
    return new Uri(value.slice(url.protocol.length + 2), url.protocol.slice(0, -1), url.pathname, url.search.slice(1));
  }
  static file(fsPath: string): Uri {
    return new Uri(fsPath);
  }
  static joinPath(base: Uri, ...segments: string[]): Uri {
    return new Uri([base.fsPath, ...segments].join("/"));
  }
  static from(components: { scheme: string; path: string; query?: string }): Uri {
    return new Uri(components.path, components.scheme, components.path, components.query ?? "");
  }
  toString(): string {
    return `${this.scheme}://${this.fsPath}`;
  }
}

/** Minimal in-memory document store backing `workspace.openTextDocument(uri)`
 * and `WorkspaceEdit`/`applyEdit`, for commands that insert text into a
 * file-backed document (e.g. `openspec-ui.copyTasks`) without a
 * real VS Code host. Only supports end-of-document inserts — sufficient for
 * what this codebase's commands actually do; not a general editor model. */
export class WorkspaceEdit {
  readonly _inserts: Array<{ uri: Uri; newText: string }> = [];
  insert(uri: Uri, _position: unknown, newText: string): void {
    this._inserts.push({ uri, newText });
  }
}

export function createVscodeMock() {
  const registeredCommands = new Map<string, (...args: unknown[]) => unknown>();
  const documentContents = new Map<string, string>();

  const mock = {
    TreeItemCollapsibleState,
    ProgressLocation,
    ViewColumn,
    ColorThemeKind,
    TextEditorRevealType,
    Selection,
    Position,
    Range,
    EventEmitter,
    ThemeIcon,
    ThemeColor,
    TreeItem,
    Uri,
    WorkspaceEdit,
    window: {
      createOutputChannel: vi.fn(() => ({
        appendLine: vi.fn(),
        clear: vi.fn(),
        show: vi.fn(),
        dispose: vi.fn(),
      })),
      showQuickPick: vi.fn(),
      showInputBox: vi.fn(),
      showWarningMessage: vi.fn(),
      showErrorMessage: vi.fn(),
      showInformationMessage: vi.fn(),
      showTextDocument: vi.fn(async (document: unknown) => ({
        document,
        selection: undefined as unknown,
        revealRange: vi.fn(),
      })),
      showSaveDialog: vi.fn(),
      withProgress: vi.fn(async (_options: unknown, task: (progress: unknown, token: unknown) => unknown) => {
        const token = { onCancellationRequested: vi.fn(() => ({ dispose: vi.fn() })) };
        return task({ report: vi.fn() }, token);
      }),
      registerTreeDataProvider: vi.fn(() => ({ dispose: vi.fn() })),
      createWebviewPanel: vi.fn(),
      createTerminal: vi.fn(() => ({ show: vi.fn(), sendText: vi.fn(), dispose: vi.fn() })),
      activeColorTheme: { kind: ColorThemeKind.Dark } as { kind: ColorThemeKind },
      onDidChangeActiveColorTheme: vi.fn((_listener?: (theme: { kind: ColorThemeKind }) => void) => ({ dispose: vi.fn() })),
    },
    workspace: {
      workspaceFolders: undefined as { uri: Uri }[] | undefined,
      registerTextDocumentContentProvider: vi.fn((_scheme: string, _provider: unknown) => ({ dispose: vi.fn() })),
      getConfiguration: vi.fn(() => ({ get: vi.fn((_key: string, defaultValue?: unknown) => defaultValue) })),
      onDidChangeConfiguration: vi.fn(
        (_listener?: (e: { affectsConfiguration: (section: string) => boolean }) => void) => ({ dispose: vi.fn() }),
      ),
      openTextDocument: vi.fn(async (arg: Uri | { language: string; content: string }) => {
        if (arg instanceof Uri) {
          const uri = arg;
          return {
            uri,
            getText: () => documentContents.get(uri.fsPath) ?? "",
            get lineCount() {
              return Math.max(1, (documentContents.get(uri.fsPath) ?? "").split("\n").length);
            },
            lineAt: (line: number) => {
              const text = (documentContents.get(uri.fsPath) ?? "").split(/\r?\n/)[line] ?? "";
              return {
                text,
                range: { start: { line, character: 0 }, end: { line, character: text.length } },
              };
            },
          };
        }
        const { language, content } = arg;
        return { uri: Uri.file(`/virtual/${language}.md`), getText: () => content };
      }),
      applyEdit: vi.fn(async (edit: WorkspaceEdit) => {
        for (const { uri, newText } of edit._inserts) {
          documentContents.set(uri.fsPath, (documentContents.get(uri.fsPath) ?? "") + newText);
        }
        return true;
      }),
      fs: {
        writeFile: vi.fn(async () => undefined),
        delete: vi.fn(async () => undefined),
        // Defaults to "not found" (real VS Code's fs.stat rejects for a
        // missing path) — tests simulate an existing file by overriding
        // with .mockResolvedValueOnce(...) for that one call.
        stat: vi.fn(async (): Promise<unknown> => {
          throw new Error("ENOENT: no such file");
        }),
      },
    },
    env: {
      openExternal: vi.fn(async (_uri: Uri) => true),
      clipboard: { writeText: vi.fn(async (_text: string) => undefined) },
    },
    _documentContents: documentContents,
    commands: {
      registerCommand: vi.fn((id: string, handler: (...args: unknown[]) => unknown) => {
        registeredCommands.set(id, handler);
        return { dispose: vi.fn() };
      }),
      executeCommand: vi.fn(),
    },
    extensions: {
      getExtension: vi.fn(),
    },
    _registeredCommands: registeredCommands,
  };

  return mock;
}

export type VscodeMock = ReturnType<typeof createVscodeMock>;
