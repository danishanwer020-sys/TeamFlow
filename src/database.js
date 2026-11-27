import { supabase } from "./supabase";

// Fetch projects from database
export async function getProjects(userId) {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data;
}
// Create a new project
export async function addProject(userId, name, description) {
  const { data, error } = await supabase
    .from("projects")
    .insert({
      user_id: userId,
      name: name,
      description: description
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Update an existing project
export async function updateProject(userId, id, name, description) {
  const { data, error } = await supabase
    .from("projects")
    .update({
      name: name,
      description: description
    })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Delete a project
export async function deleteProject(userId, id) {
  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw error;
}
// Migrate existing projects to Supabase
export async function migrateProjects(userId, localProjects) {
  if (!Array.isArray(localProjects) || localProjects.length === 0) {
    return [];
  }

  const projectsToInsert = localProjects.map((project) => ({
    user_id: userId,
    name: project.name,
    description: project.description || ""
  }));

  const { data, error } = await supabase
    .from("projects")
    .insert(projectsToInsert)
    .select();

  if (error) throw error;

  return data;
}
// ============================
// TASKS DATABASE FUNCTIONS
// ============================

// Fetch all tasks
export async function getTasks(userId) {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data.map((task) => ({
    ...task,
    dueDate: task.due_date || ""
  }));
}

// Convert React task into database format
function formatTask(task) {
  return {
    title: task.title,
    priority: task.priority || "Medium",
    assignee: task.assignee || "",
    due_date: task.dueDate || null,
    completed: task.completed || false,
    label: task.label || null,
    comments: task.comments || [],
    subtasks: task.subtasks || [],
    activity: task.activity || []
  };
}

// Add task
export async function addTask(userId, task) {
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: userId,
      ...formatTask(task)
    })
    .select()
    .single();

  if (error) throw error;

  return {
    ...data,
    dueDate: data.due_date || ""
  };
}

// Update task
export async function updateTask(userId, id, task) {
  const { data, error } = await supabase
    .from("tasks")
    .update(formatTask(task))
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw error;

  return {
    ...data,
    dueDate: data.due_date || ""
  };
}

// Delete task
export async function removeTask(userId, id) {
  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id")
    .single();

  if (error) throw error;
}
// ============================
// TEAM MEMBERS DATABASE
// ============================

// Get Members
export async function getMembers(userId) {
  const { data, error } = await supabase
    .from("members")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

// Add Member
export async function addMember(userId, name, email) {
  const { data, error } = await supabase
    .from("members")
    .insert({
      user_id: userId,
      name,
      email
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Delete Member
export async function removeMember(userId, id) {
  const { error } = await supabase
    .from("members")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id")
    .single();

  if (error) throw error;
}