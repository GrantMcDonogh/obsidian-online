import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useWorkspace } from "@/store/workspace";
import { X } from "lucide-react";
import type { Tab } from "@/store/workspace";
import type { Id } from "../../../convex/_generated/dataModel";

function TabItem({
  tab,
  paneId,
  isActive,
}: {
  tab: Tab;
  paneId: string;
  isActive: boolean;
}) {
  const { dispatch } = useWorkspace();
  const note = useQuery(api.notes.get, { id: tab.noteId as Id<"notes"> });

  return (
    <div
      className={`flex items-center gap-1 px-3 py-1.5 text-sm cursor-pointer border-r border-obsidian-border select-none max-w-48 ${
        isActive
          ? "bg-obsidian-bg text-obsidian-text"
          : "bg-obsidian-bg-secondary text-obsidian-text-muted hover:text-obsidian-text"
      }`}
      onClick={() =>
        dispatch({ type: "SET_ACTIVE_TAB", paneId, tabId: tab.id })
      }
    >
      <span className="truncate">{note?.title ?? "..."}</span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          dispatch({ type: "CLOSE_TAB", paneId, tabId: tab.id });
        }}
        className="opacity-0 group-hover:opacity-100 hover:bg-obsidian-bg-tertiary rounded p-0.5 ml-1 shrink-0"
        onMouseEnter={(e) =>
          (e.currentTarget.style.opacity = "1")
        }
        onMouseLeave={(e) =>
          (e.currentTarget.style.opacity = "")
        }
      >
        <X size={12} />
      </button>
    </div>
  );
}

export function TabBar({ paneId }: { paneId: string }) {
  const { state } = useWorkspace();
  const pane = state.panes.find((p) => p.id === paneId);

  if (!pane || pane.tabs.length === 0) return null;

  return (
    <div className="flex bg-obsidian-bg-secondary border-b border-obsidian-border overflow-x-auto shrink-0">
      {pane.tabs.map((tab) => (
        <TabItem
          key={tab.id}
          tab={tab}
          paneId={paneId}
          isActive={tab.id === pane.activeTabId}
        />
      ))}
    </div>
  );
}
