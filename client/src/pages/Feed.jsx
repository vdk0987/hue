import TopBar from '../components/TopBar';
import Composer from '../components/Composer';

export default function Feed() {
  return (
    <>
      <TopBar />
      <main className="column">
        {/* The feed list is built in a later step, so there is nothing to do with a new post yet. */}
        <Composer onCreated={() => {}} />
      </main>
    </>
  );
}
