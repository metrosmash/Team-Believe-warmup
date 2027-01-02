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
 *
 * Pages results with range() using a stable order by id so the count is
 * accurate even when there are more than 1000 open items (Supabase's
 * default response-row cap). Stops when a page returns fewer rows than
 * the page size.
 */
export async function fetchOpenItemCounts(userId) {
  const PAGE_SIZE = 1000;
  const counts = {};
  let offset = 0;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await supabase
      .from('todo_items')
      .select('list_id, todo_lists!inner(user_id)')
      .eq('todo_lists.user_id', userId)
      .eq('done', false)
      .order('id', { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) return { counts: {}, error };

    const page = data || [];
    for (const row of page) {
      counts[row.list_id] = (counts[row.list_id] || 0) + 1;
    }

    offset += PAGE_SIZE;
    hasMore = page.length === PAGE_SIZE;
  }

  return { counts, error: null };
}

/**
 * Fetch a single todo list by id, ensuring it belongs to the given user.
 * RLS on the server enforces auth.uid() = user_id as a defense-in-depth check.
 */
export async function fetchList(listId, userId) {
  const { data, error } = await supabase
    .from('todo_lists')
    .select('*')
    .eq('id', listId)
    .eq('user_id', userId)
    .single();
  return { data, error };
}

/**
 * Fetch all items for a list, newest first.
 * RLS on the server enforces that the user owns the list, so users only
 * ever see items in their own lists.
 */
export async function fetchItems(listId) {
  const { data, error } = await supabase
    .from('todo_items')
    .select('*')
    .eq('list_id', listId)
    .order('created_at', { ascending: false });
  return { data, error };
}

/**
 * Create a new item in the given list.
 */
export async function createItem(listId, text) {
  const { data, error } = await supabase
    .from('todo_items')
    .insert([{ list_id: listId, text }])
    .select()
    .single();
  return { data, error };
}

/**
 * Update an item's fields (e.g. text). RLS enforces list ownership.
 */
export async function updateItem(itemId, updates) {
  const { data, error } = await supabase
    .from('todo_items')
    .update(updates)
    .eq('id', itemId)
    .select()
    .single();
  return { data, error };
}

/**
 * Delete an item. RLS enforces list ownership.
 */
export async function deleteItem(itemId) {
  const { error } = await supabase
    .from('todo_items')
    .delete()
    .eq('id', itemId);
  return { error };
}
