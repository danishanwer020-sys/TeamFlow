
import { useState, useEffect, useRef } from "react";
import "./App.css";
import { supabase } from "./supabase";
import {
  getProjects,
  addProject,
  updateProject,
  deleteProject,
  migrateProjects,
  getTasks,
  addTask,
  updateTask,
  removeTask,
  getMembers,
  addMember,
  removeMember
} from "./database";;
function App({ user }) {
    const userName =
  user?.user_metadata?.full_name ||
  user?.email?.split("@")[0] ||
  "User";
  // Logout User
async function handleLogout() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert(error.message);
  }
}
  // Tasks (cloud only)
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState("");
  const [taskSaving, setTaskSaving] = useState(false);
  const taskLock = useRef(false);
  useEffect(() => {
    let active = true;
    getTasks(user.id).then(data => {
      if (active) setTasks(data);
    }).catch(err => {
      if (active) setTasksError(err.message);
    }).finally(() => {
      if (active) setTasksLoading(false);
    });
    return () => { active = false; };
  }, [user.id]);

  async function runTaskWrite(action) {
    if (tasksLoading || tasksError || taskLock.current) return false;
    taskLock.current = true;
    setTaskSaving(true);
    try {
      await action();
      return true;
    } catch (err) {
      alert("Task operation failed: " + err.message);
      return false;
    } finally {
      taskLock.current = false;
      setTaskSaving(false);
    }
  }

  async function changeTask(id, transform) {
    return runTaskWrite(async () => {
      const task = tasks.find(item => item.id === id);
      if (!task) throw new Error("Task not found");
      const saved = await updateTask(user.id, id, transform(task));
      setTasks(prev => prev.map(item => item.id === id ? saved : item));
    });
  }

  // Team Members
  const [members, setMembers] = useState([]);
const [membersLoading, setMembersLoading] = useState(true);

useEffect(() => {
  let active = true;

  async function loadMembers() {
    try {
      const data = await getMembers(user.id);

      if (active) {
        setMembers(data);
      }
    } catch (err) {
      if (active) {
        console.error(err);
        alert("Failed to load members: " + err.message);
      }
    } finally {
      if (active) {
        setMembersLoading(false);
      }
    }
  }

  loadMembers();

  return () => {
    active = false;
  };
}, [user.id]);

  // Projects
  const [projects, setProjects] = useState([]);
const [projectsLoading, setProjectsLoading] = useState(true);
const [projectsError, setProjectsError] = useState("");

// Fetch projects from Supabase
useEffect(() => {
  let active = true;

  async function loadProjects() {
    setProjectsLoading(true);
    setProjectsError("");

    try {
      const data = await getProjects(user.id);

      if (active) {
        setProjects(data);
      }
    } catch (err) {
      if (active) {
        setProjectsError(err.message);
        console.error("Error loading projects:", err);
      }
    } finally {
      if (active) {
        setProjectsLoading(false);
      }
    }
  }

  loadProjects();

  return () => {
    active = false;
  };
}, [user.id]);

  // Page
  const [page, setPage] = useState("Dashboard");

  // Settings (stored only in this browser)
  const [displayName, setDisplayName] = useState(userName);

