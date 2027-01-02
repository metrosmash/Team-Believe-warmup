import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchLists, fetchOpenItemCounts } from '../lib/lists';
import ListCreateForm from '../components/ListCreateForm';
import ListItem from '../components/ListItem';

export default function Lists() {
  const { user, signOut } = useAuth();
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const handleLogout = async () => {
    await signOut();
  };

  const loadLists = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    const { data, error: err } = await fetchLists(user.id);
    if (err) {
      setError(err.message || 'Unable to load lists.');
      setLoading(false);
      return;
    }

    const serverLists = data || [];

    // Fetch open item counts for each list
    const { counts, error: countErr } = await fetchOpenItemCounts(user.id);
    if (countErr) {
      setError(countErr.message || 'Unable to load item counts.');
    }

    const countsLoaded = countErr === null;

    setLists((prev) => {
      const serverIds = new Set(serverLists.map((list) => list.id));
      const localOnly = prev.filter((list) => !serverIds.has(list.id));
      return [
        ...localOnly,
        ...serverLists.map((list) => ({
          ...list,
          openItemCount: countsLoaded ? (counts[list.id] || 0) : undefined,
        })),
      ];
    });
    setLoading(false);
  };

  useEffect(() => {
    loadLists();
  }, [user?.id]);

  const handleListCreated = (newList) => {
    setLists([{ ...newList, openItemCount: 0 }, ...lists]);
  };

  return (
    <div className="lists-page">
      <header className="lists-header">
        <h1>My Lists</h1>
        <div className="user-info">
          <span>Signed in as {user?.email}</span>
          <button onClick={handleLogout}>Log out</button>
        </div>
      </header>

      <main className="lists-content">
        {loading ? (
          <p>Loading your lists…</p>
        ) : (
          <>
            {error && <div className="error" role="alert">{error}</div>}

            <section className="create-section">
              <h2>Create a new list</h2>
              <ListCreateForm userId={user.id} onListCreated={handleListCreated} />
            </section>

            <section className="lists-section">
              <h2>Your lists</h2>
              {lists.length === 0 ? (
                <p className="empty">No lists yet. Create one above!</p>
              ) : (
                <ul className="lists-list">
                  {lists.map((list) => (
                    <li key={list.id}>
                      <ListItem list={list} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
