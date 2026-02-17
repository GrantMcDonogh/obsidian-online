import {
  ViewPlugin,
  Decoration,
  type DecorationSet,
  type EditorView,
  type ViewUpdate,
  WidgetType,
} from "@codemirror/view";
import { syntaxTree } from "@codemirror/language";
import { RangeSetBuilder } from "@codemirror/state";

class CheckboxWidget extends WidgetType {
  checked: boolean;
  constructor(checked: boolean) {
    super();
    this.checked = checked;
  }
  toDOM() {
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = this.checked;
    input.className = "cm-checkbox";
    input.style.cursor = "pointer";
    input.style.marginRight = "4px";
    return input;
  }
  eq(other: CheckboxWidget) {
    return this.checked === other.checked;
  }
}

class HorizontalRuleWidget extends WidgetType {
  toDOM() {
    const hr = document.createElement("hr");
    hr.className = "cm-hr";
    hr.style.border = "none";
    hr.style.borderTop = "1px solid #3e3e3e";
    hr.style.margin = "1em 0";
    return hr;
  }
}

const headingDecorations: Record<string, Decoration> = {
  ATXHeading1: Decoration.line({ class: "cm-heading-1" }),
  ATXHeading2: Decoration.line({ class: "cm-heading-2" }),
  ATXHeading3: Decoration.line({ class: "cm-heading-3" }),
  ATXHeading4: Decoration.line({ class: "cm-heading-4" }),
  ATXHeading5: Decoration.line({ class: "cm-heading-4" }),
  ATXHeading6: Decoration.line({ class: "cm-heading-4" }),
};

function buildDecorations(view: EditorView): DecorationSet {
  const tree = syntaxTree(view.state);
  const decorationsToAdd: { from: number; to: number; deco: Decoration }[] = [];
  const lineDecorations: { line: number; deco: Decoration }[] = [];

  tree.iterate({
    enter(node) {
      // Headings - line decorations
      if (headingDecorations[node.name]) {
        const line = view.state.doc.lineAt(node.from);
        lineDecorations.push({
          line: line.number,
          deco: headingDecorations[node.name],
        });
      }

      // Bold/strong
      if (node.name === "StrongEmphasis") {
        decorationsToAdd.push({
          from: node.from,
          to: node.to,
          deco: Decoration.mark({ class: "font-bold" }),
        });
      }

      // Italic/emphasis
      if (node.name === "Emphasis") {
        decorationsToAdd.push({
          from: node.from,
          to: node.to,
          deco: Decoration.mark({ class: "italic" }),
        });
      }

      // Inline code
      if (node.name === "InlineCode") {
        decorationsToAdd.push({
          from: node.from,
          to: node.to,
          deco: Decoration.mark({ class: "cm-inline-code" }),
        });
      }

      // Blockquote lines
      if (node.name === "Blockquote") {
        const startLine = view.state.doc.lineAt(node.from);
        const endLine = view.state.doc.lineAt(node.to);
        for (let i = startLine.number; i <= endLine.number; i++) {
          lineDecorations.push({
            line: i,
            deco: Decoration.line({ class: "cm-blockquote-line" }),
          });
        }
      }

      // Horizontal rules
      if (node.name === "HorizontalRule") {
        decorationsToAdd.push({
          from: node.from,
          to: node.to,
          deco: Decoration.replace({
            widget: new HorizontalRuleWidget(),
          }),
        });
      }

      // Task list checkboxes
      if (node.name === "TaskMarker") {
        const text = view.state.doc.sliceString(node.from, node.to);
        const checked = text.includes("x") || text.includes("X");
        decorationsToAdd.push({
          from: node.from,
          to: node.to,
          deco: Decoration.replace({
            widget: new CheckboxWidget(checked),
          }),
        });
      }
    },
  });

  // Merge line and inline decorations, sorted by position
  const allDecos: { from: number; to: number; deco: Decoration }[] = [];

  const seenLines = new Set<number>();
  lineDecorations.sort((a, b) => a.line - b.line);
  for (const { line, deco } of lineDecorations) {
    if (!seenLines.has(line)) {
      seenLines.add(line);
      const lineObj = view.state.doc.line(line);
      allDecos.push({ from: lineObj.from, to: lineObj.from, deco });
    }
  }

  for (const d of decorationsToAdd) {
    allDecos.push(d);
  }

  allDecos.sort((a, b) => a.from - b.from || a.to - b.to);

  const builder = new RangeSetBuilder<Decoration>();
  for (const { from, to, deco } of allDecos) {
    builder.add(from, to, deco);
  }

  return builder.finish();
}

export const livePreviewPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = buildDecorations(view);
    }
    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = buildDecorations(update.view);
      }
    }
  },
  {
    decorations: (v) => v.decorations,
  },
);
