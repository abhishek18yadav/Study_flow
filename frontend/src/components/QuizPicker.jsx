import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Trophy } from 'lucide-react';
import Dialog from './Dialog';
import { materialApi, getErrorMessage } from '../services/api';

/** Lets the learner choose which topic quiz to take for a material. */
export default function QuizPicker({ material, onClose }) {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!material) return undefined;
    let active = true;
    setQuizzes(null);
    setError('');
    materialApi
      .quizzes(material._id)
      .then((data) => {
        if (!active) return;
        if (data.quizzes.length === 1) navigate(`/quiz/${data.quizzes[0]._id}`);
        else setQuizzes(data.quizzes);
      })
      .catch((err) => active && setError(getErrorMessage(err)));
    return () => {
      active = false;
    };
  }, [material, navigate]);

  return (
    <Dialog
      open={Boolean(material)}
      onClose={onClose}
      title="Choose a topic quiz"
      description={material ? `Each topic in "${material.title}" has its own 10-question quiz.` : ''}
    >
      {error && <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}

      {!quizzes && !error && (
        <div className="flex flex-col gap-2" role="status" aria-label="Loading quizzes">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-14" />
          ))}
        </div>
      )}

      {quizzes && (
        <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto">
          {quizzes.map((quiz, index) => (
            <li key={quiz._id}>
              <button
                type="button"
                onClick={() => navigate(`/quiz/${quiz._id}`)}
                className="flex w-full items-center gap-3 rounded-xl border border-line px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-primary-soft"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-pastel-butter text-xs font-bold">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{quiz.topicTitle}</span>
                  <span className="flex items-center gap-1 text-xs text-muted">
                    {quiz.bestScore !== null ? (
                      <>
                        <Trophy className="size-3" aria-hidden="true" /> Best {quiz.bestScore}/10
                      </>
                    ) : (
                      'Not attempted yet'
                    )}
                  </span>
                </span>
                <ChevronRight className="size-4 text-muted" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
