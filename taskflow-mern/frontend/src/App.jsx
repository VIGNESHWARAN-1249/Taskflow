import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownUp, CalendarDays, Check, CheckCircle2, Circle,
  ClipboardList, Clock3, Filter, LogOut, Plus, Search, Sparkles,
  Target, Trash2, X, Pencil, ListTodo
} from "lucide-react";
import api from "./api";

const emptyForm = { title: "", description: "", status: "Pending", priority: "Medium", dueDate: "" };

function App() {
  const [token, setToken] = useState(() => localStorage.getItem("taskflow_token") || "");
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const logout = () => {
    localStorage.removeItem("taskflow_token");
    setToken(""); setUser(null); setTasks([]); setError("");
  };

  const loadTasks = async () => {
    setLoading(true); setError("");
    try {
      const { data } = await api.get("/tasks");
      setTasks(data.tasks || []);
    } catch (err) {
      if (err.response?.status === 401) logout();
      else setError(err.response?.data?.message || "Could not load tasks. Check your connection.");
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (!token) return;
    let active = true;
    (async () => {
      try {
        const { data } = await api.get("/auth/me");
        if (!active) return;
        setUser(data.user);
        await loadTasks();
      } catch (err) {
        if (active) {
          if (err.response?.status === 401) logout();
          else setError(err.response?.data?.message || "Unable to verify your session.");
        }
      }
    })();
    return () => { active = false; };
  }, [token]);

  const visibleTasks = useMemo(() => tasks.filter((task) => {
    const matchesQuery = `${task.title} ${task.description}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery &&
      (statusFilter === "All" || task.status === statusFilter) &&
      (priorityFilter === "All" || task.priority === priorityFilter);
  }), [tasks, query, statusFilter, priorityFilter]);

  const stats = useMemo(() => ({
    total: tasks.length,
    pending: tasks.filter(t => t.status === "Pending").length,
    progress: tasks.filter(t => t.status === "In Progress").length,
    completed: tasks.filter(t => t.status === "Completed").length
  }), [tasks]);

  const submitAuth = async (event) => {
    event.preventDefault(); setError(""); setSaving(true);
    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const { data } = await api.post(endpoint, authForm);
      localStorage.setItem("taskflow_token", data.token);
      setUser(data.user); setToken(data.token); setAuthForm({ name: "", email: "", password: "" });
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed. Please try again.");
    } finally { setSaving(false); }
  };

  const openCreate = () => { setEditing(null); setForm(emptyForm); setError(""); setModalOpen(true); };
  const openEdit = (task) => {
    setEditing(task);
    setForm({
      title: task.title || "", description: task.description || "",
      status: task.status || "Pending", priority: task.priority || "Medium",
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : ""
    });
    setError(""); setModalOpen(true);
  };

  const saveTask = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const payload = { ...form, dueDate: form.dueDate || null };
      if (editing) {
        const { data } = await api.patch(`/tasks/${editing._id}`, payload);
        setTasks(current => current.map(t => t._id === editing._id ? data.task : t));
      } else {
        const { data } = await api.post("/tasks", payload);
        setTasks(current => [data.task, ...current]);
      }
      setModalOpen(false); setEditing(null); setForm(emptyForm);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save task.");
    } finally { setSaving(false); }
  };

  const updateStatus = async (task, status) => {
    try {
      const { data } = await api.patch(`/tasks/${task._id}`, { status });
      setTasks(current => current.map(t => t._id === task._id ? data.task : t));
    } catch (err) { setError(err.response?.data?.message || "Could not update task."); }
  };

  const deleteTask = async (task) => {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/tasks/${task._id}`);
      setTasks(current => current.filter(t => t._id !== task._id));
    } catch (err) { setError(err.response?.data?.message || "Could not delete task."); }
  };

  if (!token || !user) {
    return (
      <main className="auth-page">
        <div className="auth-glow glow-one" /><div className="auth-glow glow-two" />
        <section className="auth-card">
          <div className="brand"><span className="brand-icon"><ListTodo size={22}/></span><span>TaskFlow</span></div>
          <div className="auth-heading"><span className="eyebrow">YOUR PERSONAL WORKSPACE</span><h1>{authMode === "login" ? "Welcome back." : "Create your account."}</h1><p>{authMode === "login" ? "Sign in to pick up where you left off." : "A clearer day starts with a simple plan."}</p></div>
          {error && <div className="alert">{error}</div>}
          <form onSubmit={submitAuth} className="auth-form">
            {authMode === "register" && <label>Full name<input required minLength="2" maxLength="60" placeholder="Your name" value={authForm.name} onChange={e => setAuthForm({...authForm, name:e.target.value})}/></label>}
            <label>Email address<input required type="email" placeholder="you@example.com" value={authForm.email} onChange={e => setAuthForm({...authForm, email:e.target.value})}/></label>
            <label>Password<input required minLength="8" type="password" placeholder="At least 8 characters" value={authForm.password} onChange={e => setAuthForm({...authForm, password:e.target.value})}/></label>
            <button className="primary-btn full-btn" disabled={saving}>{saving ? "Please wait..." : authMode === "login" ? "Sign in" : "Create account"} <span>→</span></button>
          </form>
          <p className="switch-auth">{authMode === "login" ? "New to TaskFlow?" : "Already have an account?"} <button onClick={() => {setAuthMode(authMode === "login" ? "register" : "login");setError("");}}>{authMode === "login" ? "Create an account" : "Sign in"}</button></p>
        </section>
        <div className="auth-foot">FOCUS ON WHAT MATTERS <span>•</span> ONE TASK AT A TIME</div>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-icon"><ListTodo size={22}/></span><span>TaskFlow</span></div>
        <div className="side-label">WORKSPACE</div>
        <div className="side-link active"><ClipboardList size={18}/> My Tasks <span className="side-count">{stats.total}</span></div>
        
        <div className="sidebar-bottom">
          <div className="profile-mini"><div className="avatar">{user.name?.charAt(0).toUpperCase()}</div><div className="profile-text"><strong>{user.name}</strong><small>{user.email}</small></div></div>
          <button className="logout-btn" onClick={logout}><LogOut size={17}/> Sign out</button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>My Tasks</strong></div><div className="topbar-right"><span className="online-dot"/> Personal workspace <div className="avatar small">{user.name?.charAt(0).toUpperCase()}</div></div></header>
        <div className="content">
          <section className="welcome-row"><div><span className="eyebrow"><Sparkles size={13}/> YOUR PRODUCTIVITY SPACE</span><h1>Good to see you, {user.name.split(" ")[0]}.</h1><p>Here's what's happening with your tasks today.</p></div><button className="primary-btn" onClick={openCreate}><Plus size={18}/> New task</button></section>

          {error && <div className="alert dashboard-alert">{error}<button onClick={() => setError("")}><X size={16}/></button></div>}

          <section className="stats-grid">
            <StatCard label="Total tasks" value={stats.total} icon={<ClipboardList/>} tone="violet"/>
            <StatCard label="To do" value={stats.pending} icon={<Circle/>} tone="blue"/>
            <StatCard label="In progress" value={stats.progress} icon={<Activity/>} tone="orange"/>
            <StatCard label="Completed" value={stats.completed} icon={<CheckCircle2/>} tone="green"/>
          </section>

          <section className="tasks-section">
            <div className="section-heading"><div><h2>Your tasks</h2><p>Keep your priorities clear and your momentum going.</p></div><span className="task-total">{visibleTasks.length} tasks</span></div>
            <div className="toolbar">
              <div className="search-box"><Search size={17}/><input placeholder="Search tasks..." value={query} onChange={e => setQuery(e.target.value)}/>{query && <button onClick={() => setQuery("")}><X size={14}/></button>}</div>
              <div className="filter-control"><Filter size={16}/><select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option>All</option><option>Pending</option><option>In Progress</option><option>Completed</option></select></div>
              <div className="filter-control"><ArrowDownUp size={16}/><select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}><option>All</option><option>High</option><option>Medium</option><option>Low</option></select></div>
            </div>
            {loading ? <div className="empty-state"><div className="loader"/>Loading your tasks...</div> :
              visibleTasks.length === 0 ? <div className="empty-state"><div className="empty-icon"><CheckCircle2 size={26}/></div><h3>{tasks.length ? "No matching tasks" : "A fresh start."}</h3><p>{tasks.length ? "Try changing your search or filters." : "Add your first task and make today count."}</p>{!tasks.length && <button className="primary-btn" onClick={openCreate}><Plus size={17}/> Create your first task</button>}</div> :
              <div className="task-list">{visibleTasks.map(task => <TaskCard key={task._id} task={task} onEdit={openEdit} onDelete={deleteTask} onStatus={updateStatus}/>)}</div>
            }
          </section>
          <footer className="footer-note">Made for focused work <span>✦</span> Keep moving forward.</footer>
        </div>
      </main>

      {modalOpen && <div className="modal-backdrop" onMouseDown={e => {if(e.target === e.currentTarget)setModalOpen(false);}}>
        <form className="task-modal" onSubmit={saveTask}>
          <div className="modal-head"><div><span className="eyebrow">{editing ? "UPDATE DETAILS" : "MAKE IT HAPPEN"}</span><h2>{editing ? "Edit task" : "Create a task"}</h2></div><button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X size={19}/></button></div>
          <label>Task title<input required maxLength="120" autoFocus placeholder="e.g. Finish project documentation" value={form.title} onChange={e => setForm({...form,title:e.target.value})}/></label>
          <label>Description <span className="optional">OPTIONAL</span><textarea maxLength="1000" rows="3" placeholder="Add a few details..." value={form.description} onChange={e => setForm({...form,description:e.target.value})}/></label>
          <div className="form-row"><label>Status<select value={form.status} onChange={e => setForm({...form,status:e.target.value})}><option>Pending</option><option>In Progress</option><option>Completed</option></select></label><label>Priority<select value={form.priority} onChange={e => setForm({...form,priority:e.target.value})}><option>Low</option><option>Medium</option><option>High</option></select></label></div>
          <label>Due date <span className="optional">OPTIONAL</span><input type="date" value={form.dueDate} onChange={e => setForm({...form,dueDate:e.target.value})}/></label>
          {error && <div className="alert">{error}</div>}
          <div className="modal-actions"><button type="button" className="secondary-btn" onClick={() => setModalOpen(false)}>Cancel</button><button className="primary-btn" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Create task"}</button></div>
        </form>
      </div>}
    </div>
  );
}

