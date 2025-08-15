import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import jwtDecode from "jwt-decode";
import "./app.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

function useAuth() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const user = useMemo(() => {
    try {
      return token ? jwtDecode(token) : null;
    } catch {
      return null;
    }
  }, [token]);

  const login = async (email, password) => {
    const { data } = await axios.post(`${API}/api/auth/login`, { email, password });
    localStorage.setItem("token", data.token);
    setToken(data.token);
  };

  const register = async (name, email, password) => {
    const { data } = await axios.post(`${API}/api/auth/register`, { name, email, password });
    localStorage.setItem("token", data.token);
    setToken(data.token);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
  };

  const authHeader = () => (token ? { Authorization: `Bearer ${token}` } : {});

  return { token, user, login, register, logout, authHeader };
}

function Login({ onLogin, onRegister }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="container">
      <div className="card">
        <h2>{isRegister ? "Create account" : "Welcome back"}</h2>
        {isRegister && (
          <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        )}
        <div className="row">
          <input className="col" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="col" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="row">
          {isRegister ? (
            <button onClick={() => onRegister(name, email, password)}>Register</button>
          ) : (
            <button onClick={() => onLogin(email, password)}>Login</button>
          )}
          <button onClick={() => setIsRegister(!isRegister)}>
            {isRegister ? "Have an account? Sign in" : "New here? Create account"}
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskForm({ onCreate }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("todo");
  const [dueDate, setDueDate] = useState("");

  const submit = () => {
    if (!title.trim()) return;
    onCreate({ title, description, status, dueDate: dueDate || null });
    setTitle(""); setDescription(""); setStatus("todo"); setDueDate("");
  };

  return (
    <div className="card">
      <h3>Create Task</h3>
      <div className="row">
        <input className="col" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <select className="col" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="todo">To do</option>
          <option value="in-progress">In progress</option>
          <option value="done">Done</option>
        </select>
        <input className="col" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        <button onClick={submit}>Add</button>
      </div>
      <textarea rows="3" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
    </div>
  );
}

function TaskCard({ task, onUpdate, onDelete }) {
  return (
    <div className="task">
      <div className="header">
        <strong>{task.title}</strong>
        <span className="badge">{new Date(task.updatedAt).toLocaleString()}</span>
      </div>
      <p>{task.description}</p>
      <div className="row">
        <select value={task.status} onChange={(e) => onUpdate(task._id, { status: e.target.value })}>
          <option value="todo">To do</option>
          <option value="in-progress">In progress</option>
          <option value="done">Done</option>
        </select>
        <button onClick={() => onDelete(task._id)}>Delete</button>
      </div>
    </div>
  );
}

export default function App() {
  const { token, user, login, register, logout, authHeader } = useAuth();
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    if (!token) return;
    const fetchTasks = async () => {
      const { data } = await axios.get(`${API}/api/tasks`, { headers: authHeader() });
      setTasks(data);
    };
    fetchTasks();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const socket = io(API, { transports: ["websocket"] });
    socket.on("task:created", (t) => setTasks((prev) => [t, ...prev]));
    socket.on("task:updated", (t) => setTasks((prev) => prev.map((x) => (x._id === t._id ? t : x))));
    socket.on("task:deleted", ({ id }) => setTasks((prev) => prev.filter((x) => x._id !== id)));
    return () => socket.disconnect();
  }, [token]);

  const createTask = async (payload) => {
    const { data } = await axios.post(`${API}/api/tasks`, payload, { headers: authHeader() });
    // optimistic handled by socket event; keep as fallback for latency
    setTasks((prev) => [data, ...prev]);
  };

  const updateTask = async (id, payload) => {
    const { data } = await axios.put(`${API}/api/tasks/${id}`, payload, { headers: authHeader() });
    setTasks((prev) => prev.map((t) => (t._id === id ? data : t)));
  };

  const deleteTask = async (id) => {
    await axios.delete(`${API}/api/tasks/${id}`, { headers: authHeader() });
    setTasks((prev) => prev.filter((t) => t._id !== id));
  };

  if (!token) {
    return <Login onLogin={login} onRegister={register} />;
  }

  const grouped = {
    todo: tasks.filter((t) => t.status === "todo"),
    progress: tasks.filter((t) => t.status === "in-progress"),
    done: tasks.filter((t) => t.status === "done"),
  };

  return (
    <div className="container">
      <div className="card">
        <div className="header">
          <h2>👋 Hello {user?.name || ""}</h2>
          <div className="row">
            <button onClick={logout}>Logout</button>
          </div>
        </div>
        <p>Simple collaborative task manager (MERN + JWT + Socket.io)</p>
        <p className="badge">API: {API}</p>
      </div>

      <TaskForm onCreate={createTask} />

      <div className="row">
        <div className="col card">
          <h3>📝 To do</h3>
          {grouped.todo.map((t) => (
            <TaskCard key={t._id} task={t} onUpdate={updateTask} onDelete={deleteTask} />
          ))}
        </div>
        <div className="col card">
          <h3>🚧 In progress</h3>
          {grouped.progress.map((t) => (
            <TaskCard key={t._id} task={t} onUpdate={updateTask} onDelete={deleteTask} />
          ))}
        </div>
        <div className="col card">
          <h3>✅ Done</h3>
          {grouped.done.map((t) => (
            <TaskCard key={t._id} task={t} onUpdate={updateTask} onDelete={deleteTask} />
          ))}
        </div>
      </div>
      <div className="card">
        <h4>Environment</h4>
        <p>Create <code>server/.env</code> from <code>.env.example</code>. Optionally set <code>VITE_API_URL</code> for the client.</p>
      </div>
    </div>
  );
}
