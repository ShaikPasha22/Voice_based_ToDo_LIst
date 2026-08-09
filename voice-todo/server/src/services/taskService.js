import { supabaseAdmin } from '../middleware/auth.js';

export async function listTasks(userId, { status, searchTerm } = {}) {
  let query = supabaseAdmin.from('tasks').select('*').eq('user_id', userId);
  if (status) query = query.eq('status', status);
  if (searchTerm) query = query.ilike('title', `%${searchTerm}%`);
  const { data, error } = await query.order('due_date', { ascending: true, nullsFirst: false });
  if (error) throw Object.assign(new Error(error.message), { status: 500 });
  return data;
}

export async function findTasksByTitle(userId, titleFragment) {
  const { data, error } = await supabaseAdmin
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .ilike('title', `%${titleFragment}%`);
  if (error) throw Object.assign(new Error(error.message), { status: 500 });
  return data;
}

export async function createTask(userId, task) {
  const { data, error } = await supabaseAdmin
    .from('tasks')
    .insert({ ...task, user_id: userId })
    .select()
    .single();
  if (error) throw Object.assign(new Error(error.message), { status: 400 });
  return data;
}

export async function updateTask(userId, taskId, patch) {
  const { data, error } = await supabaseAdmin
    .from('tasks')
    .update(patch)
    .eq('id', taskId)
    .eq('user_id', userId) // service role bypasses RLS — this filter is what enforces ownership here
    .select()
    .single();
  if (error) throw Object.assign(new Error(error.message), { status: 400 });
  if (!data) throw Object.assign(new Error('Task not found.'), { status: 404 });
  return data;
}

export async function deleteTask(userId, taskId) {
  const { error, count } = await supabaseAdmin
    .from('tasks')
    .delete({ count: 'exact' })
    .eq('id', taskId)
    .eq('user_id', userId);
  if (error) throw Object.assign(new Error(error.message), { status: 400 });
  if (!count) throw Object.assign(new Error('Task not found.'), { status: 404 });
}
