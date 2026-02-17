import { useState, type FormEvent } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAuthActions } from "@convex-dev/auth/react";
import { useWorkspace } from "@/store/workspace";
import { Plus, Trash2, Edit2, LogOut, Archive } from "lucide-react";
import type { Id } from "../../../convex/_generated/dataModel";

export function VaultSelector() {
  const vaults = useQuery(api.vaults.list);
  const createVault = useMutation(api.vaults.create);
  const renameVault = useMutation(api.vaults.rename);
  const removeVault = useMutation(api.vaults.remove);
  const { signOut } = useAuthActions();
  const { dispatch } = useWorkspace();

  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<Id<"vaults"> | null>(null);
  const [editName, setEditName] = useState("");

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await createVault({ name: newName.trim() });
    setNewName("");
  };

  return (
    <div className="min-h-screen bg-obsidian-bg flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-obsidian-text">
              Your Vaults
            </h1>
            <p className="text-obsidian-text-muted text-sm">
              Select or create a vault to get started
            </p>
          </div>
          <button
            onClick={() => signOut()}
            className="flex items-center gap-2 text-obsidian-text-muted hover:text-obsidian-text text-sm"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>

        <form onSubmit={handleCreate} className="flex gap-2 mb-6">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New vault name..."
            className="flex-1 bg-obsidian-bg-secondary border border-obsidian-border rounded px-3 py-2 text-obsidian-text focus:outline-none focus:border-obsidian-accent"
          />
          <button
            type="submit"
            className="bg-obsidian-accent hover:bg-obsidian-accent-hover text-white px-4 py-2 rounded flex items-center gap-2"
          >
            <Plus size={16} /> Create
          </button>
        </form>

        <div className="space-y-2">
          {vaults?.map((vault) => (
            <div
              key={vault._id}
              className="bg-obsidian-bg-secondary border border-obsidian-border rounded-lg p-4 flex items-center justify-between hover:border-obsidian-accent/50 transition-colors group"
            >
              {editingId === vault._id ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await renameVault({ id: vault._id, name: editName });
                    setEditingId(null);
                  }}
                  className="flex-1 flex gap-2"
                >
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 bg-obsidian-bg border border-obsidian-border rounded px-2 py-1 text-obsidian-text focus:outline-none focus:border-obsidian-accent"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="text-obsidian-accent text-sm"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="text-obsidian-text-muted text-sm"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <>
                  <button
                    onClick={() =>
                      dispatch({ type: "SET_VAULT", vaultId: vault._id })
                    }
                    className="flex items-center gap-3 flex-1 text-left"
                  >
                    <Archive size={20} className="text-obsidian-accent" />
                    <div>
                      <div className="text-obsidian-text font-medium">
                        {vault.name}
                      </div>
                      <div className="text-obsidian-text-muted text-xs">
                        {new Date(vault.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </button>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => {
                        setEditingId(vault._id);
                        setEditName(vault.name);
                      }}
                      className="text-obsidian-text-muted hover:text-obsidian-text p-1"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => removeVault({ id: vault._id })}
                      className="text-obsidian-text-muted hover:text-red-400 p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}

          {vaults?.length === 0 && (
            <div className="text-center py-12 text-obsidian-text-muted">
              <Archive size={48} className="mx-auto mb-4 opacity-50" />
              <p>No vaults yet. Create one to get started!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
