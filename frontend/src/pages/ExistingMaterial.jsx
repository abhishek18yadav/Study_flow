import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import HistoryTable from '../components/HistoryTable';
import QuizPicker from '../components/QuizPicker';
import Dialog from '../components/Dialog';
import PageError from '../components/PageError';
import { materialApi, getErrorMessage } from '../services/api';

function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

export default function ExistingMaterial() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search.trim());
  const [materials, setMaterials] = useState(null);
  const [error, setError] = useState('');
  const [quizFor, setQuizFor] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (query, isActive = () => true) => {
    setError('');
    try {
      const data = await materialApi.list(query);
      if (isActive()) setMaterials(data);
    } catch (err) {
      if (isActive()) setError(getErrorMessage(err, 'Could not load your materials.'));
    }
  }, []);

  useEffect(() => {
    let active = true;
    load(debouncedSearch, () => active);
    return () => {
      active = false;
    };
  }, [debouncedSearch, load]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await materialApi.remove(deleteTarget._id);
      setMaterials((list) => list.filter((m) => m._id !== deleteTarget._id));
      toast.success('Material deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Existing material</h1>
          <p className="mt-1 text-sm text-muted">Everything you have uploaded, newest first.</p>
        </div>
        <Link to="/" className="btn-primary self-start sm:self-auto">
          <Plus className="size-4" aria-hidden="true" />
          Upload new
        </Link>
      </header>

      <div className="relative">
        <label htmlFor="material-search" className="sr-only">
          Search materials and topics
        </label>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id="material-search"
          type="search"
          className="input pl-11"
          placeholder="Search by material or topic…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error ? (
        <PageError message={error} onRetry={() => load(debouncedSearch)} />
      ) : materials === null ? (
        <div className="card flex flex-col divide-y divide-line" role="status" aria-label="Loading materials">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 p-5">
              <div className="skeleton size-10 rounded-xl" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="skeleton h-4 w-1/3" />
                <div className="skeleton h-3 w-1/5" />
              </div>
              <div className="skeleton hidden h-10 w-56 md:block" />
            </div>
          ))}
        </div>
      ) : materials.length === 0 ? (
        <div className="card flex flex-col items-center gap-4 px-6 py-12 text-center">
          <img src="/images/learning-journey.png" alt="" className="w-40 rounded-2xl" />
          {debouncedSearch ? (
            <>
              <p className="font-semibold">No results for &ldquo;{debouncedSearch}&rdquo;</p>
              <button type="button" className="btn-secondary" onClick={() => setSearch('')}>
                Clear search
              </button>
            </>
          ) : (
            <>
              <div>
                <p className="text-lg font-bold">Your library is empty</p>
                <p className="mt-1 text-sm text-muted">Upload your first notes to create flashcards and quizzes.</p>
              </div>
              <Link to="/" className="btn-primary">
                Upload material
              </Link>
            </>
          )}
        </div>
      ) : (
        <HistoryTable materials={materials} onQuiz={setQuizFor} onDelete={setDeleteTarget} />
      )}

      <QuizPicker material={quizFor} onClose={() => setQuizFor(null)} />

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete this material?"
        description={deleteTarget ? `"${deleteTarget.title}", its flashcards, quizzes and scores will be removed for good.` : ''}
      >
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </button>
          <button type="button" className="btn bg-danger text-white hover:bg-danger/90" onClick={confirmDelete} disabled={deleting}>
            {deleting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            Delete
          </button>
        </div>
      </Dialog>
    </div>
  );
}
