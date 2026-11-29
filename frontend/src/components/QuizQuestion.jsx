const LETTERS = ['A', 'B', 'C', 'D'];

/** One multiple-choice question rendered as an accessible radio group. */
export default function QuizQuestion({ question, number, selected, onSelect }) {
  const name = `question-${number}`;
  return (
    <fieldset>
      <legend className="text-pretty text-xl font-bold leading-snug sm:text-2xl">{question.question}</legend>
      <div className="mt-6 flex flex-col gap-3">
        {question.options.map((option, index) => {
          const checked = selected === index;
          return (
            <label
              key={index}
              className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 px-4 py-3.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/30 ${
                checked ? 'border-primary bg-primary-soft' : 'border-line bg-surface hover:border-primary/40'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={index}
                checked={checked}
                onChange={() => onSelect(index)}
                className="sr-only"
              />
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                  checked ? 'bg-primary text-white' : 'bg-paper text-muted'
                }`}
                aria-hidden="true"
              >
                {LETTERS[index]}
              </span>
              <span className="text-sm leading-relaxed sm:text-base">{option}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