const [profileInput, setProfileInput] = useState(userName);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("teamflow_theme") === "dark");
  const [deadlineReminders, setDeadlineReminders] = useState(() => localStorage.getItem("teamflow_reminders") !== "false");
  const [settingsMessage, setSettingsMessage] = useState("");

  useEffect(() => { localStorage.setItem("teamflow_display_name", displayName); }, [displayName]);
  useEffect(() => { localStorage.setItem("teamflow_theme", darkMode ? "dark" : "light"); }, [darkMode]);
  useEffect(() => { localStorage.setItem("teamflow_reminders", String(deadlineReminders)); }, [deadlineReminders]);

  async function saveProfile(e) {
  e.preventDefault();

  const value = profileInput.trim();

  if (!value) {
    setSettingsMessage("Please enter a display name.");
    return;
  }

  try {
    const { error } = await supabase.auth.updateUser({
      data: {
        full_name: value
      }
    });

    if (error) throw error;

    setDisplayName(value);
    setSettingsMessage("Profile saved successfully.");

  } catch (err) {
    setSettingsMessage("Failed to update profile: " + err.message);
  }
}

  async function exportBackup() {
  try {
    const [cloudTasks, cloudProjects, cloudMembers] =
      await Promise.all([
        getTasks(user.id),
        getProjects(user.id),
        getMembers(user.id)
      ]);

    const backup = {
      app: "TeamFlow",
      version: 2,
      ownerId: user.id,
      exportedAt: new Date().toISOString(),
      tasks: cloudTasks,
      projects: cloudProjects,
      members: cloudMembers
    };

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "teamflow-cloud-backup.json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    setSettingsMessage("Cloud backup downloaded successfully!");

  } catch (err) {
    setSettingsMessage("Backup failed: " + err.message);
  }
}

  async function importBackup(e) {
  const file = e.target.files?.[0];
  e.target.value = "";

  if (!file) return;

  try {
    const backup = JSON.parse(await file.text());

    if (
      backup.app !== "TeamFlow" ||
      backup.version !== 2 ||
      backup.ownerId !== user.id ||
      !Array.isArray(backup.tasks) ||
      !Array.isArray(backup.projects) ||
      !Array.isArray(backup.members)
    ) {
      throw new Error("Invalid backup or different account.");
    }

    const confirmed = window.confirm(
      "Restore backup? This will replace your current workspace data."
    );

    if (!confirmed) return;

    if (window.prompt("Type RESTORE to confirm") !== "RESTORE") {
      return;
    }

    const { error } = await supabase.rpc(
      "replace_workspace",
      {
        p_data: {
          tasks: backup.tasks,
          projects: backup.projects,
          members: backup.members
        }
      }
    );

    if (error) throw error;

    alert("Backup restored successfully!");

    window.location.reload();

  } catch (err) {
    setSettingsMessage("Restore failed: " + err.message);
  }
}

 async function resetAllData() {
  const confirmed = window.confirm(
    "Warning! This will permanently delete all your workspace data."
  );

  if (!confirmed) return;

  if (window.prompt("Type RESET to confirm") !== "RESET") {
    setSettingsMessage("Reset cancelled.");
    return;
  }

  try {
    const { error } = await supabase.rpc(
      "replace_workspace",
      {
        p_data: {
          tasks: [],
          projects: [],
          members: []
        }
      }
    );

    if (error) throw error;

    alert("All workspace data cleared successfully!");

    window.location.reload();

  } catch (err) {
    setSettingsMessage("Reset failed: " + err.message);
  }
}

  // Project States
  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");
  const [editingProjectId, setEditingProjectId] = useState(null);

  // Task States
  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState("Medium");
  const [taskLabel, setTaskLabel] = useState("Feature");
  const [taskAssignee, setTaskAssignee] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [editingTaskId, setEditingTaskId] = useState(null);

  // Search, Filter and Sort
  const [searchTerm, setSearchTerm] = useState("");
  const [taskFilter, setTaskFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [labelFilter, setLabelFilter] = useState("All");
  const [sortOption, setSortOption] = useState("Due Date");

  // Comments
  const [commentText, setCommentText] = useState("");
  const [activeCommentTaskId, setActiveCommentTaskId] = useState(null);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editCommentText, setEditCommentText] = useState("");

  // Activity History
  const [activeActivityTaskId, setActiveActivityTaskId] = useState(null);

  // Subtask panel and input states
  const [activeSubtaskTaskId, setActiveSubtaskTaskId] = useState(null);
  const [subtaskText, setSubtaskText] = useState("");
  const [editingSubtaskId, setEditingSubtaskId] = useState(null);
  const [editingSubtaskText, setEditingSubtaskText] = useState("");

  // Team Member Inputs
  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");

 

  // Create Activity Entry
  function createActivity(message) {
    return {
      id: crypto.randomUUID(),
      message,
      date: new Date().toLocaleString()
    };
  }



  // Add or Update Project
  async function handleSubmit(e) {
  e.preventDefault();

  if (!projectName.trim()) {
    alert("Please enter a project name");
    return;
  }

  if (projectsLoading) {
    alert("Please wait until projects are loaded.");
    return;
  }

  try {
    if (editingProjectId !== null) {

      // Update project in Supabase
      const updatedProject = await updateProject(
        user.id,
        editingProjectId,
        projectName.trim(),
        description.trim()
      );

      setProjects((prev) =>
        prev.map((project) =>
          project.id === editingProjectId
            ? updatedProject
            : project
        )
      );

      setEditingProjectId(null);

    } else {

      // Add new project to Supabase
      const newProject = await addProject(
        user.id,
        projectName.trim(),
        description.trim()
      );

      setProjects((prev) => [newProject, ...prev]);
    }

    // Clear form after successful saving
    setProjectName("");
    setDescription("");

  } catch (err) {
    console.error("Project saving error:", err);
    alert("Failed to save project: " + err.message);
  }
}
  // Edit Project
  function handleEdit(project) {
    setEditingProjectId(project.id);
    setProjectName(project.name);
    setDescription(project.description || "");
    setPage("My Projects");
  }

  // Delete Project
 async function handleDelete(id) {
  if (!window.confirm("Are you sure you want to delete this project?")) {
    return;
  }

  try {
    // Delete project from Supabase
    await deleteProject(user.id, id);

    // Remove project from React state
    setProjects((prev) =>
      prev.filter((project) => project.id !== id)
    );

    if (editingProjectId === id) {
      cancelEdit();
    }

  } catch (err) {
    console.error("Project deletion error:", err);
    alert("Failed to delete project: " + err.message);
  }
}

