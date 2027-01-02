-- Create the todo_items table (needed for issue #5: open-item count per list)
create table todo_items (
  id uuid default gen_random_uuid() primary key,
  list_id uuid references todo_lists(id) on delete cascade not null,
  text text not null,
  done boolean default false,
  created_at timestamptz default now()
);

-- Enable Row Level Security
alter table todo_items enable row level security;

-- Policy: users can only see items in lists they own
create policy "Users can only see items in their own lists"
  on todo_items for select
  using (
    exists (
      select 1 from todo_lists
      where todo_lists.id = todo_items.list_id
        and todo_lists.user_id = auth.uid()
    )
  );

-- Policy: users can insert items in lists they own
create policy "Users can insert items in their own lists"
  on todo_items for insert
  with check (
    exists (
      select 1 from todo_lists
      where todo_lists.id = todo_items.list_id
        and todo_lists.user_id = auth.uid()
    )
  );

-- Grant table-level access
grant usage on schema public to anon, authenticated;
grant select, insert on todo_items to anon, authenticated;

-- Policies for issue #7 (list detail: item CRUD)
-- Users can update items in lists they own
create policy "Users can update items in their own lists"
  on todo_items for update
  using (
    exists (
      select 1 from todo_lists
      where todo_lists.id = todo_items.list_id
        and todo_lists.user_id = auth.uid()
    )
  );

-- Users can delete items in lists they own
create policy "Users can delete items in their own lists"
  on todo_items for delete
  using (
    exists (
      select 1 from todo_lists
      where todo_lists.id = todo_items.list_id
        and todo_lists.user_id = auth.uid()
    )
  );

grant update, delete on todo_items to anon, authenticated;
