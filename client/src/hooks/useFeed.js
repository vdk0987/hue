import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api';

const PAGE_LIMIT = 10;

// Owns the paginated feed: mood filter, cursor pages, and in-place post updates.
export default function useFeed() {
  const [posts, setPosts] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true); // a first-page fetch starts on mount
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [error, setError] = useState('');
  const [mood, setMoodState] = useState(''); // '' means All

  // Refs mirror state for callbacks (observer, event handlers) that must not read stale closures.
  const requestId = useRef(0); // only the newest request may touch state
  const loadingRef = useRef(false);
  const cursorRef = useRef(null);
  const loadedRef = useRef(false);
  const moodRef = useRef('');

  const fetchPage = useCallback(async (filter) => {
    const id = ++requestId.current;
    loadingRef.current = true;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/posts', {
        params: { cursor: cursorRef.current || undefined, limit: PAGE_LIMIT, mood: filter || undefined },
      });
      if (id !== requestId.current) return; // a newer request (e.g. mood switch) superseded this one
      setPosts((prev) => [...prev, ...data.posts]);
      cursorRef.current = data.nextCursor;
      setNextCursor(data.nextCursor);
      loadedRef.current = true;
      setInitialLoaded(true);
    } catch (err) {
      if (id !== requestId.current) return;
      // Network failures have no response body, so fall back to a generic message.
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      if (id === requestId.current) {
        loadingRef.current = false;
        setLoading(false);
      }
    }
  }, []);

  const loadMore = useCallback(async () => {
    // Nothing to do while a page is in flight, or when the last page has already been reached.
    if (loadingRef.current || (loadedRef.current && !cursorRef.current)) return;
    await fetchPage(moodRef.current);
  }, [fetchPage]);

  const setMood = useCallback((next) => {
    if (next === moodRef.current) return; // tapping the active chip changes nothing
    moodRef.current = next;
    cursorRef.current = null;
    loadedRef.current = false;
    requestId.current += 1; // drop any in-flight response from the previous filter
    // Reset synchronously so the new filter never renders the old filter's posts.
    setPosts([]);
    setNextCursor(null);
    setInitialLoaded(false);
    setError('');
    setMoodState(next);
  }, []);

  useEffect(() => {
    // First mount and every mood change: load page one for the current filter.
    moodRef.current = mood;
    // Fetching on mount/filter change is the external-system sync this effect exists for.
    // oxlint-disable-next-line react/set-state-in-effect
    fetchPage(mood);

    // Invalidate any in-flight request when the filter changes again or the feed unmounts.
    return () => {
      requestId.current += 1;
    };
  }, [mood, fetchPage]);

  const prependPost = useCallback((post) => {
    // New posts only show up when they match the active mood filter (or "All").
    if (moodRef.current !== '' && moodRef.current !== post.mood) return;
    setPosts((prev) => [post, ...prev]);
  }, []);

  const replacePost = useCallback((post) => {
    setPosts((prev) => prev.map((p) => (p.id === post.id ? post : p)));
  }, []);

  return {
    posts,
    loading,
    initialLoaded,
    error,
    mood,
    setMood,
    loadMore,
    hasMore: !!nextCursor,
    prependPost,
    replacePost,
  };
}
