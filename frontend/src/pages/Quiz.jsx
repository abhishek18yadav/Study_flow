import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import QuizQuestion from '../components/QuizQuestion';
import PageError from '../components/PageError';
import { quizApi, getErrorMessage } from '../services/api';

export default function Quiz() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [error, setError] = useState('');
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setError('');
    setQuiz(null);
    try {
      const q = await quizApi.get(quizId);
      setQuiz(q);
      setAnswers(new Array(q.questions.length).fill(null));
      setCurrent(0);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load this quiz.'));
    }
  }, [quizId]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <PageError message={error} onRetry={load} />;
  if (!quiz) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-4" role="status" aria-label="Loading quiz">
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-8 w-3/4" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-14" />
        ))}
      </div>
    );
  }

  const total = quiz.questions.length;
  const isLast = current === total - 1;
  const selected = answers[current];
  const answeredCount = answers.filter((a) => a !== null).length;

  function select(optionIndex) {
    setAnswers((prev) => prev.map((a, i) => (i === current ? optionIndex : a)));
  }

  async function submit() {
    if (answers.some((a) => a === null)) {
      const firstMissing = answers.findIndex((a) => a === null);
      setCurrent(firstMissing);
      toast.error(`Please answer question ${firstMissing + 1}.`);
      return;
    }
    setSubmitting(true);
    try {
      const attempt = await quizApi.submit(quizId, answers);
      navigate(`/result/${attempt._id}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <header>
        <Link
          to={`/materials/${quiz.materialId}/flashcards`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to flashcards
        </Link>
        <p className="mt-3 text-sm text-muted">{quiz.materialTitle}</p>
        <h1 className="text-balance text-2xl font-extrabold tracking-tight">{quiz.topicTitle}</h1>

        <div className="mt-5">
          <div className="mb-2 flex justify-between text-sm font-medium">
            <span>
              Question {current + 1} / {total}
            </span>
            <span className="text-muted">{answeredCount} answered</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-line"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={current + 1}
            aria-label="Quiz progress"
          >
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((current + 1) / total) * 100}%` }} />
          </div>
        </div>
      </header>

      <div className="card p-6 sm:p-8">
        <QuizQuestion key={current} question={quiz.questions[current]} number={current + 1} selected={selected} onSelect={select} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <button type="button" className="btn-secondary" onClick={() => setCurrent((c) => c - 1)} disabled={current === 0 || submitting}>
          <ChevronLeft className="size-4" aria-hidden="true" /> Previous
        </button>
        {isLast ? (
          <button type="button" className="btn-primary px-6" onClick={submit} disabled={selected === null || submitting}>
            {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4" aria-hidden="true" />}
            Submit
          </button>
        ) : (
          <button type="button" className="btn-primary px-6" onClick={() => setCurrent((c) => c + 1)} disabled={selected === null}>
            Next <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
