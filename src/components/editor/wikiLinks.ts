import {
  ViewPlugin,
  Decoration,
  type DecorationSet,
  type EditorView,
  type ViewUpdate,
  WidgetType,
} from "@codemirror/view";
import { RangeSetBuilder } from "@codemirror/state";
import type {
  CompletionContext,
  CompletionResult,
} from "@codemirror/autocomplete";

// Types for note data passed from the editor component
export interface WikiLinkNote {
  id: string;
  title: string;
}

// Store note list for the autocomplete and click handler
let currentNotes: WikiLinkNote[] = [];
let onNavigate: ((noteTitle: string) => void) | null = null;

export function setWikiLinkNotes(notes: WikiLinkNote[]) {
  currentNotes = notes;
}

export function setWikiLinkNavigator(fn: (noteTitle: string) => void) {
  onNavigate = fn;
}

// Regex to match [[note]] or [[note|alias]] or [[note#heading]]
const wikiLinkRegex = /\[\[([^\]|#]+)(?:#([^\]|]+))?(?:\|([^\]]+))?\]\]/g;
const tagRegex = /#([a-zA-Z][\w/-]*)/g;

class WikiLinkWidget extends WidgetType {
  display: string;
  target: string;
  constructor(display: string, target: string) {
    super();
    this.display = display;
    this.target = target;
  }
  toDOM() {
    const span = document.createElement("span");
    span.className = "cm-wiki-link";
    span.textContent = this.display;
    span.addEventListener("click", (e) => {
      e.preventDefault();
      if (onNavigate) onNavigate(this.target);
    });
    return span;
  }
  eq(other: WikiLinkWidget) {
    return this.display === other.display && this.target === other.target;
  }
}

function buildWikiLinkDecorations(view: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const doc = view.state.doc;

  for (let i = 1; i <= doc.lines; i++) {
    const line = doc.line(i);
    const text = line.text;

    // Wiki links
    wikiLinkRegex.lastIndex = 0;
    let match;
    while ((match = wikiLinkRegex.exec(text)) !== null) {
      const from = line.from + match.index;
      const to = from + match[0].length;
      const noteTitle = match[1].trim();
      const heading = match[2]?.trim();
      const alias = match[3]?.trim();
      const display = alias ?? (heading ? `${noteTitle} > ${heading}` : noteTitle);

      builder.add(
        from,
        to,
        Decoration.replace({
          widget: new WikiLinkWidget(display, noteTitle),
        }),
      );
    }

    // Tags
    tagRegex.lastIndex = 0;
    while ((match = tagRegex.exec(text)) !== null) {
      // Skip if preceded by [[ (it's inside a link) or an alphanumeric char
      const charBefore = match.index > 0 ? text[match.index - 1] : " ";
      if (/\w/.test(charBefore)) continue;

      const from = line.from + match.index;
      const to = from + match[0].length;
      builder.add(from, to, Decoration.mark({ class: "cm-tag-mark" }));
    }
  }

  return builder.finish();
}

export const wikiLinkPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = buildWikiLinkDecorations(view);
    }
    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = buildWikiLinkDecorations(update.view);
      }
    }
  },
  {
    decorations: (v) => v.decorations,
    eventHandlers: {
      mousedown(event: MouseEvent, view: EditorView) {
        const target = event.target as HTMLElement;
        if (target.classList.contains("cm-wiki-link")) {
          event.preventDefault();
          // The click handler on the widget will fire
          return true;
        }
        return false;
      },
    },
  },
);

// Autocomplete for [[ trigger
export function wikiLinkCompletion(
  context: CompletionContext,
): CompletionResult | null {
  // Check for [[ trigger
  const before = context.matchBefore(/\[\[[^\]]*$/);
  if (!before) return null;

  const query = before.text.slice(2).toLowerCase();
  const options = currentNotes
    .filter((n) => n.title.toLowerCase().includes(query))
    .map((n) => ({
      label: n.title,
      apply: `[[${n.title}]]`,
    }));

  return {
    from: before.from,
    options,
    filter: false,
  };
}
