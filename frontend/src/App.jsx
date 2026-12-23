import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

export default function App() {
  const [token, setToken] = useState(sessionStorage.getItem("token") || "");
  const [user, setUser] = useState(JSON.parse(sessionStorage.getItem("user") || "null"));
  const [mode, setMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [tasks, setTasks] = useState([]);
  const [taskForm, setTaskForm] = useState({ title: "", description: "", dueDate: "" });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const apiFetch = async (path, options = {}) => {
    const res = await fetch(API + path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...options.headers,
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "Request failed");
    return data;
  };

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    setError("");
    apiFetch("/tasks")
      .then(setTasks)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const data = await apiFetch("/auth/" + mode, {
        method: "POST",
        body: JSON.stringify(authForm),
      });
      sessionStorage.setItem("token", data.token);
      sessionStorage.setItem("user", JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
    } catch (e) {
      setError(e.message);
    }
  };

  const logout = () => {
    sessionStorage.clear();
    setToken("");
    setUser(null);
    setTasks([]);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        const updated = await apiFetch("/tasks/" + editingId, {
          method: "PATCH",
          body: JSON.stringify(taskForm),
        });
        setTasks((prev) => prev.map((t) => (t._id === editingId ? updated : t)));
        setEditingId(null);
      } else {
        const created = await apiFetch("/tasks", {
          method: "POST",
          body: JSON.stringify(taskForm),
        });
        setTasks((prev) => [created, ...prev]);
      }
      setTaskForm({ title: "", description: "", dueDate: "" });
    } catch (e) {
      setError(e.message);
    }
  };

  const toggleComplete = async (task) => {
    setError("");
    try {
      const updated = await apiFetch("/tasks/" + task._id, {
        method: "PATCH",
        body: JSON.stringify({ ...task, isCompleted: !task.isCompleted }),
      });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? updated : t)));
    } catch (e) {
      setError(e.message);
    }
  };

  const deleteTask = async (id) => {
    setError("");
    try {
      await apiFetch("/tasks/" + id, { method: "DELETE" });
      setTasks((prev) => prev.filter((t) => t._id !== id));
    } catch (e) {
      setError(e.message);
    }
  };

  if (!token) {
    return (
      <div className="auth-wrap">
        <div className="card">
          <h2>{mode === "login" ? "Welcome back" : "Create account"}</h2>
          <p className="sub">Sign in to manage your personal tasks.</p>
          {error && <div className="err">{error}</div>}
          <form onSubmit={handleAuth}>
            {mode === "register" && (
              <input className="input" placeholder="Full name" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} required />
            )}
            <input className="input" type="email" placeholder="Email address" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} required />
            <input className="input" type="password" placeholder="Password" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} required />
            <button className="btn btn-full" type="submit">{mode === "login" ? "Sign In" : "Register"}</button>
          </form>
          <p className="sub" style={{ marginTop: 14, marginBottom: 0 }}>
            {mode === "login" ? "Don't have an account? " : "Already have an account? "}
            <button className="link-btn" onClick={() => setMode(mode === "login" ? "register" : "login")}>
              {mode === "login" ? "Register" : "Sign In"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dash">
      <div className="topbar">
        <div>
          <h2 style={{ margin: 0 }}>Task Manager</h2>
          <p className="sub" style={{ margin: 0 }}>Signed in as {user?.name || "User"}</p>
        </div>
        <button className="btn btn-ghost" onClick={logout}>Sign Out</button>
      </div>

      {error && <div className="err">{error}</div>}

      <form className="form-card" onSubmit={handleSaveTask}>
        <input className="input" placeholder="Task title" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required />
        <textarea className="input" rows="2" placeholder="Description (optional)" value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
        <input className="input" type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
        <div className="actions">
          <button className="btn" type="submit">{editingId ? "Update Task" : "Add Task"}</button>
          {editingId && (
            <button className="btn btn-ghost" type="button" onClick={() => { setEditingId(null); setTaskForm({ title: "", description: "", dueDate: "" }); }}>Cancel</button>
          )}
        </div>
      </form>

      {loading ? (
        <p className="sub">Loading tasks...</p>
      ) : tasks.length === 0 ? (
        <p className="sub">No tasks yet. Add your first task above!</p>
      ) : (
        <div className="grid">
          {tasks.map((task) => (
            <div key={task._id} className={"task" + (task.isCompleted ? " done" : "")}>
              <div>
                <h4>{task.title}</h4>
                {task.description && <p>{task.description}</p>}
                <span className="badge">{task.dueDate ? "Due: " + task.dueDate : "No due date"}</span>
              </div>
              <div className="actions">
                <button className="btn btn-ghost" onClick={() => toggleComplete(task)}>{task.isCompleted ? "Undo" : "Complete"}</button>
                <button className="btn btn-ghost" onClick={() => { setEditingId(task._id); setTaskForm({ title: task.title, description: task.description, dueDate: task.dueDate }); }}>Edit</button>
                <button className="btn btn-danger" onClick={() => deleteTask(task._id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