function StatCard({label,value,icon,tone}) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div><span>{label}</span><strong>{value}</strong></div></div>;
}

function TaskCard({task,onEdit,onDelete,onStatus}) {
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "Completed";
  return <article className="task-card">
    <button className={`complete-toggle ${task.status === "Completed" ? "is-complete" : ""}`} title="Mark completed" onClick={() => onStatus(task, task.status === "Completed" ? "Pending" : "Completed")}>{task.status === "Completed" ? <Check size={16}/> : <span/>}</button>
    <div className="task-main"><div className="task-title-row"><h3 className={task.status === "Completed" ? "done" : ""}>{task.title}</h3><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span></div>{task.description && <p className="task-description">{task.description}</p>}<div className="task-meta"><span className={`status-pill ${task.status.toLowerCase().replace(" ","-")}`}>{task.status}</span>{task.dueDate && <span className={isOverdue ? "due-date overdue" : "due-date"}><CalendarDays size={13}/>{new Date(task.dueDate).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}{isOverdue ? " · Overdue" : ""}</span>}</div></div>
    <div className="task-actions"><button className="icon-btn" title="Edit task" onClick={() => onEdit(task)}><Pencil size={16}/></button><button className="icon-btn delete-btn" title="Delete task" onClick={() => onDelete(task)}><Trash2 size={16}/></button><select aria-label="Change task status" value={task.status} onChange={e => onStatus(task,e.target.value)}><option>Pending</option><option>In Progress</option><option>Completed</option></select></div>
  </article>;
}

export default App;
