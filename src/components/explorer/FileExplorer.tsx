import { useState, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useWorkspace } from "@/store/workspace";
import type { Id, Doc } from "../../../convex/_generated/dataModel";
import {
  FileText,
  Folder,
  FolderOpen,
  Plus,
  Trash2,
  Edit2,
  FolderPlus,
  ChevronRight,
  ChevronDown,
} from "lucide-react";

type FolderDoc = Doc<"folders">;
type NoteDoc = Doc<"notes">;

export function FileExplorer() {
  const { state, dispatch } = useWorkspace();
  const vaultId = state.vaultId!;
  const folders = useQuery(api.folders.list, { vaultId });
  const notes = useQuery(api.notes.list, { vaultId });
  const createNote = useMutation(api.notes.create);
  const createFolder = useMutation(api.folders.create);
  const renameNote = useMutation(api.notes.rename);
  const renameFolder = useMutation(api.folders.rename);
  const removeNote = useMutation(api.notes.remove);
  const removeFolder = useMutation(api.folders.remove);
  const moveNote = useMutation(api.notes.move);
  const moveFolder = useMutation(api.folders.move);

  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set(),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [dragItem, setDragItem] = useState<{
    type: "note" | "folder";
    id: string;
  } | null>(null);

  const toggleFolder = (id: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleNewNote = async (folderId?: Id<"folders">) => {
    const id = await createNote({
      title: "Untitled",
      vaultId,
      folderId,
    });
    dispatch({ type: "OPEN_NOTE", noteId: id });
  };

  const handleNewFolder = async (parentId?: Id<"folders">) => {
    await createFolder({
      name: "New Folder",
      vaultId,
      parentId,
    });
  };

  const handleDrop = useCallback(
    (targetFolderId: Id<"folders"> | undefined) => {
      if (!dragItem) return;
      if (dragItem.type === "note") {
        moveNote({
          id: dragItem.id as Id<"notes">,
          folderId: targetFolderId,
        });
      } else {
        moveFolder({
          id: dragItem.id as Id<"folders">,
          parentId: targetFolderId,
        });
      }
      setDragItem(null);
    },
    [dragItem, moveNote, moveFolder],
  );

  const getFolderChildren = (parentId: Id<"folders"> | undefined) => {
    const childFolders = (folders ?? [])
      .filter((f) => f.parentId === parentId)
      .sort((a, b) => a.order - b.order);
    const childNotes = (notes ?? [])
      .filter((n) => n.folderId === parentId)
      .sort((a, b) => a.order - b.order);
    return { childFolders, childNotes };
  };

  const renderFolder = (folder: FolderDoc, depth: number) => {
    const isExpanded = expandedFolders.has(folder._id);
    const { childFolders, childNotes } = getFolderChildren(folder._id);
    const isEditing = editingId === folder._id;

    return (
      <div key={folder._id}>
        <div
          className="flex items-center gap-1 px-2 py-1 hover:bg-obsidian-bg-tertiary cursor-pointer group text-sm"
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => toggleFolder(folder._id)}
          onDragOver={(e) => {
            e.preventDefault();
            e.currentTarget.classList.add("bg-obsidian-accent/20");
          }}
          onDragLeave={(e) =>
            e.currentTarget.classList.remove("bg-obsidian-accent/20")
          }
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.classList.remove("bg-obsidian-accent/20");
            handleDrop(folder._id);
          }}
          draggable
          onDragStart={() =>
            setDragItem({ type: "folder", id: folder._id })
          }
        >
          {isExpanded ? (
            <ChevronDown size={14} className="shrink-0 text-obsidian-text-muted" />
          ) : (
            <ChevronRight size={14} className="shrink-0 text-obsidian-text-muted" />
          )}
          {isExpanded ? (
            <FolderOpen size={14} className="shrink-0 text-obsidian-accent" />
          ) : (
            <Folder size={14} className="shrink-0 text-obsidian-accent" />
          )}

          {isEditing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                renameFolder({ id: folder._id, name: editName });
                setEditingId(null);
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="bg-obsidian-bg border border-obsidian-accent rounded px-1 text-sm text-obsidian-text w-full"
                autoFocus
                onBlur={() => setEditingId(null)}
              />
            </form>
          ) : (
            <span className="truncate text-obsidian-text">{folder.name}</span>
          )}

          <div className="ml-auto flex gap-0.5 opacity-0 group-hover:opacity-100">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleNewNote(folder._id);
              }}
              className="p-0.5 hover:bg-obsidian-bg rounded"
              title="New note"
            >
              <Plus size={12} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleNewFolder(folder._id);
              }}
              className="p-0.5 hover:bg-obsidian-bg rounded"
              title="New folder"
            >
              <FolderPlus size={12} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setEditingId(folder._id);
                setEditName(folder.name);
              }}
              className="p-0.5 hover:bg-obsidian-bg rounded"
              title="Rename"
            >
              <Edit2 size={12} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                removeFolder({ id: folder._id });
              }}
              className="p-0.5 hover:bg-obsidian-bg rounded text-red-400"
              title="Delete"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>

        {isExpanded && (
          <div>
            {childFolders.map((f) => renderFolder(f, depth + 1))}
            {childNotes.map((n) => renderNote(n, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const renderNote = (note: NoteDoc, depth: number) => {
    const isEditing = editingId === note._id;
    const activePane = state.panes.find((p) => p.id === state.activePaneId);
    const isActive = activePane?.tabs.some(
      (t) => t.id === activePane.activeTabId && t.noteId === note._id,
    );

    return (
      <div
        key={note._id}
        className={`flex items-center gap-1 px-2 py-1 hover:bg-obsidian-bg-tertiary cursor-pointer group text-sm ${
          isActive ? "bg-obsidian-bg-tertiary" : ""
        }`}
        style={{ paddingLeft: `${depth * 16 + 24}px` }}
        onClick={() => dispatch({ type: "OPEN_NOTE", noteId: note._id })}
        draggable
        onDragStart={() => setDragItem({ type: "note", id: note._id })}
      >
        <FileText size={14} className="shrink-0 text-obsidian-text-muted" />

        {isEditing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              renameNote({ id: note._id, title: editName });
              setEditingId(null);
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="bg-obsidian-bg border border-obsidian-accent rounded px-1 text-sm text-obsidian-text w-full"
              autoFocus
              onBlur={() => setEditingId(null)}
            />
          </form>
        ) : (
          <span className="truncate text-obsidian-text">{note.title}</span>
        )}

        <div className="ml-auto flex gap-0.5 opacity-0 group-hover:opacity-100">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditingId(note._id);
              setEditName(note.title);
            }}
            className="p-0.5 hover:bg-obsidian-bg rounded"
            title="Rename"
          >
            <Edit2 size={12} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              removeNote({ id: note._id });
            }}
            className="p-0.5 hover:bg-obsidian-bg rounded text-red-400"
            title="Delete"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    );
  };

  const { childFolders: rootFolders, childNotes: rootNotes } =
    getFolderChildren(undefined);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 border-b border-obsidian-border">
        <span className="text-xs font-semibold uppercase text-obsidian-text-muted">
          Files
        </span>
        <div className="flex gap-1">
          <button
            onClick={() => handleNewNote()}
            className="p-1 hover:bg-obsidian-bg-tertiary rounded text-obsidian-text-muted hover:text-obsidian-text"
            title="New note"
          >
            <Plus size={14} />
          </button>
          <button
            onClick={() => handleNewFolder()}
            className="p-1 hover:bg-obsidian-bg-tertiary rounded text-obsidian-text-muted hover:text-obsidian-text"
            title="New folder"
          >
            <FolderPlus size={14} />
          </button>
        </div>
      </div>

      <div
        className="flex-1 overflow-y-auto py-1"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleDrop(undefined);
        }}
      >
        {rootFolders.map((f) => renderFolder(f, 0))}
        {rootNotes.map((n) => renderNote(n, 0))}

        {rootFolders.length === 0 && rootNotes.length === 0 && (
          <div className="text-center py-8 text-obsidian-text-muted text-xs">
            <p>No files yet</p>
            <p>Create a note to get started</p>
          </div>
        )}
      </div>
    </div>
  );
}
