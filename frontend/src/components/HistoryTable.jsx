import { Link } from 'react-router-dom';
import { Layers, ListChecks, Trash2, FileText, ImageIcon } from 'lucide-react';

const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

function TopicChips({ topics }) {
  if (!topics.length) return null;
  const shown = topics.slice(0, 3);
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Topics">
      {shown.map((t, i) => (
        <li key={`${t}-${i}`} className="max-w-48 truncate rounded-full bg-pastel-sky px-2.5 py-0.5 text-xs text-ink">
          {t}
        </li>
      ))}
      {topics.length > shown.length && (
        <li className="rounded-full bg-paper px-2.5 py-0.5 text-xs text-muted">+{topics.length - shown.length} more</li>
      )}
    </ul>
  );
}

function MaterialInfo({ material }) {
  const Icon = material.fileType === 'image' ? ImageIcon : FileText;
  return (
    <div className="flex min-w-0 gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-pastel-lavender">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold">{material.title}</p>
        <p className="text-xs text-muted">
          {dateFormat.format(new Date(material.createdAt))} · {material.topics.length} topic
          {material.topics.length === 1 ? '' : 's'}
        </p>
        <TopicChips topics={material.topics} />
      </div>
    </div>
  );
}

function Actions({ material, onQuiz, onDelete }) {
  return (
    <>
      <Link to={`/materials/${material._id}/flashcards`} className="btn-secondary">
        <Layers className="size-4" aria-hidden="true" />
        Flashcards
      </Link>
      <button type="button" className="btn-primary" onClick={() => onQuiz(material)} disabled={!material.quizCount}>
        <ListChecks className="size-4" aria-hidden="true" />
        Quiz
      </button>
      <button
        type="button"
        className="btn-ghost px-3 hover:bg-danger-soft hover:text-danger"
        onClick={() => onDelete(material)}
        aria-label={`Delete ${material.title}`}
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
    </>
  );
}

export default function HistoryTable({ materials, onQuiz, onDelete }) {
  return (
    <div className="card overflow-hidden">
      {/* Desktop table */}
      <table className="hidden w-full text-left text-sm md:table">
        <thead className="border-b border-line bg-paper text-xs uppercase tracking-wide text-muted">
          <tr>
            <th scope="col" className="px-5 py-3 font-semibold">
              Material / Topic
            </th>
            <th scope="col" className="px-5 py-3 text-right font-semibold">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {materials.map((m) => (
            <tr key={m._id} className="transition-colors hover:bg-paper/60">
              <td className="px-5 py-4">
                <MaterialInfo material={m} />
              </td>
              <td className="px-5 py-4">
                <div className="flex items-center justify-end gap-2">
                  <Actions material={m} onQuiz={onQuiz} onDelete={onDelete} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Mobile list */}
      <ul className="divide-y divide-line md:hidden">
        {materials.map((m) => (
          <li key={m._id} className="flex flex-col gap-4 p-4">
            <MaterialInfo material={m} />
            <div className="flex items-center gap-2 [&>a]:flex-1 [&>button:not(:last-child)]:flex-1">
              <Actions material={m} onQuiz={onQuiz} onDelete={onDelete} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
