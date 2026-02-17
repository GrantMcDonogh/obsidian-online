import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useWorkspace } from "@/store/workspace";
import { Link, FileText } from "lucide-react";
import type { Id } from "../../../convex/_generated/dataModel";

interface BacklinksPanelProps {
  noteId: Id<"notes">;
}

export function BacklinksPanel({ noteId }: BacklinksPanelProps) {
  const backlinks = useQuery(api.notes.getBacklinks, { noteId });
  const unlinkedMentions = useQuery(api.notes.getUnlinkedMentions, { noteId });
  const { dispatch } = useWorkspace();

  return (
    <div className="p-3">
      <div className="mb-4">
        <h3 className="text-xs font-semibold uppercase text-obsidian-text-muted flex items-center gap-1.5 mb-2">
          <Link size={12} />
          Backlinks
          {backlinks && (
            <span className="text-obsidian-accent">({backlinks.length})</span>
          )}
        </h3>
        {backlinks?.length === 0 && (
          <p className="text-xs text-obsidian-text-muted">No backlinks</p>
        )}
        <div className="space-y-1.5">
          {backlinks?.map((bl) => (
            <button
              key={bl.noteId}
              onClick={() =>
                dispatch({
                  type: "OPEN_NOTE",
                  noteId: bl.noteId as Id<"notes">,
                })
              }
              className="w-full text-left p-2 rounded bg-obsidian-bg hover:bg-obsidian-bg-tertiary transition-colors"
            >
              <div className="flex items-center gap-1.5 text-sm text-obsidian-text mb-1">
                <FileText size={12} className="text-obsidian-text-muted" />
                {bl.noteTitle}
              </div>
              <p className="text-xs text-obsidian-text-muted line-clamp-2">
                {bl.context}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase text-obsidian-text-muted flex items-center gap-1.5 mb-2">
          Unlinked Mentions
          {unlinkedMentions && (
            <span className="text-obsidian-accent">
              ({unlinkedMentions.length})
            </span>
          )}
        </h3>
        {unlinkedMentions?.length === 0 && (
          <p className="text-xs text-obsidian-text-muted">
            No unlinked mentions
          </p>
        )}
        <div className="space-y-1.5">
          {unlinkedMentions?.map((m) => (
            <button
              key={m.noteId}
              onClick={() =>
                dispatch({
                  type: "OPEN_NOTE",
                  noteId: m.noteId as Id<"notes">,
                })
              }
              className="w-full text-left p-2 rounded bg-obsidian-bg hover:bg-obsidian-bg-tertiary transition-colors"
            >
              <div className="flex items-center gap-1.5 text-sm text-obsidian-text mb-1">
                <FileText size={12} className="text-obsidian-text-muted" />
                {m.noteTitle}
              </div>
              <p className="text-xs text-obsidian-text-muted line-clamp-2">
                {m.context}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
