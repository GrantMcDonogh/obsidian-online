import { useState, useEffect, useCallback, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useWorkspace } from "@/store/workspace";
import { FileText } from "lucide-react";
import type { Id } from "../../../convex/_generated/dataModel";

interface QuickSwitcherProps {
  onClose: () => void;
}

function fuzzyMatch(query: string, text: string): boolean {
  const queryLower = query.toLowerCase();
  const textLower = text.toLowerCase();

  // Simple substring match first
  if (textLower.includes(queryLower)) return true;

  // Fuzzy: all query chars appear in order
  let qi = 0;
  for (let ti = 0; ti < textLower.length && qi < queryLower.length; ti++) {
    if (textLower[ti] === queryLower[qi]) qi++;
  }
  return qi === queryLower.length;
}

function fuzzyScore(query: string, text: string): number {
  const queryLower = query.toLowerCase();
  const textLower = text.toLowerCase();

  // Exact match bonus
  if (textLower === queryLower) return 100;
  // Starts with bonus
  if (textLower.startsWith(queryLower)) return 90;
  // Contains bonus
  if (textLower.includes(queryLower)) return 80;

  // Fuzzy match score based on consecutive matches
  let score = 0;
  let consecutive = 0;
  let qi = 0;
  for (let ti = 0; ti < textLower.length && qi < queryLower.length; ti++) {
    if (textLower[ti] === queryLower[qi]) {
      consecutive++;
      score += consecutive * 2;
      qi++;
    } else {
      consecutive = 0;
    }
  }
  return score;
}

export function QuickSwitcher({ onClose }: QuickSwitcherProps) {
  const { state, dispatch } = useWorkspace();
  const vaultId = state.vaultId!;
  const notes = useQuery(api.notes.list, { vaultId });
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const filteredNotes = useMemo(() => {
    if (!notes) return [];
    if (!query) return notes.slice(0, 20);

    return notes
      .filter((n) => fuzzyMatch(query, n.title))
      .sort((a, b) => fuzzyScore(query, b.title) - fuzzyScore(query, a.title))
      .slice(0, 20);
  }, [notes, query]);

  const openNote = useCallback(
    (index: number) => {
      const note = filteredNotes[index];
      if (note) {
        dispatch({ type: "OPEN_NOTE", noteId: note._id as Id<"notes"> });
        onClose();
      }
    },
    [filteredNotes, dispatch, onClose],
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((i) =>
          Math.min(i + 1, filteredNotes.length - 1),
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        openNote(selectedIndex);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, selectedIndex, filteredNotes.length, openNote]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]"
      onClick={onClose}
    >
      <div className="fixed inset-0 bg-black/50" />
      <div
        className="relative w-full max-w-md bg-obsidian-bg-secondary border border-obsidian-border rounded-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-3 py-2 border-b border-obsidian-border">
          <FileText size={14} className="text-obsidian-text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a note..."
            className="flex-1 bg-transparent text-sm text-obsidian-text focus:outline-none"
            autoFocus
          />
        </div>
        <div className="max-h-64 overflow-y-auto py-1">
          {filteredNotes.map((note, i) => (
            <button
              key={note._id}
              onClick={() => openNote(i)}
              className={`w-full flex items-center gap-2 px-3 py-2 text-sm ${
                i === selectedIndex
                  ? "bg-obsidian-accent text-white"
                  : "text-obsidian-text hover:bg-obsidian-bg-tertiary"
              }`}
            >
              <FileText size={14} className="shrink-0 opacity-60" />
              <span className="truncate">{note.title}</span>
            </button>
          ))}
          {filteredNotes.length === 0 && (
            <p className="text-sm text-obsidian-text-muted text-center py-4">
              No notes found
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
