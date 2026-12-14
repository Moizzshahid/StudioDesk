"use client";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {Activity,BrainCircuit,FolderKanban,LayoutDashboard,LogOut,ListTodo,Users,Layers3,ChevronDown} from "lucide-react";
import {supabase} from "@/lib/supabase";
import StudioMark from "@/components/StudioMark";
const primary=[{href:"/dashboard",label:"Overview",icon:LayoutDashboard},{href:"/projects",label:"Projects",icon:FolderKanban},{href:"/folders",label:"Folders",icon:Layers3},{href:"/tasks",label:"Tasks",icon:ListTodo}];
const studio=[{href:"/clients",label:"Clients",icon:Users},{href:"/memory",label:"Studio Memory",icon:BrainCircuit},{href:"/activity",label:"Activity",icon:Activity}];
export default function Sidebar(){
 const pathname=usePathname(),router=useRouter();
 async function signOut(){await supabase.auth.signOut();router.replace("/login")}
 const item=({href,label,icon:Icon}:{href:string;label:string;icon:React.ComponentType<{size?:number;strokeWidth?:number}>})=>{const active=pathname===href||(href!=="/dashboard"&&pathname.startsWith(href+"/"));return <Link className={active?"navlink active":"navlink"} href={href} key={href} aria-current={active?"page":undefined}><Icon size={17} strokeWidth={1.7}/><span>{label}</span>{active&&<i className="sd-nav-active"/>}</Link>};
 return <aside className="sidebar sd-sidebar"><Link className="brand sd-brand" href="/dashboard"><StudioMark className="logo"/><span>StudioDesk</span><small>WORKSPACE</small></Link>
 <div className="sd-workspace-switch"><span className="sd-workspace-avatar">S</span><span><b>My studio</b><small>Personal workspace</small></span><ChevronDown size={14}/></div>
 <div className="sd-nav-group"><small className="navlabel">WORKSPACE</small><nav>{primary.map(item)}</nav></div>
 <div className="sd-nav-group"><small className="navlabel">RELATIONSHIPS</small><nav>{studio.map(item)}</nav></div>
 <div className="sd-sidebar-bottom"><div className="sd-sidebar-note"><span><BrainCircuit size={15}/></span><div><b>Remember the details.</b><small>Your studio gets smarter with every project.</small></div></div><button className="signout sd-signout" onClick={signOut}><LogOut size={16}/><span>Sign out</span></button><div className="sd-sidebar-foot"><i/> ALL SYSTEMS NORMAL <span>v2.1</span></div></div></aside>
}