function cancelEdit() {
  setEditingProjectId(null);
  setProjectName("");
  setDescription("");
}
  // Add Task
  async function handleAddTask(e) {
    e.preventDefault();
    if (!taskTitle.trim()) return alert("Please enter a task name");
    const ok = await runTaskWrite(async () => {
      const saved = await addTask(user.id, {
        title: taskTitle.trim(), priority: taskPriority, label: taskLabel,
        assignee: taskAssignee, dueDate: taskDueDate, completed: false,
        comments: [], subtasks: [], activity: [createActivity("Task was created")]
      });
      setTasks(prev => [saved, ...prev]);
    });
    if (ok) resetTaskForm();
  }

  function resetTaskForm() {
    setTaskTitle(""); setTaskPriority("Medium"); setTaskLabel("Feature");
    setTaskAssignee(""); setTaskDueDate(""); setEditingTaskId(null);
  }

  function handleEditTask(task) {
    setEditingTaskId(task.id); setTaskTitle(task.title);
    setTaskPriority(task.priority || "Medium"); setTaskLabel(task.label || "Feature");
    setTaskAssignee(task.assignee || ""); setTaskDueDate(task.dueDate || "");
  }

  async function handleUpdateTask(e) {
    e.preventDefault();
    if (!taskTitle.trim()) return alert("Please enter a task name");
    const ok = await changeTask(editingTaskId, task => ({
      ...task, title: taskTitle.trim(), priority: taskPriority, label: taskLabel,
      assignee: taskAssignee, dueDate: taskDueDate,
      activity: [...(task.activity || []), createActivity("Task details were updated")]
    }));
    if (ok) resetTaskForm();
  }

  function toggleTask(id) {
    return changeTask(id, task => ({ ...task, completed: !task.completed,
      activity: [...(task.activity || []), createActivity(task.completed ? "Task was reopened" : "Task was completed")]
    }));
  }

  async function deleteTask(id) {
    if (!window.confirm("Delete this task?")) return;
    const ok = await runTaskWrite(async () => {
      await removeTask(user.id, id);
      setTasks(prev => prev.filter(task => task.id !== id));
    });
    if (ok && editingTaskId === id) resetTaskForm();
  }

  async function handleAddSubtask(taskId) {
    const title = subtaskText.trim();
    if (!title) return;
    const ok = await changeTask(taskId, task => ({ ...task,
      subtasks: [...(task.subtasks || []), {id: crypto.randomUUID(), title, completed: false}],
      activity: [...(task.activity || []), createActivity(`Subtask added: ${title}`)]
    }));
    if (ok) setSubtaskText("");
  }

  function handleToggleSubtask(taskId, subtaskId) {
    return changeTask(taskId, task => {
      const sub = (task.subtasks || []).find(item => item.id === subtaskId);
      if (!sub) throw new Error("Subtask not found");
      return { ...task, subtasks: task.subtasks.map(item => item.id === subtaskId ? {...item, completed: !item.completed} : item),
        activity: [...(task.activity || []), createActivity(`${sub.completed ? "Reopened" : "Completed"} subtask: ${sub.title}`)] };
    });
  }

  async function handleSaveSubtask(taskId, subtaskId) {
    const title = editingSubtaskText.trim();
    if (!title) return;
    const ok = await changeTask(taskId, task => ({ ...task,
      subtasks: (task.subtasks || []).map(sub => sub.id === subtaskId ? {...sub, title} : sub),
      activity: [...(task.activity || []), createActivity(`Subtask updated: ${title}`)]
    }));
    if (ok) { setEditingSubtaskId(null); setEditingSubtaskText(""); }
  }

  async function handleDeleteSubtask(taskId, subtaskId) {
    const sub = tasks.find(task => task.id === taskId)?.subtasks?.find(item => item.id === subtaskId);
    if (!sub || !window.confirm(`Delete subtask "${sub.title}"?`)) return;
    const ok = await changeTask(taskId, task => ({ ...task,
      subtasks: (task.subtasks || []).filter(item => item.id !== subtaskId),
      activity: [...(task.activity || []), createActivity(`Subtask deleted: ${sub.title}`)]
    }));
    if (ok && editingSubtaskId === subtaskId) { setEditingSubtaskId(null); setEditingSubtaskText(""); }
  }

  async function handleAddComment(taskId) {
    const text = commentText.trim();
    if (!text) return;
    const ok = await changeTask(taskId, task => ({ ...task,
      comments: [...(task.comments || []), {id: crypto.randomUUID(), text, author: userName, date: new Date().toLocaleString()}],
      activity: [...(task.activity || []), createActivity("A comment was added")]
    }));
    if (ok) setCommentText("");
  }

  function handleDeleteComment(taskId, commentId) {
    return changeTask(taskId, task => ({ ...task,
      comments: (task.comments || []).filter(comment => comment.id !== commentId),
      activity: [...(task.activity || []), createActivity("A comment was deleted")]
    }));
  }

  async function handleUpdateComment(taskId, commentId) {
    const text = editCommentText.trim();
    if (!text) return;
    const ok = await changeTask(taskId, task => ({ ...task,
      comments: (task.comments || []).map(comment => comment.id === commentId ? {...comment, text} : comment),
      activity: [...(task.activity || []), createActivity("A comment was edited")]
    }));
    if (ok) { setEditingCommentId(null); setEditCommentText(""); }
  }

  // Add Team Member
 // Add Team Member
