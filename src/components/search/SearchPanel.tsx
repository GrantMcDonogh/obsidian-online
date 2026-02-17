import { useState, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useWorkspace } from "@/store/workspace";
import { Search, FileText, Hash } from "lucide-react";
import type { Id } from "../../../convex/_generated/dataModel";

const tagRegex = /#([a-zA-Z][\w/-]*)/g;

export function SearchPanel() {
  const { state, dispatch } = useWorkspace();
  const vaultId = state.vaultId!;
  const [query, setQuery] = useState("");
  const [filterTag, setFilterTag] = useState<string | null>(null);

  const searchResults = useQuery(
    api.notes.search,
    query.trim() ? { vaultId, queryStr: query.trim() } : "skip",
  );

  const allNotes = useQuery(api.notes.list, { vaultId });

  // Extract all tags from all notes
  const allTags = useMemo(() => {
    if (!allNotes) return [];
    const tags = new Set<string>();
    for (const note of allNotes) {
      tagRegex.lastIndex = 0;
      let match;
      while ((match = tagRegex.exec(note.content)) !== null) {
        tags.add(match[1]);
      }
    }
    return Array.from(tags).sort();
  }, [allNotes]);

  // Filter by tag
  const tagFilteredNotes = useMemo(() => {
    if (!filterTag || !allNotes) return null;
    return allNotes.filter((note) => {
      tagRegex.lastIndex = 0;
      let match;
      while ((match = tagRegex.exec(note.content)) !== null) {
        if (match[1] === filterTag) return true;
      }
      return false;
    });
  }, [filterTag, allNotes]);

  const displayResults = tagFilteredNotes ?? searchResults;

  const getContext = (content: string, searchQuery: string): string => {
    if (!searchQuery) return content.slice(0, 100);
    const idx = content.toLowerCase().indexOf(searchQuery.toLowerCase());
    if (idx === -1) return content.slice(0, 100);
    const start = Math.max(0, content.lastIndexOf("\n", idx - 1) + 1);
    const end = content.indexOf("\n", idx);
    return content.slice(start, end === -1 ? start + 100 : end);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-obsidian-border">
        <div className="relative">
          <Search
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-obsidian-text-muted"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setFilterTag(null);
            }}
            placeholder="Search notes..."
            className="w-full bg-obsidian-bg border border-obsidian-border rounded pl-8 pr-3 py-1.5 text-sm text-obsidian-text focus:outline-none focus:border-obsidian-accent"
            autoFocus
          />
        </div>
      </div>

      {/* Tags section */}
      {allTags.length > 0 && (
        <div className="px-3 py-2 border-b border-obsidian-border">
          <h4 className="text-xs font-semibold uppercase text-obsidian-text-muted mb-1.5 flex items-center gap-1">
            <Hash size={10} />
            Tags
          </h4>
          <div className="flex flex-wrap gap-1">
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() =>
                  setFilterTag(filterTag === tag ? null : tag)
                }
                className={`text-xs px-2 py-0.5 rounded ${
                  filterTag === tag
                    ? "bg-obsidian-accent text-white"
                    : "bg-obsidian-bg-tertiary text-obsidian-accent hover:bg-obsidian-accent/20"
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-2">
        {displayResults && displayResults.length > 0 && (
          <div className="space-y-1">
            {displayResults.map((note) => (
              <button
                key={note._id}
                onClick={() =>
                  dispatch({
                    type: "OPEN_NOTE",
                    noteId: note._id as Id<"notes">,
                  })
                }
                className="w-full text-left p-2 rounded hover:bg-obsidian-bg-tertiary transition-colors"
              >
                <div className="flex items-center gap-1.5 text-sm text-obsidian-text">
                  <FileText
                    size={12}
                    className="text-obsidian-text-muted shrink-0"
                  />
                  <span className="truncate">{note.title}</span>
                </div>
                <p className="text-xs text-obsidian-text-muted line-clamp-2 mt-0.5 pl-5">
                  {getContext(note.content, query)}
                </p>
              </button>
            ))}
          </div>
        )}

        {query && searchResults?.length === 0 && !filterTag && (
          <p className="text-xs text-obsidian-text-muted text-center py-4">
            No results found
          </p>
        )}

        {filterTag && tagFilteredNotes?.length === 0 && (
          <p className="text-xs text-obsidian-text-muted text-center py-4">
            No notes with tag #{filterTag}
          </p>
        )}
      </div>
    </div>
  );
}
