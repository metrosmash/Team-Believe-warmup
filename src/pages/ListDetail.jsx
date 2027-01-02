import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  fetchList,
  fetchItems,
  createItem,
  updateItem,
  deleteItem,
} from '../lib/lists';

export default function ListDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [list, setList] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newItemText, setNewItemText] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [saving, setSaving] = useState(false);

  const loadList = async () => {
    if (!user) return;
    setLoading(true);
    setError('');

    const { data: listData, error: listErr } = await fetchList(id, user.id);
    if (listErr) {
      setError(listErr.message || 'Unable to load list.');
      setLoading(false);
      return;
    }
    setList(listData);

    const { data: itemsData, error: itemsErr } = await fetchItems(id);
    if (itemsErr) {
      setError(itemsErr.message || 'Unable to load items.');
      setLoading(false);
      return;
    }
    setItems(itemsData || []);
    setLoading(false);
  };

  useEffect(() => {
    loadList();
  }, [id, user?.id]);

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!user) return;
    if (!newItemText.trim()) return;

    setError('');
    setAdding(true);
    const { data, error: err } = await createItem(id, newItemText.trim());
    if (err) {
      setError(err.message || 'Unable to add item.');
    } else {
      setNewItemText('');
      setItems((prev) => [data, ...prev]);
    }
    setAdding(false);
  };

  const handleStartEdit = (item) => {
    setEditingId(item.id);
    setEditText(item.text);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleSaveEdit = async (itemId) => {
    if (!editText.trim()) {
      setError('Item text cannot be empty.');
      return;
    }
    setError('');
    setSaving(true);
    const { error: err } = await updateItem(itemId, { text: editText.trim() });
    if (err) {
      setError(err.message || 'Unable to update item.');
    } else {
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, text: editText.trim() } : item
        )
      );
      setEditingId(null);
      setEditText('');
    }
    setSaving(false);
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm('Delete this item?')) return;
    setError('');
    const { error: err } = await deleteItem(itemId);
    if (err) {
      setError(err.message || 'Unable to delete item.');
    } else {
      setItems((prev) => prev.filter((item) => item.id !== itemId));
    }
  };

  if (loading) return <p>Loading list…</p>;
  if (!list) {
    return (
      <main className="lists-page">
        <p><Link to="/dashboard">Back to dashboard</Link></p>
        {error && <div className="error" role="alert">{error}</div>}
        <p>List not found.</p>
      </main>
    );
  }

  return (
    <main className="lists-page">
      <header className="list-detail-header">
        <Link to="/dashboard" className="back-link">← Back to dashboard</Link>
        <h1>{list.name}</h1>
      </header>

      {error && <div className="error" role="alert">{error}</div>}

      <section className="items-section">
        <h2>Items</h2>

        <form onSubmit={handleAddItem} className="item-create-form" noValidate>
          <div className="field">
            <input
              id="item-text"
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              placeholder="Add a new item…"
              disabled={adding}
            />
            <button type="submit" disabled={adding || !newItemText.trim()}>
              {adding ? 'Adding…' : 'Add item'}
            </button>
          </div>
        </form>

        {items.length === 0 ? (
          <p className="empty">No items yet. Add one above!</p>
        ) : (
          <ul className="items-list">
            {items.map((item) => (
              <li key={item.id} className="item-row">
                {editingId === item.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveEdit(item.id);
                    }}
                    className="item-edit-form"
                    noValidate
                  >
                    <input
                      autoFocus
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                    />
                    <button
                      type="submit"
                      disabled={saving || !editText.trim()}
                      className="btn-save"
                    >
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="btn-cancel"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="item-text">{item.text}</span>
                    <button
                      type="button"
                      onClick={() => handleStartEdit(item)}
                      className="btn-edit"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      className="btn-delete"
                    >
                      Delete
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
