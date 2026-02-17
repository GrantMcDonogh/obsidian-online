import {
  createContext,
  useContext,
  useReducer,
  type ReactNode,
  type Dispatch,
} from "react";
import type { Id } from "../../convex/_generated/dataModel";

export interface Tab {
  id: string;
  noteId: Id<"notes">;
}

export interface Pane {
  id: string;
  tabs: Tab[];
  activeTabId: string | null;
}

export interface WorkspaceState {
  vaultId: Id<"vaults"> | null;
  panes: Pane[];
  activePaneId: string;
  splitDirection: "horizontal" | "vertical" | null;
  sidebarOpen: boolean;
  rightPanel: "backlinks" | "graph" | "search" | null;
  searchQuery: string;
}

export type WorkspaceAction =
  | { type: "SET_VAULT"; vaultId: Id<"vaults"> }
  | { type: "LEAVE_VAULT" }
  | { type: "OPEN_NOTE"; noteId: Id<"notes">; paneId?: string }
  | { type: "CLOSE_TAB"; paneId: string; tabId: string }
  | { type: "SET_ACTIVE_TAB"; paneId: string; tabId: string }
  | { type: "SET_ACTIVE_PANE"; paneId: string }
  | { type: "SPLIT_PANE"; direction: "horizontal" | "vertical" }
  | { type: "CLOSE_PANE"; paneId: string }
  | { type: "TOGGLE_SIDEBAR" }
  | { type: "SET_RIGHT_PANEL"; panel: "backlinks" | "graph" | "search" | null }
  | { type: "SET_SEARCH_QUERY"; query: string };

let nextId = 0;
function genId(prefix: string) {
  return `${prefix}-${++nextId}`;
}

const initialPaneId = genId("pane");

function createInitialState(): WorkspaceState {
  return {
    vaultId: null,
    panes: [{ id: initialPaneId, tabs: [], activeTabId: null }],
    activePaneId: initialPaneId,
    splitDirection: null,
    sidebarOpen: true,
    rightPanel: null,
    searchQuery: "",
  };
}

function reducer(
  state: WorkspaceState,
  action: WorkspaceAction,
): WorkspaceState {
  switch (action.type) {
    case "SET_VAULT": {
      const paneId = genId("pane");
      return {
        ...createInitialState(),
        vaultId: action.vaultId,
        panes: [{ id: paneId, tabs: [], activeTabId: null }],
        activePaneId: paneId,
      };
    }

    case "LEAVE_VAULT":
      return createInitialState();

    case "OPEN_NOTE": {
      const targetPaneId = action.paneId ?? state.activePaneId;
      const pane = state.panes.find((p) => p.id === targetPaneId);
      if (!pane) return state;

      // If note already open in this pane, just switch to it
      const existingTab = pane.tabs.find((t) => t.noteId === action.noteId);
      if (existingTab) {
        return {
          ...state,
          activePaneId: targetPaneId,
          panes: state.panes.map((p) =>
            p.id === targetPaneId
              ? { ...p, activeTabId: existingTab.id }
              : p,
          ),
        };
      }

      const newTab: Tab = { id: genId("tab"), noteId: action.noteId };
      return {
        ...state,
        activePaneId: targetPaneId,
        panes: state.panes.map((p) =>
          p.id === targetPaneId
            ? { ...p, tabs: [...p.tabs, newTab], activeTabId: newTab.id }
            : p,
        ),
      };
    }

    case "CLOSE_TAB": {
      const pane = state.panes.find((p) => p.id === action.paneId);
      if (!pane) return state;

      const tabIndex = pane.tabs.findIndex((t) => t.id === action.tabId);
      const newTabs = pane.tabs.filter((t) => t.id !== action.tabId);
      let newActiveTabId = pane.activeTabId;

      if (pane.activeTabId === action.tabId) {
        if (newTabs.length === 0) {
          newActiveTabId = null;
        } else {
          const newIndex = Math.min(tabIndex, newTabs.length - 1);
          newActiveTabId = newTabs[newIndex].id;
        }
      }

      return {
        ...state,
        panes: state.panes.map((p) =>
          p.id === action.paneId
            ? { ...p, tabs: newTabs, activeTabId: newActiveTabId }
            : p,
        ),
      };
    }

    case "SET_ACTIVE_TAB":
      return {
        ...state,
        panes: state.panes.map((p) =>
          p.id === action.paneId
            ? { ...p, activeTabId: action.tabId }
            : p,
        ),
      };

    case "SET_ACTIVE_PANE":
      return { ...state, activePaneId: action.paneId };

    case "SPLIT_PANE": {
      if (state.panes.length >= 2) return state;
      const newPaneId = genId("pane");
      return {
        ...state,
        panes: [
          ...state.panes,
          { id: newPaneId, tabs: [], activeTabId: null },
        ],
        splitDirection: action.direction,
      };
    }

    case "CLOSE_PANE": {
      if (state.panes.length <= 1) return state;
      const remaining = state.panes.filter((p) => p.id !== action.paneId);
      return {
        ...state,
        panes: remaining,
        activePaneId: remaining[0].id,
        splitDirection: null,
      };
    }

    case "TOGGLE_SIDEBAR":
      return { ...state, sidebarOpen: !state.sidebarOpen };

    case "SET_RIGHT_PANEL":
      return {
        ...state,
        rightPanel:
          state.rightPanel === action.panel ? null : action.panel,
      };

    case "SET_SEARCH_QUERY":
      return { ...state, searchQuery: action.query };

    default:
      return state;
  }
}

const WorkspaceContext = createContext<{
  state: WorkspaceState;
  dispatch: Dispatch<WorkspaceAction>;
} | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, createInitialState);
  return (
    <WorkspaceContext.Provider value={{ state, dispatch }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx)
    throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}
