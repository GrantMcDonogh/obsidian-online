import { useState, useEffect, useCallback, type ReactNode } from "react";
import { useWorkspace } from "@/store/workspace";
import { Command, Search, PanelLeft, Columns2, Rows2, Link, Network } from "lucide-react";

interface CommandItem {
  id: string;
  label: string;
  shortcut?: string;
  icon: ReactNode;
  action: () => void;
}

interface CommandPaletteProps {
  onClose: () => void;
}

export function CommandPalette({ onClose }: CommandPaletteProps) {
  const { dispatch } = useWorkspace();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const commands: CommandItem[] = [
    {
      id: "toggle-sidebar",
      label: "Toggle Sidebar",
      icon: <PanelLeft size={14} />,
      action: () => dispatch({ type: "TOGGLE_SIDEBAR" }),
    },
    {
      id: "split-vertical",
      label: "Split Editor Vertically",
      icon: <Columns2 size={14} />,
      action: () =>
        dispatch({ type: "SPLIT_PANE", direction: "vertical" }),
    },
    {
      id: "split-horizontal",
      label: "Split Editor Horizontally",
      icon: <Rows2 size={14} />,
      action: () =>
        dispatch({ type: "SPLIT_PANE", direction: "horizontal" }),
    },
    {
      id: "toggle-backlinks",
      label: "Toggle Backlinks Panel",
      icon: <Link size={14} />,
      action: () =>
        dispatch({ type: "SET_RIGHT_PANEL", panel: "backlinks" }),
    },
    {
      id: "toggle-graph",
      label: "Toggle Graph View",
      icon: <Network size={14} />,
      action: () =>
        dispatch({ type: "SET_RIGHT_PANEL", panel: "graph" }),
    },
    {
      id: "toggle-search",
      label: "Toggle Search",
      icon: <Search size={14} />,
      action: () =>
        dispatch({ type: "SET_RIGHT_PANEL", panel: "search" }),
    },
    {
      id: "back-to-vaults",
      label: "Switch Vault",
      icon: <Command size={14} />,
      action: () => dispatch({ type: "LEAVE_VAULT" }),
    },
  ];

  const filteredCommands = commands.filter((cmd) =>
    cmd.label.toLowerCase().includes(query.toLowerCase()),
  );

  const executeCommand = useCallback(
    (index: number) => {
      const cmd = filteredCommands[index];
      if (cmd) {
        cmd.action();
        onClose();
      }
    },
    [filteredCommands, onClose],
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
          Math.min(i + 1, filteredCommands.length - 1),
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        executeCommand(selectedIndex);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, selectedIndex, filteredCommands.length, executeCommand]);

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
          <Command size={14} className="text-obsidian-text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command..."
            className="flex-1 bg-transparent text-sm text-obsidian-text focus:outline-none"
            autoFocus
          />
        </div>
        <div className="max-h-64 overflow-y-auto py-1">
          {filteredCommands.map((cmd, i) => (
            <button
              key={cmd.id}
              onClick={() => executeCommand(i)}
              className={`w-full flex items-center gap-2 px-3 py-2 text-sm ${
                i === selectedIndex
                  ? "bg-obsidian-accent text-white"
                  : "text-obsidian-text hover:bg-obsidian-bg-tertiary"
              }`}
            >
              {cmd.icon}
              <span>{cmd.label}</span>
              {cmd.shortcut && (
                <span className="ml-auto text-xs opacity-50">
                  {cmd.shortcut}
                </span>
              )}
            </button>
          ))}
          {filteredCommands.length === 0 && (
            <p className="text-sm text-obsidian-text-muted text-center py-4">
              No commands found
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
