import { useEffect, useRef, useState } from 'react';
import TopBar from '../components/TopBar';
import Composer from '../components/Composer';
import MoodFilter from '../components/MoodFilter';
import PostCard from '../components/PostCard';
import useFeed from '../hooks/useFeed';

export default function Feed() {
  const { posts, loading, initialLoaded, error, mood, setMood, loadMore, hasMore, prependPost, replacePost } =
    useFeed();
  const sentinelRef = useRef(null);
  const [slow, setSlow] = useState(false);

  // A sleeping API host can take ~50s; after 4s of waiting for the first page, say so.
  useEffect(() => {
    if (!loading || initialLoaded) return undefined;
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => {
      clearTimeout(timer);
      setSlow(false); // the wait is over (loaded or failed), so hide the hint
    };
  }, [loading, initialLoaded]);

  // Infinite scroll: load the next page when the sentinel below the list gets within 300px.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore();
      },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  return (
    <>
      <TopBar />
      <main className="column">
        <Composer onCreated={prependPost} />
        <MoodFilter value={mood} onChange={setMood} />

        {error && (
          <div className="feed-error">
            <p className="error" role="alert">
              {error}
            </p>
            {/* loadMore doubles as Retry: it also fetches page one when the first load failed. */}
            <button type="button" className="btn btn-primary retry-btn" onClick={loadMore}>
              Retry
            </button>
          </div>
        )}

        {loading && !initialLoaded && !error && (
          <p className="feed-status">{slow ? 'Waking up the server, hang tight…' : 'Loading…'}</p>
        )}

        {initialLoaded && posts.length === 0 && (
          <p className="feed-empty">Nothing here yet. Be the first to post!</p>
        )}

        <div className="feed-list">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onChange={replacePost} />
          ))}
        </div>

        <div ref={sentinelRef} />

        {hasMore && !loading && (
          <button type="button" className="btn load-more-btn" onClick={loadMore}>
            Load more
          </button>
        )}

        {initialLoaded && !hasMore && posts.length > 0 && (
          <p className="feed-end">You&apos;re all caught up ✨</p>
        )}
      </main>
    </>
  );
}
