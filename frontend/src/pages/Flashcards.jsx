import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, GalleryHorizontal, LayoutGrid, ListChecks, ExternalLink } from 'lucide-react';
import FlashcardCard from '../components/FlashcardCard';
import PageError from '../components/PageError';
import { materialApi, getErrorMessage } from '../services/api';

export default function Flashcards() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [view, setView] = useState('carousel');
  const [index, setIndex] = useState(0);

  const load = useCallback(async () => {
    setError('');
    setData(null);
    try {
      const [cards, quizzes] = await Promise.all([materialApi.flashcards(id), materialApi.quizzes(id)]);
      const quizByTopic = new Map(quizzes.quizzes.map((q) => [String(q.topicId), q._id]));
      setData({ material: cards.material, flashcards: cards.flashcards, quizByTopic });
      setIndex(0);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load these flashcards.'));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const total = data?.flashcards.length ?? 0;
  const go = useCallback((delta) => setIndex((i) => Math.min(Math.max(i + delta, 0), Math.max(total - 1, 0))), [total]);

  // Arrow-key navigation in carousel mode.
  useEffect(() => {
    if (view !== 'carousel' || !total) return undefined;
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, total, go]);

  if (error) return <PageError message={error} onRetry={load} />;

  if (!data) {
    return (
      <div className="flex flex-col items-center gap-6" role="status" aria-label="Loading flashcards">
        <div className="skeleton h-8 w-64" />
        <div className="skeleton aspect-square w-full max-w-md rounded-3xl" />
      </div>
    );
  }

  const { material, flashcards, quizByTopic } = data;
  const quizLink = (card) => {
    const quizId = quizByTopic.get(String(card._id));
    return quizId ? (
      <Link to={`/quiz/${quizId}`} className="btn-primary w-full">
        <ListChecks className="size-4" aria-hidden="true" />
        Take quiz on this topic
      </Link>
    ) : null;
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Link to="/materials" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
            <ArrowLeft className="size-4" aria-hidden="true" /> Existing material
          </Link>
          <h1 className="mt-2 text-balance text-3xl font-extrabold tracking-tight">{material.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted">
            {total} flashcard{total === 1 ? '' : 's'}
            {material.cloudinaryUrl && (
              <a
                href={material.cloudinaryUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                Original file <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            )}
          </p>
        </div>

        <div className="flex self-start rounded-xl border border-line bg-surface p-1 sm:self-auto" role="group" aria-label="View mode">
          {[
            { key: 'carousel', label: 'One by one', icon: GalleryHorizontal },
            { key: 'grid', label: 'Grid', icon: LayoutGrid },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => setView(key)}
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                view === key ? 'bg-primary text-white' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </header>

      {view === 'carousel' ? (
        <section className="flex flex-col items-center gap-6" aria-roledescription="carousel" aria-label="Flashcards">
          <div className="w-full max-w-md" aria-live="polite">
            <FlashcardCard card={flashcards[index]} index={index} total={total} footer={quizLink(flashcards[index])} />
          </div>

          <div className="flex w-full max-w-md items-center justify-between gap-4">
            <button type="button" className="btn-secondary" onClick={() => go(-1)} disabled={index === 0}>
              <ChevronLeft className="size-4" aria-hidden="true" /> Previous
            </button>
            <div className="flex flex-wrap justify-center gap-1.5">
              {flashcards.map((card, i) => (
                <button
                  key={card._id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Go to topic ${i + 1}: ${card.topicTitle}`}
                  aria-current={i === index}
                  className={`h-2 rounded-full transition-all ${i === index ? 'w-6 bg-primary' : 'w-2 bg-line hover:bg-muted/40'}`}
                />
              ))}
            </div>
            <button type="button" className="btn-secondary" onClick={() => go(1)} disabled={index === total - 1}>
              Next <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
          <p className="text-xs text-muted">Tip: use the left and right arrow keys.</p>
        </section>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {flashcards.map((card, i) => (
            <li key={card._id}>
              <FlashcardCard card={card} index={i} total={total} compact footer={quizLink(card)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
