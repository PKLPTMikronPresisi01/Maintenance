"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Gagal masuk.");
        setLoading(false);
        return;
      }
      const next = params.get("next") || "/dashboard";
      router.push(next);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <form onSubmit={handleSubmit} className="panel w-full max-w-sm p-8 relative">
        <span className="rivet" style={{ top: 8, left: 8 }} />
        <span className="rivet" style={{ top: 8, right: 8 }} />
        <span className="rivet" style={{ bottom: 8, left: 8 }} />
        <span className="rivet" style={{ bottom: 8, right: 8 }} />

        <div className="flex flex-col items-center mb-6">
          <Image src="/logo-mpi.png" alt="Logo MPI" width={110} height={75} className="mb-4" />
          <p className="label-tag">Divisi Maintenance</p>
          <h1 className="font-display uppercase text-xl tracking-wide">Masuk Sistem</h1>
        </div>

        <label className="label-tag block mb-1">Username</label>
        <input
          className="w-full mb-4 panel-inset px-3 py-2 rounded-sm text-sm outline-none focus:ring-1 focus:ring-mpi-red"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          required
        />

        <label className="label-tag block mb-1">Password</label>
        <input
          type="password"
          className="w-full mb-6 panel-inset px-3 py-2 rounded-sm text-sm outline-none focus:ring-1 focus:ring-mpi-red"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        {error && (
          <p className="text-mpi-red-bright text-sm mb-4 border border-mpi-red/40 bg-mpi-red/10 px-3 py-2 rounded-sm">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full py-2.5 rounded-sm font-display uppercase tracking-wide text-sm disabled:opacity-60"
        >
          {loading ? "Memproses..." : "Masuk"}
        </button>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
