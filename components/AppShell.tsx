"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getWorkspaceId } from "@/lib/workspace";
import Sidebar from "@/components/Sidebar";
import CommandMenu from "@/components/CommandMenu";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(false);
  const [authError, setAuthError] = useState("");
  const [email, setEmail] = useState("");
  const [workspaceName, setWorkspaceName] = useState("Your workspace");

  useEffect(() => {
    let alive = true;

    const loadSession = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!alive) return;

        if (!data.user) {
          router.replace("/login");
          return;
        }

        setEmail(data.user.email || "Workspace member");
        setAuthError("");
        setOk(true);

        try {
          const workspaceId = await getWorkspaceId();
          const { data: workspace, error: workspaceError } = await supabase
            .from("workspaces")
            .select("name")
            .eq("id", workspaceId)
            .maybeSingle();

          if (!workspaceError && alive && workspace?.name) {
            setWorkspaceName(workspace.name);
          }
        } catch {
          // Workspace metadata is optional; keep the stable fallback label.
        }
      } catch {
        if (alive) {
          setAuthError("We couldn't verify your session. Check your connection and try again.");
        }
      }
    };

    void loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      if (!session) {
        setOk(false);
        router.replace("/login");
      } else {
        setEmail(session.user.email || "Workspace member");
        setAuthError("");
        setOk(true);
      }
    });

    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, [router]);

  if (authError) {
    return (
      <div className="shell-error" role="alert">
        <div className="shell-error-mark">S</div>
        <span className="shell-error-kicker">STUDIODESK</span>
        <h1>Your workspace is still here.</h1>
        <p>{authError}</p>
        <button className="button" onClick={() => window.location.reload()}>Try again</button>
      </div>
    );
  }

  if (!ok) return <div className="loading" role="status">Preparing your studio…</div>;

  const initials = email.split("@")[0].slice(0, 2).toUpperCase() || "SD";

  return (
    <div className="app">
      <Sidebar />
      <main>
        <div className="workspace-topbar">
          <div className="workspace-breadcrumb">YOUR STUDIO <span>/ {workspaceName}</span></div>
          <CommandMenu />
          <div className="topbar-profile">
            <span className="topbar-avatar">{initials}</span>
            <div><b>{email.split("@")[0]}</b><small>Studio member</small></div>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
