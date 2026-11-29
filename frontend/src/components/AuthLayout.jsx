import Logo from './Logo';

/** Split layout shared by the sign in and sign up pages. */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-pastel-mint p-12 lg:flex">
        <Logo />
        <div className="flex flex-col items-center gap-8">
          <img
            src="/images/learning-journey.png"
            alt="A student climbing a path of books toward a glowing star"
            className="w-full max-w-sm rounded-3xl"
          />
          <blockquote className="max-w-sm text-center">
            <p className="text-balance text-xl font-semibold leading-snug">
              Upload your notes. Learn them one topic at a time.
            </p>
            <p className="mt-2 text-sm text-muted">Flashcards and quizzes made from your own material.</p>
          </blockquote>
        </div>
        <p className="text-xs text-muted">Small steps, every day.</p>
      </aside>

      <div className="flex flex-col items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-pretty text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-center text-sm text-muted">{footer}</p>
        </div>
      </div>
    </div>
  );
}
