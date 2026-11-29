import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, X, RotateCcw, Library, Layers } from 'lucide-react';
import PageError from '../components/PageError';
import { quizApi, getErrorMessage } from '../services/api';

/** Score bands from the spec: <5 Retry, 5–7 Good, 8–10 Very Good. */
function remarkFor(score) {
  if (score < 5) return { label: 'Retry', text: 'Review the flashcard and give it another go.', tone: 'bg-pastel-peach', ring: 'text-accent' };
  if (score <= 7) return { label: 'Good', text: 'Nice work! A little more practice and you\u2019ve got it.', tone: 'bg-pastel-sky', ring: 'text-sky-600' };
  return { label: 'Very Good', text: 'Excellent! You really know this topic.', tone: 'bg-pastel-mint', ring: 'text-primary' };
}

function ScoreRing({ score, total, className }) {
  const r = 54;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - score / total);
  return (
    <div className="relative size-44">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="white" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${className} transition-all duration-700`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-5xl font-extrabold tracking-tight">{score}</span>
        <span className="text-sm font-medium text-muted">out of {total}</span>
      </div>
    </div>
  );
}

export default function Result() {
  const { attemptId } = useParams();
  const [attempt, setAttempt] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setAttempt(await quizApi.attempt(attemptId));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load this result.'));
    }
  }, [attemptId]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <PageError message={error} onRetry={load} />;
  if (!attempt) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4" role="status" aria-label="Loading result">
        <div className="skeleton size-44 rounded-full" />
        <div className="skeleton h-8 w-40" />
      </div>
    );
  }

  const remark = remarkFor(attempt.score);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <section className={`flex flex-col items-center gap-5 rounded-3xl ${remark.tone} px-6 py-10 text-center`}>
        <p className="text-sm font-medium text-muted">{attempt.topicTitle}</p>
        <ScoreRing score={attempt.score} total={attempt.total} className={remark.ring} />
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{remark.label}</h1>
          <p className="mt-1 text-pretty text-sm text-ink/75">{remark.text}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {attempt.score < 5 && (
            <Link to={`/quiz/${attempt.quizId}`} className="btn-primary">
              <RotateCcw className="size-4" aria-hidden="true" /> Retry quiz
            </Link>
          )}
          {attempt.materialId && (
            <Link to={`/materials/${attempt.materialId}/flashcards`} className="btn-secondary">
              <Layers className="size-4" aria-hidden="true" /> Review flashcards
            </Link>
          )}
          <Link to="/materials" className="btn-secondary">
            <Library className="size-4" aria-hidden="true" /> Back to Existing Material
          </Link>
        </div>
      </section>

      {attempt.review.length > 0 && (
        <section aria-labelledby="review-heading">
          <h2 id="review-heading" className="text-lg font-bold">
            Review your answers
          </h2>
          <ol className="mt-4 flex flex-col gap-3">
            {attempt.review.map((item, i) => {
              const correct = item.selectedIndex === item.correctIndex;
              return (
                <li key={i} className="card p-5">
                  <div className="flex gap-3">
                    <span
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full ${
                        correct ? 'bg-primary-soft text-primary' : 'bg-danger-soft text-danger'
                      }`}
                    >
                      {correct ? <Check className="size-4" aria-hidden="true" /> : <X className="size-4" aria-hidden="true" />}
                      <span className="sr-only">{correct ? 'Correct' : 'Incorrect'}</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold leading-snug">
                        {i + 1}. {item.question}
                      </p>
                      <p className="mt-2 text-sm">
                        <span className="text-muted">Correct answer: </span>
                        <span className="font-medium">{item.options[item.correctIndex]}</span>
                      </p>
                      {!correct && (
                        <p className="mt-1 text-sm">
                          <span className="text-muted">Your answer: </span>
                          <span className="text-danger">{item.options[item.selectedIndex] ?? 'No answer'}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
