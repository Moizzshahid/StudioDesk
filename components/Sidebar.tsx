"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, BrainCircuit, FolderKanban, LayoutDashboard, LogOut, ListTodo, Users, X, ArrowUpRight } from "lucide-react";
import { supabase } from "@/lib/supabase";
import StudioMark from "@/components/StudioMark";

const links = [
  { href: "/dashboard", label: "Overview", detail: "Your studio at a glance", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", detail: "The work in progress", icon: FolderKanban },
  { href: "/folders", label: "Folders", detail: "Keep work organised", icon: FolderKanban },
  { href: "/tasks", label: "Tasks", detail: "What needs doing next", icon: ListTodo },
  { href: "/clients", label: "Clients", detail: "People behind the work", icon: Users },
  { href: "/memory", label: "Studio Memory", detail: "Context worth keeping", icon: BrainCircuit },
  { href: "/activity", label: "Activity", detail: "A record of progress", icon: Activity },
];

export default function Sidebar({ open = false, onClose = () => {} }: { open?: boolean; onClose?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <aside className={open ? "sidebar sidebar-open" : "sidebar"}>
      <div className="sidebar-brand-row">
        <Link className="brand" href="/dashboard" onClick={onClose}>
          <StudioMark className="logo" />
          <span>StudioDesk<small>CREATIVE OPERATIONS</small></span>
        </Link>
        <button className="mobile-sidebar-close" aria-label="Close navigation" onClick={onClose}><X size={19} /></button>
      </div>
      <div className="sidebar-workspace">
        <span className="sidebar-workspace-avatar">S</span>
        <span><b>Your studio</b><small>Personal workspace</small></span>
        <span className="sidebar-online-dot" />
      </div>
      <small className="navlabel">WORKSPACE</small>
      <nav>
        {links.map(({ href, label, detail, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href + "/"));
          return (
            <Link className={active ? "navlink active" : "navlink"} href={href} key={href} onClick={onClose} aria-current={active ? "page" : undefined}>
              <span className="navlink-icon"><Icon size={17} strokeWidth={1.8} /></span>
              <span className="navlink-copy"><b>{label}</b><small>{detail}</small></span>
              {active && <span className="navlink-active-mark" />}
            </Link>
          );
        })}
      </nav>
      <Link className="sidebar-memory-card" href="/memory" onClick={onClose}>
        <span className="sidebar-memory-icon"><BrainCircuit size={18} /></span>
        <span><b>Keep the thinking.</b><small>Good work gets better when context stays.</small></span>
        <ArrowUpRight size={14} />
      </Link>
      <div className="sidebar-bottom">
        <div className="sidebar-bottom-note"><span /> All your work, in one place</div>
        <button className="signout" onClick={signOut}><LogOut size={16} /> Sign out</button>
      </div>
    </aside>
  );
}
