"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Task = {
  id: string;
  title: string;
  category: TaskCategory;
  status: "open" | "completed" | "snoozed";
  dueAt: string | null;
  importance: number | null;
  effort: "small" | "medium" | "large" | null;
  isPinned: boolean;
  priorityLabel: "high" | "medium" | "low";
};

type DailyStats = { completedToday: number; overdueCount: number };
type CategoryPoint = { category: string; open: number; completed: number; snoozed: number; total: number };
type DayPoint = { day: string; completedCount: number };
type TaskCategory = "general" | "work" | "personal" | "health" | "school" | "errands";
type AppTab = "quickCapture" | "tasks" | "insights";
type PriorityLevel = "low" | "medium" | "high";

const categories: TaskCategory[] = ["work", "personal", "health", "school", "errands"];
const categoryLabels: Record<TaskCategory, string> = {
  general: "General",
  work: "Work",
  personal: "Personal",
  health: "Health",
  school: "School",
  errands: "Errands"
};

export default function Home() {
  const [activeTab, setActiveTab] = useState<AppTab>("quickCapture");
  const [view, setView] = useState<"today" | "all">("today");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<TaskCategory>("work");
  const [priorityLevel, setPriorityLevel] = useState<PriorityLevel>("medium");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<DailyStats>({ completedToday: 0, overdueCount: 0 });
  const [byCategory, setByCategory] = useState<CategoryPoint[]>([]);
  const [byDay, setByDay] = useState<DayPoint[]>([]);

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("theme");
    const nextTheme = storedTheme === "dark" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  }, []);

  async function refresh() {
    const [tasksRes, statsRes, categoryRes, dayRes] = await Promise.all([
      fetch(`/api/tasks?view=${view}`),
      fetch("/api/stats/daily"),
      fetch("/api/stats/by-category"),
      fetch("/api/stats/by-day?days=14")
    ]);
    const tasksData = await tasksRes.json();
    const statsData = await statsRes.json();
    const categoryData = await categoryRes.json();
    const dayData = await dayRes.json();
    setTasks(tasksData.tasks ?? []);
    setStats(statsData);
    setByCategory(categoryData.points ?? []);
    setByDay(dayData.points ?? []);
  }

  useEffect(() => {
    void refresh();
  }, [view]);

  async function createTask() {
    if (!title.trim()) return;
    const importance = priorityLevel === "high" ? 5 : priorityLevel === "medium" ? 3 : 1;
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, category, importance })
    });
    setTitle("");
    await refresh();
  }

  async function completeTask(id: string) {
    await fetch(`/api/tasks/${id}/complete`, { method: "POST" });
    await refresh();
  }

  async function snoozeTask(id: string) {
    const snoozedUntil = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    await fetch(`/api/tasks/${id}/snooze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ snoozedUntil })
    });
    await refresh();
  }

  async function overridePriority(id: string, manualPriority: "high" | "medium" | "low" | null) {
    await fetch(`/api/tasks/${id}/override-priority`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ manualPriority })
    });
    await refresh();
  }

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    window.localStorage.setItem("theme", nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  }

  const taskCountLabel = useMemo(() => `${tasks.length} tasks in ${view} view`, [tasks.length, view]);

  return (
    <main>
      <div className="row space-between">
        <div>
          <h1>Smart To-Do</h1>
          <p className="subheader">Hi there</p>
        </div>
        <button className="secondary" onClick={toggleTheme}>
          {theme === "light" ? "Switch to Dark" : "Switch to Light"}
        </button>
      </div>

      <div className="panel row">
        <button
          className={`secondary ${activeTab === "quickCapture" ? "active" : ""}`}
          onClick={() => setActiveTab("quickCapture")}
          type="button"
        >
          Quick Capture
        </button>
        <button
          className={`secondary ${activeTab === "tasks" ? "active" : ""}`}
          onClick={() => setActiveTab("tasks")}
          type="button"
        >
          Tasks
        </button>
        <button
          className={`secondary ${activeTab === "insights" ? "active" : ""}`}
          onClick={() => setActiveTab("insights")}
          type="button"
        >
          Insights
        </button>
      </div>

      {activeTab === "quickCapture" && (
        <div className="panel">
          <h2>Quick Capture</h2>
          <div className="row">
            <input
              value={title}
              placeholder="Task title"
              onChange={(e) => setTitle(e.target.value)}
              style={{ minWidth: 240 }}
            />
            <button onClick={createTask}>Add Task</button>
          </div>
          <div className="spectrum-group">
            <span className="spectrum-label">Category</span>
            <div className="row">
              {categories.map((value) => (
                <button
                  key={value}
                  className={`secondary spectrum-option ${category === value ? "selected" : ""}`}
                  onClick={() => setCategory(value)}
                  type="button"
                >
                  {categoryLabels[value]}
                </button>
              ))}
            </div>
          </div>
          <div className="spectrum-group">
            <span className="spectrum-label">Priority</span>
            <div className="row">
              {(["low", "medium", "high"] as PriorityLevel[]).map((level) => (
                <button
                  key={level}
                  className={`secondary spectrum-option ${priorityLevel === level ? "selected" : ""}`}
                  onClick={() => setPriorityLevel(level)}
                  type="button"
                >
                  {level[0].toUpperCase() + level.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "insights" && (
        <>
          <div className="panel row">
            <strong>Daily Progress</strong>
            <span className="stats-chip">Completed today: {stats.completedToday}</span>
            <span className="stats-chip">Overdue: {stats.overdueCount}</span>
            <span className="stats-chip">{taskCountLabel}</span>
          </div>
          <div className="grid">
            <div className="panel">
              <h3>Progress by Category</h3>
              <div className="chart-wrap">
                <ResponsiveContainer>
                  <BarChart data={byCategory}>
                    <CartesianGrid strokeDasharray="4 4" />
                    <XAxis dataKey="category" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="completed" fill="#8dd3c7" />
                    <Bar dataKey="open" fill="#bebada" />
                    <Bar dataKey="snoozed" fill="#fdb462" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="panel">
              <h3>Daily Completion Trend</h3>
              <div className="chart-wrap">
                <ResponsiveContainer>
                  <BarChart data={byDay}>
                    <CartesianGrid strokeDasharray="4 4" />
                    <XAxis dataKey="day" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="completedCount" fill="#80b1d3" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === "tasks" && (
        <div className="panel">
          <div className="row">
            <h2 style={{ marginRight: 8 }}>Tasks</h2>
            <button className={`secondary ${view === "today" ? "active" : ""}`} onClick={() => setView("today")}>
              Today
            </button>
            <button className={`secondary ${view === "all" ? "active" : ""}`} onClick={() => setView("all")}>
              All
            </button>
          </div>
          <ul>
            {tasks.map((task) => (
              <li key={task.id} className="task-item">
                <div className="row space-between">
                  <div>
                    <div className="row">
                      <strong>{task.title}</strong>
                      <span className="category-badge">{categoryLabels[task.category] ?? task.category}</span>
                    </div>
                    <div className="task-meta">
                      Priority: {task.priorityLabel}
                      {task.isPinned ? " | Pinned" : ""}
                    </div>
                  </div>
                  <div className="row">
                    <button className="secondary" onClick={() => completeTask(task.id)}>
                      Complete
                    </button>
                    <button className="secondary" onClick={() => snoozeTask(task.id)}>
                      Snooze 2h
                    </button>
                    <button className="secondary" onClick={() => overridePriority(task.id, "high")}>
                      Mark High
                    </button>
                    <button className="secondary" onClick={() => overridePriority(task.id, null)}>
                      Clear Override
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
