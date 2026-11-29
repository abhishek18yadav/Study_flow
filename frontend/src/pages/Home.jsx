import { Link } from 'react-router-dom';
import { ArrowRight, Layers, ListChecks, Upload } from 'lucide-react';
import UploadBox from '../components/UploadBox';
import { useAuth } from '../context/AuthContext';

const steps = [
  { icon: Upload, title: 'Upload', text: 'Add a PDF, Word document or a photo of your notes.', tone: 'bg-pastel-mint' },
  { icon: Layers, title: 'Review', text: 'Read one square flashcard per topic.', tone: 'bg-pastel-peach' },
  { icon: ListChecks, title: 'Quiz', text: 'Test yourself with 10 questions per topic.', tone: 'bg-pastel-lavender' },
];

export default function Home() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0];

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
      <section className="flex flex-col gap-8 lg:pt-6">
        <div>
          <p className="text-sm font-semibold text-primary">Hi {firstName},</p>
          <h1 className="mt-2 text-balance text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
            What would you like to learn today?
          </h1>
          <p className="mt-4 max-w-md text-pretty leading-relaxed text-muted">
            StudyFlow splits your material into topics, then builds a flashcard and a quiz for each one so you can learn
            step by step.
          </p>
        </div>

        <ol className="flex flex-col gap-3">
          {steps.map(({ icon: Icon, title, text, tone }, i) => (
            <li key={title} className="flex items-center gap-4">
              <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${tone}`}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <p className="text-sm">
                <span className="font-semibold">
                  {i + 1}. {title}
                </span>{' '}
                <span className="text-muted">{text}</span>
              </p>
            </li>
          ))}
        </ol>

        <Link to="/materials" className="btn-secondary self-start">
          View existing material
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </section>

      <section aria-labelledby="upload-heading">
        <h2 id="upload-heading" className="sr-only">
          Upload study material
        </h2>
        <UploadBox />
      </section>
    </div>
  );
}
