import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useWorkspace } from "@/store/workspace";
import { Sidebar } from "./Sidebar";
import { SplitPane } from "./SplitPane";
import { TabBar } from "./TabBar";
import { MarkdownEditor } from "@/components/editor/MarkdownEditor";
import { FileExplorer } from "@/components/explorer/FileExplorer";
import { BacklinksPanel } from "@/components/backlinks/BacklinksPanel";
import { GraphView } from "@/components/graph/GraphView";
import { SearchPanel } from "@/components/search/SearchPanel";
import { CommandPalette } from "@/components/command-palette/CommandPalette";
import { QuickSwitcher } from "@/components/command-palette/QuickSwitcher";
import {
  PanelLeft,
  Network,
  Search,
  Link,
  Columns2,
  Rows2,
} from "lucide-react";
import type { Id } from "../../../convex/_generated/dataModel";

export function AppLayout() {
  const { state, dispatch } = useWorkspace();
  const vault = useQuery(api.vaults.get, {
    id: state.vaultId as Id<"vaults">,
  });
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [quickSwitcherOpen, setQuickSwitcherOpen] = useState(false);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "p") {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "o") {
        e.preventDefault();
        setQuickSwitcherOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const activePane = state.panes.find((p) => p.id === state.activePaneId);
  const activeTab = activePane?.tabs.find(
    (t) => t.id === activePane.activeTabId,
  );

  const renderPaneContent = (paneId: string) => {
    const pane = state.panes.find((p) => p.id === paneId);
    if (!pane) return null;
    const tab = pane.tabs.find((t) => t.id === pane.activeTabId);

    return (
      <div
        className="flex flex-col h-full"
        onClick={() => dispatch({ type: "SET_ACTIVE_PANE", paneId })}
      >
        <TabBar paneId={paneId} />
        <div className="flex-1 min-h-0">
          {tab ? (
            <MarkdownEditor noteId={tab.noteId} />
          ) : (
            <div className="h-full flex items-center justify-center text-obsidian-text-muted">
              <div className="text-center">
                <p className="text-lg mb-2">No note open</p>
                <p className="text-sm">
                  Open a note from the file explorer or use Ctrl+O
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen flex flex-col bg-obsidian-bg">
      {/* Top bar */}
      <div className="h-10 bg-obsidian-bg-secondary border-b border-obsidian-border flex items-center px-2 gap-1 shrink-0">
        <button
          onClick={() => dispatch({ type: "TOGGLE_SIDEBAR" })}
          className="p-1.5 rounded hover:bg-obsidian-bg-tertiary text-obsidian-text-muted hover:text-obsidian-text"
          title="Toggle sidebar"
        >
          <PanelLeft size={16} />
        </button>

        <div className="flex-1 flex items-center justify-center">
          <button
            onClick={() => dispatch({ type: "LEAVE_VAULT" })}
            className="text-sm text-obsidian-text-muted hover:text-obsidian-text"
          >
            {vault?.name ?? "Vault"}
          </button>
        </div>

        <button
          onClick={() =>
            dispatch({ type: "SPLIT_PANE", direction: "vertical" })
          }
          className="p-1.5 rounded hover:bg-obsidian-bg-tertiary text-obsidian-text-muted hover:text-obsidian-text"
          title="Split vertically"
        >
          <Columns2 size={16} />
        </button>
        <button
          onClick={() =>
            dispatch({ type: "SPLIT_PANE", direction: "horizontal" })
          }
          className="p-1.5 rounded hover:bg-obsidian-bg-tertiary text-obsidian-text-muted hover:text-obsidian-text"
          title="Split horizontally"
        >
          <Rows2 size={16} />
        </button>
        <button
          onClick={() =>
            dispatch({ type: "SET_RIGHT_PANEL", panel: "search" })
          }
          className={`p-1.5 rounded hover:bg-obsidian-bg-tertiary ${state.rightPanel === "search" ? "text-obsidian-accent" : "text-obsidian-text-muted hover:text-obsidian-text"}`}
          title="Search"
        >
          <Search size={16} />
        </button>
        <button
          onClick={() =>
            dispatch({ type: "SET_RIGHT_PANEL", panel: "backlinks" })
          }
          className={`p-1.5 rounded hover:bg-obsidian-bg-tertiary ${state.rightPanel === "backlinks" ? "text-obsidian-accent" : "text-obsidian-text-muted hover:text-obsidian-text"}`}
          title="Backlinks"
        >
          <Link size={16} />
        </button>
        <button
          onClick={() =>
            dispatch({ type: "SET_RIGHT_PANEL", panel: "graph" })
          }
          className={`p-1.5 rounded hover:bg-obsidian-bg-tertiary ${state.rightPanel === "graph" ? "text-obsidian-accent" : "text-obsidian-text-muted hover:text-obsidian-text"}`}
          title="Graph view"
        >
          <Network size={16} />
        </button>
      </div>

      {/* Main content */}
      <div className="flex-1 flex min-h-0">
        {/* Left sidebar */}
        {state.sidebarOpen && (
          <Sidebar>
            <FileExplorer />
          </Sidebar>
        )}

        {/* Editor area */}
        <div className="flex-1 min-w-0">
          {state.panes.length === 1 ? (
            renderPaneContent(state.panes[0].id)
          ) : (
            <SplitPane direction={state.splitDirection ?? "vertical"}>
              {state.panes.map((pane) => (
                <div key={pane.id} className="h-full">
                  {renderPaneContent(pane.id)}
                </div>
              ))}
            </SplitPane>
          )}
        </div>

        {/* Right panel */}
        {state.rightPanel && (
          <div className="w-72 border-l border-obsidian-border bg-obsidian-bg-secondary overflow-y-auto">
            {state.rightPanel === "backlinks" && activeTab && (
              <BacklinksPanel noteId={activeTab.noteId} />
            )}
            {state.rightPanel === "graph" && <GraphView />}
            {state.rightPanel === "search" && <SearchPanel />}
          </div>
        )}
      </div>

      {/* Modals */}
      {commandPaletteOpen && (
        <CommandPalette onClose={() => setCommandPaletteOpen(false)} />
      )}
      {quickSwitcherOpen && (
        <QuickSwitcher onClose={() => setQuickSwitcherOpen(false)} />
      )}
    </div>
  );
}