async function handleAddMember(e) {
  e.preventDefault();

  if (membersLoading) return;

  if (!memberName.trim() || !memberEmail.trim()) {
    alert("Please enter name and email");
    return;
  }

  try {
    const newMember = await addMember(
      user.id,
      memberName.trim(),
      memberEmail.trim()
    );

    setMembers((prev) => [...prev, newMember]);

    setMemberName("");
    setMemberEmail("");

  } catch (err) {
    alert("Failed to add member: " + err.message);
  }
}

// Delete Team Member
async function handleDeleteMember(id) {
  if (!window.confirm("Delete this team member?")) {
    return;
  }

  try {
    await removeMember(user.id, id);

    setMembers((prev) =>
      prev.filter((member) => member.id !== id)
    );

  } catch (err) {
    alert("Failed to delete member: " + err.message);
  }
}
  // Filter Tasks
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesStatus =
      taskFilter === "All" ||
      (taskFilter === "Pending" && !task.completed) ||
      (taskFilter === "Completed" && task.completed);

    const matchesPriority =
      priorityFilter === "All" ||
      (task.priority || "Medium") === priorityFilter;

    const matchesLabel = labelFilter === "All" || (task.label || "Feature") === labelFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesLabel;
  });

  // Sort Tasks
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (sortOption === "Due Date") {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;

      return a.dueDate.localeCompare(b.dueDate);
    }

    if (sortOption === "Priority") {
      const order = {
        High: 1,
        Medium: 2,
        Low: 3
      };

      return (
        order[a.priority || "Medium"] -
        order[b.priority || "Medium"]
      );
    }

    if (sortOption === "Task Name") {
      return a.title.localeCompare(b.title);
    }

    return 0;
  });

  // Dashboard Calculations
  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(
    (task) => task.completed
  ).length;

  const pendingTasks = totalTasks - completedTasks;

  const progress =
    totalTasks === 0
      ? 0
      : Math.round((completedTasks / totalTasks) * 100);

  // Today's Date
  const today = new Date();

  const todayString =
    `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, "0")}-${String(
      today.getDate()
    ).padStart(2, "0")}`;

  // Date After 14 Days
  const nextFourteenDays = new Date();
  nextFourteenDays.setDate(nextFourteenDays.getDate() + 14);

  const nextFourteenDaysString =
    `${nextFourteenDays.getFullYear()}-${String(
      nextFourteenDays.getMonth() + 1
    ).padStart(2, "0")}-${String(
      nextFourteenDays.getDate()
    ).padStart(2, "0")}`;

  // Upcoming Deadlines
  const upcomingTasks = tasks.filter(
    (task) =>
      !task.completed &&
      task.dueDate &&
      task.dueDate >= todayString &&
      task.dueDate <= nextFourteenDaysString
  );

  // Overdue Tasks
  const overdueTasks = tasks.filter(
    (task) =>
      !task.completed &&
      task.dueDate &&
      task.dueDate < todayString
  );

  // Days Remaining
  function getDaysRemaining(dueDate) {
    const todayDate = new Date(todayString + "T00:00:00");
    const deadlineDate = new Date(dueDate + "T00:00:00");

    return Math.round(
      (deadlineDate - todayDate) / (1000 * 60 * 60 * 24)
    );
  }

  // Dashboard Analytics - automatically calculated from saved tasks
  const priorityAnalytics = ["High", "Medium", "Low"].map((name) => ({
    name,
    count: tasks.filter((task) => (task.priority || "Medium") === name).length
  }));

  const labelAnalytics = ["Feature", "Bug", "Improvement"].map((name) => ({
    name,
    count: tasks.filter((task) => (task.label || "Feature") === name).length
  }));

  const chartPercentage = (count) =>
    totalTasks === 0 ? 0 : Math.round((count / totalTasks) * 100);

  // Sidebar Menu
  const menuItems = [
    "Dashboard",
    "My Projects",
    "My Tasks",
    "Team Members",
    "Settings"
  ];

  return (
    <div className={`app ${darkMode ? "dark-mode" : ""}`}>
      {/* Sidebar */}
      <aside className="sidebar">
        <h2>TeamFlow.</h2>
        <button type="button" className="theme-toggle" onClick={() => setDarkMode(value => !value)}>
          {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
        </button>

        <nav>
  {menuItems.map((item) => (
    <p
      key={item}
      className={page === item ? "active" : ""}
      onClick={() => setPage(item)}
    >
      {item}
    </p>
  ))}

  {/* Logout Button */}
  <p className="logout-btn" onClick={handleLogout}>
    Logout
  </p>
</nav>
      </aside>

      {/* Main Content */}
      <main className="main">
        <header className="header">
          <h2>{page}</h2>
          <p>Welcome back, {userName} 👋</p>
        </header>
        {tasksLoading && <p role="status">Loading tasks...</p>}
        {tasksError && <p role="alert">Could not load tasks: {tasksError} <button onClick={() => window.location.reload()}>Retry</button></p>}
        {taskSaving && <p role="status">Saving task changes...</p>}
        {projectsError && <p role="alert">Could not load projects: {projectsError}</p>}

        {/* Dashboard */}
        {page === "Dashboard" && (
          <>
            <section className="cards">
              <div className="card">
                <h3>Total Projects</h3>
                <h1>{projects.length}</h1>
                <p>All projects</p>
              </div>

              <div className="card">
                <h3>Pending Tasks</h3>
                <h1>{pendingTasks}</h1>
                <p>Tasks to complete</p>
              </div>

              <div className="card">
                <h3>Completed Tasks</h3>
                <h1>{completedTasks}</h1>
                <p>Successfully completed</p>
              </div>

              <div className="card overdue-card">
                <h3>Overdue Tasks</h3>
                <h1>{overdueTasks.length}</h1>
                <p>Tasks past their deadline</p>
              </div>

              <div className="card">
                <h3>Team Members</h3>
                <h1>{members.length}</h1>
                <p>People in your team</p>
              </div>
            </section>

            {/* Task Progress */}
            <section className="tasks">
              <h2>Task Completion Progress</h2>

              <div className="progress-info">
                <span>
                  {completedTasks} of {totalTasks} tasks completed
                </span>

                <strong>{progress}%</strong>
              </div>

              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </section>

            {/* Dashboard Analytics */}
            <section className="analytics-section">
              <div className="analytics-heading">
                <div>
                  <h2>Task Analytics</h2>
                  <p>Live overview of all your tasks</p>
                </div>
                <span className="analytics-total">{totalTasks} total tasks</span>
              </div>

              <div className="analytics-grid">
                <div className="analytics-card">
                  <h3>Task Status</h3>
                  <div className="analytics-donut-layout">
                    <div
                      className="analytics-donut"
                      style={{
                        background: totalTasks === 0
                          ? "#e2e8f0"
                          : `conic-gradient(#6366f1 0% ${chartPercentage(completedTasks)}%, #f59e0b ${chartPercentage(completedTasks)}% 100%)`
                      }}
                      role="img"
                      aria-label={`${completedTasks} completed tasks and ${pendingTasks} pending tasks`}
                    >
                      <div className="analytics-donut-center">
                        <strong>{progress}%</strong>
                        <small>Completed</small>
                      </div>
                    </div>
                    <div className="analytics-legend">
                      <div><span className="analytics-dot completed-dot" />Completed <strong>{completedTasks}</strong></div>
                      <div><span className="analytics-dot pending-dot" />Pending <strong>{pendingTasks}</strong></div>
                    </div>
                  </div>
                </div>

                <div className="analytics-card">
                  <h3>Tasks by Priority</h3>
                  <div className="analytics-bars">
                    {priorityAnalytics.map((item) => (
                      <div className="analytics-bar-item" key={item.name}>
                        <div className="analytics-bar-label">
                          <span>{item.name}</span>
                          <strong>{item.count}</strong>
                        </div>
                        <div className="analytics-bar-track">
                          <div
                            className={`analytics-bar-fill priority-${item.name.toLowerCase()}`}
                            style={{ width: `${chartPercentage(item.count)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="analytics-card">
                  <h3>Tasks by Label</h3>
                  <div className="analytics-bars">
                    {labelAnalytics.map((item) => (
                      <div className="analytics-bar-item" key={item.name}>
                        <div className="analytics-bar-label">
                          <span>{item.name}</span>
                          <strong>{item.count}</strong>
                        </div>
                        <div className="analytics-bar-track">
                          <div
                            className={`analytics-bar-fill label-${item.name.toLowerCase()}`}
                            style={{ width: `${chartPercentage(item.count)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {deadlineReminders && (upcomingTasks.length > 0 || overdueTasks.length > 0) && (
              <div className="deadline-notice" role="status">
                🔔 You have {upcomingTasks.length} upcoming and {overdueTasks.length} overdue pending task(s).
              </div>
            )}

            {/* Upcoming Deadlines */}
            <section className="tasks">
              <h2>Upcoming Deadlines 📅</h2>

              {upcomingTasks.length === 0 ? (
                <p>No upcoming deadlines!</p>
              ) : (
                <div className="task-list">
                  {upcomingTasks.map((task) => {
                    const days = getDaysRemaining(task.dueDate);

                    return (
                      <div className="task-item" key={task.id}>
                        <div>
                          <strong>{task.title}</strong>

                          {task.assignee && (
                            <p className="task-assignee">
                              Assigned to: {task.assignee}
                            </p>
                          )}

                          <p>Due: {task.dueDate}</p>

                          <p className="days-remaining">
                            {days === 0
                              ? "Due Today"
                              : days === 1
                              ? "Due Tomorrow"
                              : `Due in ${days} days`}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Overdue Tasks */}
            <section className="tasks">
              <h2>Overdue Tasks ⚠️</h2>

              {overdueTasks.length === 0 ? (
                <p>No overdue tasks! 🎉</p>
              ) : (
                <div className="task-list">
                  {overdueTasks.map((task) => (
                    <div className="task-item" key={task.id}>
                      <div>
                        <strong>{task.title}</strong>

                        <p className="task-due-date overdue">
                          Overdue: {task.dueDate}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* My Projects */}
        {page === "My Projects" && (
          <section className="tasks">
            <h2>My Projects</h2>

            <form onSubmit={handleSubmit}>
              <input
                type="text"
                placeholder="Project name"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
              />

              <textarea
                placeholder="Project description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <button type="submit">
                {editingProjectId !== null
                  ? "Update Project"
                  : "+ Add Project"}
              </button>

              {editingProjectId !== null && (
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </form>

            <h3 className="project-heading">
              All Projects ({projects.length})
            </h3>

            <div className="project-list">
              {projects.map((project) => (
                <div className="project-card" key={project.id}>
                  <h3>{project.name}</h3>

                  <p>{project.description || "No description"}</p>

                  <div className="project-actions">
                    <button
                      className="edit-btn"
                      onClick={() => handleEdit(project)}
                    >
                      Edit
                    </button>

                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(project.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* My Tasks */}
        {page === "My Tasks" && (
          <section className="tasks">
            <h2>My Tasks</h2>
            <fieldset disabled={tasksLoading || !!tasksError || taskSaving} style={{display: "contents"}}>

            {/* Add or Update Task */}
            <form
              onSubmit={
                editingTaskId !== null
                  ? handleUpdateTask
                  : handleAddTask
              }
            >
              <input
                type="text"
                placeholder="Enter a new task"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
              />

              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value)}
              >
                <option value="High">High Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="Low">Low Priority</option>
              </select>

              {/* Task Label */}
              <select value={taskLabel} onChange={(e) => setTaskLabel(e.target.value)}>
                <option value="Feature">Feature</option>
                <option value="Bug">Bug</option>
                <option value="Improvement">Improvement</option>
              </select>

              <select
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
              >
                <option value="">Select Team Member</option>

                {members.map((member) => (
                  <option key={member.id} value={member.name}>
                    {member.name}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
              />

              <button type="submit">
                {editingTaskId !== null
                  ? "Update Task"
                  : "+ Add Task"}
              </button>

              {editingTaskId !== null && (
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={resetTaskForm}
                >
                  Cancel
                </button>
              )}
            </form>

            <h3>All Tasks ({filteredTasks.length})</h3>

            {/* Search */}
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            {/* Sort */}
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
            >
              <option value="Due Date">Sort by Due Date</option>
              <option value="Priority">Sort by Priority</option>
              <option value="Task Name">Sort by Task Name</option>
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="All">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>

            {/* Label Filter */}
            <select value={labelFilter} onChange={(e) => setLabelFilter(e.target.value)}>
              <option value="All">All Labels</option>
              <option value="Feature">Feature</option>
              <option value="Bug">Bug</option>
              <option value="Improvement">Improvement</option>
            </select>

            {/* Status Filter */}
            <div className="task-filters">
              <button
                type="button"
                onClick={() => setTaskFilter("All")}
              >
                All
              </button>

              <button
                type="button"
                onClick={() => setTaskFilter("Pending")}
              >
                Pending
              </button>

              <button
                type="button"
                onClick={() => setTaskFilter("Completed")}
              >
                Completed
              </button>
            </div>

            {/* Task List */}
            <div className="task-list">
              {sortedTasks.map((task) => (
                <div className="task-item" key={task.id}>
                  <div>
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => toggleTask(task.id)}
                    />

                    <span
                      className={
                        task.completed ? "task-completed" : ""
                      }
                    >
                      {task.title}
                    </span>

                    {task.assignee && (
                      <p className="task-assignee">
                        Assigned to: {task.assignee}
                      </p>
                    )}

                    {task.dueDate && (
                      <span
                        className={
                          !task.completed &&
                          task.dueDate < todayString
                            ? "task-due-date overdue"
                            : "task-due-date"
                        }
                      >
                        {!task.completed &&
                        task.dueDate < todayString
                          ? `Overdue: ${task.dueDate}`
                          : `Due: ${task.dueDate}`}
                      </span>
                    )}

                    <span className={`task-label label-${(task.label || "Feature").toLowerCase()}`}>
                      {task.label || "Feature"}
                    </span>

                    <span
                      className={`priority-badge ${
                        task.priority?.toLowerCase() || "medium"
                      }`}
                    >
                      {task.priority || "Medium"}
                    </span>
                  </div>

                  {/* Subtask completion summary */}
                  {(task.subtasks || []).length > 0 && (
                    <div className="subtask-summary">
                      <span>Subtasks: {(task.subtasks || []).filter((sub) => sub.completed).length} / {task.subtasks.length} completed</span>
                      <div className="subtask-progress-bar">
                        <div className="subtask-progress-fill" style={{
                          width: `${Math.round(((task.subtasks || []).filter((sub) => sub.completed).length / task.subtasks.length) * 100)}%`
                        }} />
                      </div>
                    </div>
                  )}

                  {/* Task Buttons */}
                  <div className="task-actions">
                    <button type="button" className="comment-btn" onClick={() => {
                      setActiveSubtaskTaskId(activeSubtaskTaskId === task.id ? null : task.id);
                      setSubtaskText("");
                      setEditingSubtaskId(null);
                    }}>
                      {activeSubtaskTaskId === task.id ? "Hide Subtasks" : `☑ Subtasks (${(task.subtasks || []).length})`}
                    </button>
                    <button
                      type="button"
                      className="comment-btn"
                      onClick={() => {
                        setActiveCommentTaskId(
                          activeCommentTaskId === task.id
                            ? null
                            : task.id
                        );
                        setCommentText("");
                      }}
                    >
                      {activeCommentTaskId === task.id
                        ? "Hide Comments"
                        : `Comments (${(task.comments || []).length})`}
                    </button>

                    <button
                      type="button"
                      className="comment-btn"
                      onClick={() =>
                        setActiveActivityTaskId(
                          activeActivityTaskId === task.id
                            ? null
                            : task.id
                        )
                      }
                    >
                      {activeActivityTaskId === task.id
                        ? "Hide Activity"
                        : `📜 Activity (${(task.activity || []).length})`}
                    </button>

                    <button
                      type="button"
                      className="edit-btn"
                      onClick={() => handleEditTask(task)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => deleteTask(task.id)}
                    >
                      Delete
                    </button>
                  </div>

                  {/* Subtask management */}
                  {activeSubtaskTaskId === task.id && (
                    <div className="subtasks-section">
                      <h4>☑ Subtasks</h4>
                      {(task.subtasks || []).length === 0 ? (
                        <p className="subtasks-empty">No subtasks yet. Add your first step below.</p>
                      ) : (
                        <div className="subtask-list">
                          {(task.subtasks || []).map((sub) => (
                            <div className="subtask-row" key={sub.id}>
                              <input type="checkbox" checked={sub.completed}
                                onChange={() => handleToggleSubtask(task.id, sub.id)} />
                              {editingSubtaskId === sub.id ? (
                                <form className="subtask-edit-form" onSubmit={(e) => {
                                  e.preventDefault();
                                  handleSaveSubtask(task.id, sub.id);
                                }}>
                                  <input value={editingSubtaskText} onChange={(e) => setEditingSubtaskText(e.target.value)}
                                    aria-label="Edit subtask" autoFocus />
                                  <button type="submit">Save</button>
                                  <button type="button" className="cancel-btn" onClick={() => {
                                    setEditingSubtaskId(null);
                                    setEditingSubtaskText("");
                                  }}>Cancel</button>
                                </form>
                              ) : (
                                <>
                                  <span className={sub.completed ? "subtask-done" : ""}>{sub.title}</span>
                                  <div className="subtask-actions">
                                    <button type="button" className="edit-btn" onClick={() => {
                                      setEditingSubtaskId(sub.id);
                                      setEditingSubtaskText(sub.title);
                                    }}>Edit</button>
                                    <button type="button" className="delete-btn" onClick={() =>
                                      handleDeleteSubtask(task.id, sub.id)
                                    }>Delete</button>
                                  </div>
                                </>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      <form className="subtask-add-form" onSubmit={(e) => {
                        e.preventDefault();
                        handleAddSubtask(task.id);
                      }}>
                        <input type="text" placeholder="Add a smaller step..." value={subtaskText}
                          onChange={(e) => setSubtaskText(e.target.value)} />
                        <button type="submit">+ Add Subtask</button>
                      </form>
                    </div>
                  )}

                  {/* Activity History */}
                  {activeActivityTaskId === task.id && (
                    <div className="activity-history">
                      <h4>📜 Activity History</h4>

                      {(task.activity || []).length === 0 ? (
                        <p>No activity yet.</p>
                      ) : (
                        [...task.activity].reverse().map((item) => (
                          <div
                            className="activity-item"
                            key={item.id}
                          >
                            <p>{item.message}</p>
                            <small>{item.date}</small>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Comments */}
                  {activeCommentTaskId === task.id && (
                    <div className="comments-section">
                      <h4>Comments</h4>

                      {(task.comments || []).length === 0 ? (
                        <p>No comments yet.</p>
                      ) : (
                        (task.comments || []).map((comment) => (
                          <div
                            className="comment-item"
                            key={comment.id}
                          >
                            <strong>{comment.author}</strong>

                            {editingCommentId === comment.id ? (
                              <div className="edit-comment-box">
                                <input
                                  type="text"
                                  value={editCommentText}
                                  onChange={(e) =>
                                    setEditCommentText(e.target.value)
                                  }
                                />

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateComment(
                                      task.id,
                                      comment.id
                                    )
                                  }
                                >
                                  Save
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCommentId(null);
                                    setEditCommentText("");
                                  }}
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <>
                                <p>{comment.text}</p>
                                <small>{comment.date}</small>

                                <button
                                  type="button"
                                  className="edit-comment-btn"
                                  onClick={() => {
                                    setEditingCommentId(comment.id);
                                    setEditCommentText(comment.text);
                                  }}
                                >
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  className="delete-comment-btn"
                                  onClick={() =>
                                    handleDeleteComment(
                                      task.id,
                                      comment.id
                                    )
                                  }
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        ))
                      )}

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleAddComment(task.id);
                        }}
                      >
                        <input
                          type="text"
                          placeholder="Write a comment..."
                          value={commentText}
                          onChange={(e) =>
                            setCommentText(e.target.value)
                          }
                        />

                        <button type="submit">
                          Add Comment
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </fieldset>
          </section>
        )}

        {/* Team Members */}
        {page === "Team Members" && (
          <section className="tasks">
            <h2>Team Members</h2>

            <form onSubmit={handleAddMember}>
              <input
                type="text"
                placeholder="Enter member name"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
              />

              <input
                type="email"
                placeholder="Enter member email"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
              />

              <button type="submit">
                + Add Member
              </button>
            </form>

            <h3>All Members ({members.length})</h3>

            <div className="member-list">
              {members.map((member) => (
                <div className="member-card" key={member.id}>
                  <div>
                    <h3>{member.name}</h3>
                    <p>{member.email}</p>
                  </div>

                  <button
                    className="delete-btn"
                    onClick={() => handleDeleteMember(member.id)}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Settings */}
        {page === "Settings" && (
          <div className="settings-page">
            <section className="tasks settings-panel">
              <h2>👤 Profile Settings</h2>
              <div className="account-info">
  <div className="account-avatar">
    {userName.charAt(0).toUpperCase()}
  </div>

  <div>
    <h3>{userName}</h3>
    <p>{user?.email}</p>
    <span className="account-status">
      Active Account
    </span>
  </div>
</div>
              <p className="settings-description">Choose the name shown on your dashboard.</p>
              <form onSubmit={saveProfile}>
                <label htmlFor="teamflow-display-name">Display name</label>
                <input id="teamflow-display-name" value={profileInput}
                  onChange={(e) => setProfileInput(e.target.value)} maxLength={60} required />
                <button type="submit">Save Profile</button>
              </form>
            </section>

            <section className="tasks settings-panel">
              <h2>🎨 Appearance</h2>
              <p className="settings-description">Your theme is saved for your next visit.</p>
              <div className="settings-control">
                <span>Current theme: <strong>{darkMode ? "Dark" : "Light"}</strong></span>
                <button type="button" className="settings-secondary" onClick={() => setDarkMode(value => !value)}>
                  Switch to {darkMode ? "Light" : "Dark"} Mode
                </button>
              </div>
            </section>

            <section className="tasks settings-panel">
              <h2>🔔 Deadline Reminders</h2>
              <p className="settings-description">Show a reminder on your dashboard for pending tasks due within 14 days or overdue. These are in-app reminders, not phone or email notifications.</p>
              <label className="settings-check">
                <input type="checkbox" checked={deadlineReminders}
                  onChange={(e) => setDeadlineReminders(e.target.checked)} />
                Enable dashboard deadline reminders
              </label>
            </section>

           <section className="tasks settings-panel">
  <h2>💾 Data Management</h2>

  <p className="settings-description">
    Download a JSON backup of your cloud data.
  </p>

  <div className="settings-actions">

    <button
      type="button"
      onClick={exportBackup}
    >
      Download JSON Backup
    </button>

    <label
      className="settings-import"
      htmlFor="teamflow-import"
    >
      Import JSON Backup
    </label>

    <input
  id="teamflow-import"
  className="settings-file"
  type="file"
  accept=".json,application/json"
  onChange={importBackup}
/>

  </div>
</section>

            <section className="tasks settings-panel settings-danger">
              <h2>⚠️ Reset Data</h2>
             <p className="settings-description">
  Permanently delete all your tasks, projects
  and team members.
</p>
           <button
  type="button"
  className="settings-reset"
  onClick={resetAllData}
>
  Clear All TeamFlow Data
</button>
            </section>
            {settingsMessage && <p className="settings-message" role="status">{settingsMessage}</p>}
          </div>
        )}

        {/* Other Pages */}
        {page !== "Dashboard" &&
          page !== "My Projects" &&
          page !== "My Tasks" &&
          page !== "Team Members" &&
          page !== "Settings" && (
            <section className="tasks">
              <h2>{page}</h2>
              <p>Coming soon!</p>
            </section>
          )}
      </main>
    </div>
  );
}

export default App;
