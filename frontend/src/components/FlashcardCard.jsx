import { Lightbulb } from 'lucide-react';

const PASTELS = ['bg-pastel-mint', 'bg-pastel-peach', 'bg-pastel-lavender', 'bg-pastel-sky', 'bg-pastel-butter'];

/** Square, pastel study card: topic title, key points, and a short example. */
export default function FlashcardCard({ card, index, total, compact = false, footer }) {
  const pastel = PASTELS[index % PASTELS.length];

  return (
    <article
      className={`flex aspect-square w-full flex-col rounded-3xl border border-ink/5 ${pastel} ${
        compact ? 'p-5' : 'p-6 sm:p-8'
      } shadow-[0_8px_30px_-12px_rgba(31,42,42,0.18)]`}
      aria-labelledby={`card-title-${card._id}`}
    >
      <p className="text-xs font-semibold uppercase tracking-widest text-ink/50">
        Topic {index + 1}
        {total ? ` of ${total}` : ''}
      </p>
      <h3
        id={`card-title-${card._id}`}
        className={`mt-1 text-balance font-extrabold leading-tight tracking-tight ${compact ? 'text-lg' : 'text-xl sm:text-2xl'}`}
      >
        {card.topicTitle}
      </h3>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
        <ul className={`flex flex-col gap-2 ${compact ? 'text-sm' : 'text-sm sm:text-base'}`}>
          {card.keyPoints.map((point, i) => (
            <li key={i} className="flex gap-2.5 leading-relaxed text-ink/85">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-ink/60" aria-hidden="true" />
              <span>{point}</span>
            </li>
          ))}
        </ul>

        {card.example && (
          <div className="mt-4 rounded-2xl bg-white/70 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-primary">
              <Lightbulb className="size-3.5" aria-hidden="true" /> Example
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink/85">{card.example}</p>
          </div>
        )}
      </div>

      {footer && <div className="mt-4">{footer}</div>}
    </article>
  );
}
