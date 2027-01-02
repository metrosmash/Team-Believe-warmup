import { supabase } from './supabase';

/**
 * Fetch all todo lists owned by the given user.
 * RLS on the server enforces auth.uid() = user_id, so users only ever see
 * their own lists even without the client-side filter.
 */
export async function fetchLists(userId) {
  const { data, error } = await supabase
    .from('todo_lists')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  return { data, error };
}

/**
 * Create a new todo list for the given user.
 */
export async function createList(userId, name) {
  const { data, error } = await supabase
    .from('todo_lists')
    .insert([{ user_id: userId, name }])
    .select()
    .single();
  return { data, error };
}

/**
 * Fetch the count of open (not done) items per list for the given user.
 * Returns a map of listId -> open item count.
 * Joins todo_lists to enforce user ownership via RLS.
 */
export async function fetchOpenItemCounts(userId) {
  const { data, error } = await supabase
    .from('todo_items')
    .select('list_id, todo_lists!inner(user_id)')
    .eq('todo_lists.user_id', userId)
    .eq('done', false);

  if (error) return { counts: {}, error };

  const counts = {};
  for (const row of (data || [])) {
    counts[row.list_id] = (counts[row.list_id] || 0) + 1;
  }
  return { counts, error: null };
}
