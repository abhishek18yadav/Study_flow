import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, FileText, ImageIcon, X, Loader2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { materialApi, getErrorMessage } from '../services/api';

const MAX_SIZE = 15 * 1024 * 1024;
const ACCEPT = {
  'application/pdf': 'PDF',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'image/png': 'Image',
  'image/jpeg': 'Image',
  'image/webp': 'Image',
};
const PROCESSING_STEPS = [
  'Reading your file…',
  'Finding topics and headings…',
  'Writing flashcards…',
  'Building 10-question quizzes…',
  'Almost there…',
];

const formatSize = (bytes) =>
  bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export default function UploadBox() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [title, setTitle] = useState('');
  const [dragging, setDragging] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | uploading | processing
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');

  // Object URL for image previews, revoked when the file changes.
  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Cycle the processing messages while the server works.
  useEffect(() => {
    if (phase !== 'processing') return undefined;
    setStep(0);
    const id = setInterval(() => setStep((s) => Math.min(s + 1, PROCESSING_STEPS.length - 1)), 3500);
    return () => clearInterval(id);
  }, [phase]);

  function pick(candidate) {
    setError('');
    if (!candidate) return;
    if (!ACCEPT[candidate.type]) {
      setError('That file type is not supported. Please choose a PDF, DOCX, PNG, JPG or WEBP file.');
      return;
    }
    if (candidate.size > MAX_SIZE) {
      setError(`That file is ${formatSize(candidate.size)}. The limit is 15 MB.`);
      return;
    }
    setFile(candidate);
    if (!title) setTitle(candidate.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
  }

  function clearFile() {
    setFile(null);
    setTitle('');
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) return;
    setError('');
    setPhase('uploading');
    setProgress(0);
    try {
      const { material, topicCount } = await materialApi.upload(file, {
        title: title.trim(),
        onUploadProgress: (evt) => {
          const pct = evt.total ? Math.round((evt.loaded / evt.total) * 100) : 0;
          setProgress(pct);
          if (pct >= 100) setPhase('processing');
        },
      });
      toast.success(`Created ${topicCount} topic${topicCount === 1 ? '' : 's'} from "${material.title}"`);
      navigate(`/materials/${material._id}/flashcards`);
    } catch (err) {
      setError(getErrorMessage(err, 'Upload failed. Please try again.'));
      setPhase('idle');
    }
  }

  const busy = phase !== 'idle';
  const kind = file ? ACCEPT[file.type] : null;

  return (
    <form onSubmit={handleSubmit} className="card p-5 sm:p-6" aria-busy={busy}>
      {!file ? (
        <label
          htmlFor="material-file"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pick(e.dataTransfer.files?.[0]);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
            dragging ? 'border-primary bg-primary-soft' : 'border-line bg-paper hover:border-primary/50'
          }`}
        >
          <span className="flex size-14 items-center justify-center rounded-2xl bg-pastel-mint text-primary">
            <UploadCloud className="size-7" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold">Drop your study material here</span>
          <span className="text-sm text-muted">
            or <span className="font-semibold text-primary underline underline-offset-4">browse files</span>
          </span>
          <span className="text-xs text-muted">PDF, DOCX, PNG, JPG or WEBP · up to 15 MB</span>
          <input
            ref={inputRef}
            id="material-file"
            type="file"
            accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
            className="sr-only"
            onChange={(e) => pick(e.target.files?.[0])}
          />
        </label>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-4 rounded-2xl bg-paper p-3">
            {previewUrl ? (
              <img src={previewUrl} alt="Preview of the selected image" className="size-16 rounded-xl object-cover" />
            ) : (
              <span className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-pastel-lavender text-ink">
                {kind === 'Image' ? <ImageIcon className="size-7" aria-hidden="true" /> : <FileText className="size-7" aria-hidden="true" />}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{file.name}</p>
              <p className="text-xs text-muted">
                {kind} · {formatSize(file.size)}
              </p>
            </div>
            {!busy && (
              <button type="button" onClick={clearFile} className="btn-ghost p-2" aria-label="Remove selected file">
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div>
            <label htmlFor="material-title" className="mb-1.5 block text-sm font-medium">
              Title <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="material-title"
              className="input"
              value={title}
              maxLength={140}
              disabled={busy}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Biology – Cell Structure"
            />
          </div>

          {busy && (
            <div className="rounded-2xl bg-primary-soft p-4" role="status" aria-live="polite">
              <div className="mb-2 flex items-center justify-between text-sm font-medium text-primary">
                <span className="flex items-center gap-2">
                  {phase === 'uploading' ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="size-4 animate-pulse" aria-hidden="true" />
                  )}
                  {phase === 'uploading' ? 'Uploading…' : PROCESSING_STEPS[step]}
                </span>
                {phase === 'uploading' && <span>{progress}%</span>}
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white">
                <div
                  className={`h-full rounded-full bg-primary transition-all ${phase === 'processing' ? 'w-full animate-pulse' : ''}`}
                  style={phase === 'uploading' ? { width: `${progress}%` } : undefined}
                />
              </div>
              {phase === 'processing' && (
                <p className="mt-2 text-xs text-muted">Large files can take up to a minute. Please keep this tab open.</p>
              )}
            </div>
          )}

          <button type="submit" className="btn-primary w-full py-3" disabled={busy}>
            {busy ? 'Working on it…' : 'Create flashcards & quizzes'}
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
