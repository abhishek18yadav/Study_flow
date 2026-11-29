import { BookOpen } from 'lucide-react';

export default function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-white">
        <BookOpen className="size-5" aria-hidden="true" />
      </span>
      <span className="text-lg font-extrabold tracking-tight text-ink">StudyFlow</span>
    </span>
  );
}
