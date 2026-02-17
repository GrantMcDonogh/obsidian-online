import { useEffect, useRef, useCallback, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { useWorkspace } from "@/store/workspace";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, highlightActiveLine, drawSelection } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";
import {
  syntaxHighlighting,
  defaultHighlightStyle,
  bracketMatching,
} from "@codemirror/language";
import { autocompletion } from "@codemirror/autocomplete";
import { oneDark } from "@codemirror/theme-one-dark";
import { livePreviewPlugin } from "./livePreview";
import {
  wikiLinkPlugin,
  wikiLinkCompletion,
  setWikiLinkNotes,
  setWikiLinkNavigator,
} from "./wikiLinks";
import { Eye, Code } from "lucide-react";

interface MarkdownEditorProps {
  noteId: Id<"notes">;
}

export function MarkdownEditor({ noteId }: MarkdownEditorProps) {
  const note = useQuery(api.notes.get, { id: noteId });
  const allNotes = useQuery(api.notes.list, {
    vaultId: note?.vaultId as Id<"vaults">,
  });
  const updateNote = useMutation(api.notes.update);
  const { dispatch } = useWorkspace();

  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const lastSavedContent = useRef<string>("");
  const [sourceMode, setSourceMode] = useState(false);
  const initializedNoteId = useRef<string | null>(null);

  // Update wiki-link note list for autocomplete
  useEffect(() => {
    if (allNotes) {
      setWikiLinkNotes(
        allNotes.map((n) => ({ id: n._id, title: n.title })),
      );
    }
  }, [allNotes]);

  // Set up wiki-link navigation
  useEffect(() => {
    setWikiLinkNavigator((noteTitle: string) => {
      const target = allNotes?.find(
        (n) => n.title.toLowerCase() === noteTitle.toLowerCase(),
      );
      if (target) {
        dispatch({ type: "OPEN_NOTE", noteId: target._id });
      }
    });
  }, [allNotes, dispatch]);

  // Debounced save
  const saveContent = useCallback(
    (content: string) => {
      if (content === lastSavedContent.current) return;
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = setTimeout(() => {
        lastSavedContent.current = content;
        updateNote({ id: noteId, content });
      }, 500);
    },
    [noteId, updateNote],
  );

  // Initialize or reinitialize editor
  useEffect(() => {
    if (!editorRef.current || note === undefined || note === null) return;
    if (initializedNoteId.current === noteId && viewRef.current) {
      // Same note, check if content differs from server
      const currentContent = viewRef.current.state.doc.toString();
      if (
        currentContent !== note.content &&
        note.content !== lastSavedContent.current
      ) {
        // Server content changed (e.g., link update from rename)
        viewRef.current.dispatch({
          changes: {
            from: 0,
            to: currentContent.length,
            insert: note.content,
          },
        });
      }
      return;
    }

    // Destroy previous editor
    if (viewRef.current) {
      viewRef.current.destroy();
      viewRef.current = null;
    }

    lastSavedContent.current = note.content;
    initializedNoteId.current = noteId;

    const extensions = [
      lineNumbers(),
      highlightActiveLine(),
      drawSelection(),
      history(),
      bracketMatching(),
      syntaxHighlighting(defaultHighlightStyle),
      oneDark,
      markdown({ base: markdownLanguage, codeLanguages: languages }),
      keymap.of([...defaultKeymap, ...historyKeymap]),
      autocompletion({
        override: [wikiLinkCompletion],
      }),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          saveContent(update.state.doc.toString());
        }
      }),
      EditorView.theme({
        "&": {
          backgroundColor: "#1e1e1e",
          color: "#dcddde",
        },
        ".cm-cursor": {
          borderLeftColor: "#dcddde",
        },
        ".cm-selectionBackground": {
          backgroundColor: "rgba(127, 109, 242, 0.3) !important",
        },
      }),
    ];

    if (!sourceMode) {
      extensions.push(wikiLinkPlugin, livePreviewPlugin);
    }

    const state = EditorState.create({
      doc: note.content,
      extensions,
    });

    viewRef.current = new EditorView({
      state,
      parent: editorRef.current,
    });

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        // Flush pending save
        const content = viewRef.current?.state.doc.toString();
        if (content && content !== lastSavedContent.current) {
          updateNote({ id: noteId, content });
        }
      }
    };
  }, [noteId, note, sourceMode, saveContent, updateNote]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (viewRef.current) {
        viewRef.current.destroy();
        viewRef.current = null;
      }
    };
  }, []);

  if (note === undefined) {
    return (
      <div className="h-full flex items-center justify-center text-obsidian-text-muted">
        Loading...
      </div>
    );
  }

  if (note === null) {
    return (
      <div className="h-full flex items-center justify-center text-obsidian-text-muted">
        Note not found
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Editor toolbar */}
      <div className="flex items-center justify-between px-4 py-1 border-b border-obsidian-border bg-obsidian-bg shrink-0">
        <span className="text-sm text-obsidian-text-muted">{note.title}</span>
        <button
          onClick={() => {
            initializedNoteId.current = null; // Force reinitialize
            setSourceMode(!sourceMode);
          }}
          className={`p-1 rounded hover:bg-obsidian-bg-tertiary ${
            sourceMode
              ? "text-obsidian-accent"
              : "text-obsidian-text-muted"
          }`}
          title={sourceMode ? "Switch to live preview" : "Switch to source mode"}
        >
          {sourceMode ? <Code size={16} /> : <Eye size={16} />}
        </button>
      </div>
      <div ref={editorRef} className="flex-1 min-h-0 overflow-hidden" />
    </div>
  );
}
