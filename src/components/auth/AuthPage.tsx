import { useState, type FormEvent } from "react";
import { useAuthActions } from "@convex-dev/auth/react";

export function AuthPage() {
  const { signIn } = useAuthActions();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signIn("password", {
        email,
        password,
        flow: mode,
        ...(mode === "signUp" ? { name } : {}),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-obsidian-text mb-2">
            Obsidian Online
          </h1>
          <p className="text-obsidian-text-muted">
            Your knowledge base, in the cloud
          </p>
        </div>

        <div className="bg-obsidian-bg-secondary rounded-lg border border-obsidian-border p-6">
          <div className="flex mb-6">
            <button
              onClick={() => setMode("signIn")}
              className={`flex-1 py-2 text-sm font-medium border-b-2 transition-colors ${
                mode === "signIn"
                  ? "border-obsidian-accent text-obsidian-text"
                  : "border-transparent text-obsidian-text-muted hover:text-obsidian-text"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setMode("signUp")}
              className={`flex-1 py-2 text-sm font-medium border-b-2 transition-colors ${
                mode === "signUp"
                  ? "border-obsidian-accent text-obsidian-text"
                  : "border-transparent text-obsidian-text-muted hover:text-obsidian-text"
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signUp" && (
              <div>
                <label className="block text-sm text-obsidian-text-muted mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-obsidian-bg border border-obsidian-border rounded px-3 py-2 text-obsidian-text focus:outline-none focus:border-obsidian-accent"
                  required
                />
              </div>
            )}
            <div>
              <label className="block text-sm text-obsidian-text-muted mb-1">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-obsidian-bg border border-obsidian-border rounded px-3 py-2 text-obsidian-text focus:outline-none focus:border-obsidian-accent"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-obsidian-text-muted mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-obsidian-bg border border-obsidian-border rounded px-3 py-2 text-obsidian-text focus:outline-none focus:border-obsidian-accent"
                required
                minLength={6}
              />
            </div>

            {error && <p className="text-red-400 text-sm">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-obsidian-accent hover:bg-obsidian-accent-hover text-white py-2 rounded font-medium disabled:opacity-50 transition-colors"
            >
              {loading
                ? "..."
                : mode === "signIn"
                  ? "Sign In"
                  : "Sign Up"}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-obsidian-border">
            <button
              onClick={() => signIn("google")}
              className="w-full flex items-center justify-center gap-2 bg-white text-gray-800 py-2 rounded font-medium hover:bg-gray-100 transition-colors"
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              Continue with Google
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
