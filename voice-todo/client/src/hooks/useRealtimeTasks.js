import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../services/supabase';
import { fetchTasks, taskMatchesFilter, compareTasks } from '../services/taskService';

/**
 * Loads the user's tasks and subscribes to Postgres changes so every
 * device sharing the account updates without a page refresh.
 */
export function useRealtimeTasks({ userId, filter, searchTerm, sortBy }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  // Kept current via refs so the realtime subscription (opened once per userId)
  // always reads the latest filter/search/sort without having to reconnect.
  const viewRef = useRef({ filter, searchTerm, sortBy });
  viewRef.current = { filter, searchTerm, sortBy };

  const reload = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await fetchTasks({ userId, filter, searchTerm, sortBy });
      setTasks(data);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [userId, filter, searchTerm, sortBy]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Realtime subscription: patch only the affected task where possible
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`tasks-user-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks', filter: `user_id=eq.${userId}` },
        (payload) => {
          const { filter, searchTerm, sortBy } = viewRef.current;
          setTasks((current) => {
            let next = current;

            if (payload.eventType === 'INSERT') {
              const belongs = taskMatchesFilter(payload.new, filter, searchTerm);
              if (!belongs || current.some((t) => t.id === payload.new.id)) return current;
              next = [...current, payload.new];
            } else if (payload.eventType === 'UPDATE') {
              const belongs = taskMatchesFilter(payload.new, filter, searchTerm);
              const exists = current.some((t) => t.id === payload.new.id);
              if (belongs) {
                next = exists
                  ? current.map((t) => (t.id === payload.new.id ? payload.new : t))
                  : [...current, payload.new];
              } else if (exists) {
                // No longer matches the active filter/search (e.g. marked complete while viewing "Today") — drop it.
                next = current.filter((t) => t.id !== payload.new.id);
              } else {
                return current;
              }
            } else if (payload.eventType === 'DELETE') {
              next = current.filter((t) => t.id !== payload.old.id);
            }

            return next === current ? current : [...next].sort((a, b) => compareTasks(a, b, sortBy));
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  // Offline indicator
  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return { tasks, loading, error, isOffline, reload };
}
