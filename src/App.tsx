import { useConvexAuth } from "convex/react";
import { AuthPage } from "./components/auth/AuthPage";
import { VaultSelector } from "./components/vault/VaultSelector";
import { AppLayout } from "./components/layout/AppLayout";
import { WorkspaceProvider, useWorkspace } from "./store/workspace";

function AppContent() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { state } = useWorkspace();

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-obsidian-bg text-obsidian-text">
        Loading...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  if (!state.vaultId) {
    return <VaultSelector />;
  }

  return <AppLayout />;
}

export default function App() {
  return (
    <WorkspaceProvider>
      <AppContent />
    </WorkspaceProvider>
  );
}
