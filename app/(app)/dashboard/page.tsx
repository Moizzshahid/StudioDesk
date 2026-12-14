"use client";
import {useCallback,useEffect,useState} from "react";
import Link from "next/link";
import {Activity,AlertCircle,ArrowRight,ArrowUpRight,BrainCircuit,CalendarDays,Check,CheckCircle2,FolderKanban,Plus,Users} from "lucide-react";
import {supabase} from "@/lib/supabase";
import {getWorkspaceId} from "@/lib/workspace";
type Project={id:string;name:string;status:string;description:string|null;due_date:string|null};
type Task={id:string;title:string;status:string;due_date:string|null;priority:string|null};
type Event={id:string;summary:string;entity_type:string|null;created_at:string};
const hrefFor=(t:string|null)=>t==="project"?"/projects":t==="task"?"/tasks":t==="client"?"/clients":t==="memory"?"/memory":"/activity";
const dateShort=(v:string)=>new Date(v+"T00:00:00").toLocaleDateString("en",{month:"short",day:"numeric"});
const ago=(v:string)=>{const m=Math.max(0,Math.floor((Date.now()-new Date(v).getTime())/60000));return m<1?"Just now":m<60?m+"m ago":m<1440?Math.floor(m/60)+"h ago":Math.floor(m/1440)+"d ago"};
export default function Dashboard(){
 const [stats,setStats]=useState([0,0,0,0]),[projects,setProjects]=useState<Project[]>([]),[tasks,setTasks]=useState<Task[]>([]),[events,setEvents]=useState<Event[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const load=useCallback(async()=>{setError("");try{const w=await getWorkspaceId();const [p,t,ap,ot,c,m,a]=await Promise.all([
  supabase.from("projects").select("id,name,status,description,due_date").eq("workspace_id",w).order("created_at",{ascending:false}).limit(5),
  supabase.from("tasks").select("id,title,status,due_date,priority").eq("workspace_id",w).is("project_id",null).neq("status","done").order("due_date",{ascending:true,nullsFirst:false}).limit(5),
  supabase.from("projects").select("id",{count:"exact",head:true}).eq("workspace_id",w).neq("status","completed"),
  supabase.from("tasks").select("id",{count:"exact",head:true}).eq("workspace_id",w).is("project_id",null).neq("status","done"),
  supabase.from("clients").select("id",{count:"exact",head:true}).eq("workspace_id",w),
  supabase.from("memories").select("id",{count:"exact",head:true}).eq("workspace_id",w),
  supabase.from("activity_events").select("id,summary,entity_type,created_at").eq("workspace_id",w).order("created_at",{ascending:false}).limit(4)]);
  for(const r of [p,t,ap,ot,c,m,a])if(r.error)throw r.error;
  setProjects((p.data||[]) as Project[]);setTasks((t.data||[]) as Task[]);setEvents((a.data||[]) as Event[]);setStats([ap.count||0,ot.count||0,c.count||0,m.count||0]);
 }catch(e){setError(e instanceof Error?e.message:"Your workspace could not be loaded.")}finally{setLoading(false)}},[]);
 useEffect(()=>{void load()},[load]);
 const metrics=[{label:"Active projects",note:"Work currently in motion",value:stats[0],icon:FolderKanban,href:"/projects"},{label:"Open tasks",note:"Things moving forward",value:stats[1],icon:CheckCircle2,href:"/tasks"},{label:"Client relationships",note:"People behind the work",value:stats[2],icon:Users,href:"/clients"},{label:"Studio memories",note:"Knowledge worth keeping",value:stats[3],icon:BrainCircuit,href:"/memory"}];
 return <div className="page sd-home">
  <div className="sd-page-meta"><span>WORKSPACE / OVERVIEW</span><span>{new Intl.DateTimeFormat("en",{weekday:"long",month:"long",day:"numeric"}).format(new Date())}</span></div>
  <section className="sd-hero"><div className="sd-hero-copy"><div className="sd-eyebrow"><i/> YOUR STUDIO, IN FOCUS</div><h1>Make space for<br/><em>the work that matters.</em></h1><p>A thoughtful place to move projects forward, stay close to clients, and keep the details that make good work great.</p><div className="sd-hero-actions"><Link className="sd-primary-action" href="/projects"><Plus size={16}/> Create a project</Link><Link className="sd-text-action" href="/tasks">Review your tasks <ArrowRight size={15}/></Link></div></div><div className="sd-hero-art" aria-hidden="true"><div className="sd-art-caption">A BETTER WAY TO WORK</div><div className="sd-art-frame sd-art-back"/><div className="sd-art-frame sd-art-front"><div className="sd-art-top"><span>STUDIO / 01</span><span>EST. FOR GOOD WORK</span></div><div className="sd-art-monogram">S<span>.</span></div><div className="sd-art-bottom"><span>THOUGHTFUL BY DESIGN</span><span>↗</span></div></div><div className="sd-art-index">01 — 04</div></div></section>
  {error&&<div className="sd-error" role="alert"><AlertCircle size={16}/><span>{error}</span><button onClick={()=>{setLoading(true);void load()}}>Try again</button></div>}
  <section className="sd-metrics">{metrics.map((item,i)=>{const Icon=item.icon;return <Link className="sd-metric" href={item.href} key={item.label}><div className="sd-metric-head"><Icon size={17}/><small>0{i+1}</small></div><div className="sd-metric-value">{loading?"—":item.value}</div><b>{item.label}</b><div className="sd-metric-note">{item.note}<ArrowUpRight size={13}/></div></Link>})}</section>
  <div className="sd-section-heading"><div><small>THE STUDIO AT A GLANCE</small><h2>In good progress.</h2></div><span><i/> LIVE WORKSPACE</span></div>
  <div className="sd-work-grid">
   <section className="sd-surface sd-projects"><div className="sd-card-heading"><div><small>01 / CURRENT WORK</small><h3>Projects in motion</h3></div><Link href="/projects" aria-label="View projects"><ArrowUpRight size={17}/></Link></div>
    {projects.length?projects.map((p,i)=><Link className="sd-project-row" href={"/projects/"+p.id} key={p.id}><span className="sd-project-no">0{i+1}</span><span className="sd-project-copy"><b>{p.name}</b><small>{p.description||"A space for the work ahead."}</small></span><span className={"sd-status sd-status-"+p.status}>{p.status.replaceAll("_"," ")}</span><ArrowUpRight className="sd-row-arrow" size={15}/></Link>):<div className="sd-empty"><FolderKanban size={20}/><b>{loading?"Gathering your projects…":"A blank page. A good place to start."}</b><span>{loading?"":"Create a dedicated home for your next piece of work."}</span>{!loading&&<Link href="/projects">Start a project <ArrowRight size={14}/></Link>}</div>}
    <Link className="sd-card-footer" href="/projects">Explore all projects <ArrowRight size={14}/></Link>
   </section>
   <section className="sd-surface sd-tasks"><div className="sd-card-heading"><div><small>02 / WHAT'S NEXT</small><h3>On your list</h3></div><Link href="/tasks" aria-label="View tasks"><ArrowUpRight size={17}/></Link></div>
    {tasks.length?tasks.map(t=><div className="sd-task-row" key={t.id}><i className={"sd-priority sd-priority-"+(t.priority||"medium")}/><span className="sd-task-copy"><b>{t.title}</b><small>{t.due_date?<><CalendarDays size={12}/>{dateShort(t.due_date)}</>:"No deadline"}</small></span><span className="sd-task-status">{t.status.replaceAll("_"," ")}</span></div>):<div className="sd-empty"><Check size={20}/><b>{loading?"Checking your task list…":"Clear space to think."}</b><span>{loading?"":"No loose ends waiting in your personal task list."}</span>{!loading&&<Link href="/tasks">Open task manager <ArrowRight size={14}/></Link>}</div>}
    <Link className="sd-card-footer" href="/tasks">See your tasks <ArrowRight size={14}/></Link>
   </section>
   <section className="sd-surface sd-activity"><div className="sd-card-heading"><div><small>03 / RECENT NOTES</small><h3>Studio activity</h3></div><Link href="/activity" aria-label="View activity"><ArrowUpRight size={17}/></Link></div>
    {events.length?events.map(e=><Link className="sd-activity-row" href={hrefFor(e.entity_type)} key={e.id}><span><Activity size={14}/></span><div><b>{e.summary}</b><small>{ago(e.created_at)}</small></div><ArrowUpRight size={14}/></Link>):<div className="sd-empty"><Activity size={20}/><b>{loading?"Loading studio history…":"The story starts with the work."}</b><span>{loading?"":"Project and task updates will appear here."}</span></div>}
   </section>
   <Link className="sd-memory-feature" href="/memory"><div className="sd-memory-top"><span>04 / THE STUDIO MEMORY</span><BrainCircuit size={18}/></div><div className="sd-memory-glyph"><i/><i/><i/></div><div className="sd-memory-copy"><small>GOOD WORK REMEMBERS.</small><h3>Keep the thinking<br/>behind the making.</h3><p>Preferences, decisions and the little details that make every next project feel more considered.</p><b>Explore Studio Memory <ArrowUpRight size={15}/></b></div></Link>
  </div><footer className="sd-home-footer"><span>STUDIODESK</span><span>Made for the people behind the work.</span><span>KEEP GOOD WORK MOVING</span></footer>
 </div>
}
