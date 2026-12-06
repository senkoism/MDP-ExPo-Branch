import { FileText, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { POST_TYPE_OPTIONS, PRODI_LIST, STRINGS } from '../lib/strings';
import type { PostType } from '../types/post';
import type { User } from '../types/user';
import { TagChip } from './TagChip';
import { Button } from './ui/button';
import { Input, Select, Textarea } from './ui/input';
import { useToast } from './ui/toast';

export interface InputPostValues {
  type: PostType;
  title: string;
  description: string;
  tags: string[];
  repoUrl?: string;
  collaboratorIds: string[];
  mediaUrl?: string;
}

export interface InputPostModalProps {
  open: boolean;
  initialType?: PostType;
  internalUsers: User[];
  currentUserId?: string;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onSubmit: (values: InputPostValues) => Promise<void>;
}

function getAcceptByType(type: PostType): string {
  switch (type) {
    case 'photo':
    case 'app':
      return 'image/*';
    case 'video':
      return 'video/*';
    case 'paper':
      return '.pdf,application/pdf';
  }
}

export function InputPostModal({
  open,
  initialType = 'app',
  internalUsers,
  currentUserId,
  returnFocusRef,
  onClose,
  onSubmit,
}: InputPostModalProps) {
  const { showToast } = useToast();
  const dialogRef = useRef<HTMLDivElement>(null);

  const [type, setType] = useState<PostType>(initialType);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tagsRaw, setTagsRaw] = useState('if');
  const [repoUrl, setRepoUrl] = useState('');
  const [collaboratorIds, setCollaboratorIds] = useState<string[]>([]);
  const [mediaUrl, setMediaUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Body scroll lock, Escape close, focus trap, and focus restoration
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const dialogEl = dialogRef.current;
    const focusables = dialogEl?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    focusables?.[0]?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && focusables && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      returnFocusRef?.current?.focus();
    };
  }, [open, onClose, returnFocusRef]);

  if (!open) return null;

  const candidates = internalUsers.filter(
    (u) => u.role === 'internal' && u._id !== currentUserId
  );

  const parsedTags = tagsRaw
    .split(',')
    .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
    .filter(Boolean);

  const toggleProdiTag = (prodi: string) => {
    const key = prodi.toLowerCase();
    const next = parsedTags.includes(key)
      ? parsedTags.filter((t) => t !== key)
      : [...parsedTags, key];
    setTagsRaw(next.join(', '));
  };

  const toggleCollaborator = (uid: string) => {
    setCollaboratorIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleAiSuggest = () => {
    setAiLoading(true);
    setError('');
    window.setTimeout(() => {
      try {
        if (!description.trim()) {
          setDescription(
            `Karya ${type} "${title.trim() || 'Mahasiswa MDP'}" untuk mendukung kolaborasi dan inovasi di lingkungan Universitas MDP.`
          );
        }
        const merged = Array.from(new Set([...parsedTags, 'mdp', type]));
        setTagsRaw(merged.join(', '));
      } catch {
        setError(STRINGS.modal.aiFallbackError);
      } finally {
        setAiLoading(false);
      }
    }, 350);
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setTagsRaw('if');
    setRepoUrl('');
    setCollaboratorIds([]);
    setMediaUrl('');
    setFileName('');
    setError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError(STRINGS.modal.titleRequired);
      return;
    }
    if (!description.trim()) {
      setError(STRINGS.modal.descRequired);
      return;
    }
    if (repoUrl.trim() && !/^https:\/\/github\.com\/[^/]+\/[^/]+/.test(repoUrl.trim())) {
      setError(STRINGS.modal.repoInvalid);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        type,
        title: title.trim(),
        description: description.trim(),
        tags: Array.from(new Set(parsedTags)),
        repoUrl: repoUrl.trim() || undefined,
        collaboratorIds,
        mediaUrl: mediaUrl || undefined,
      });
      resetForm();
      onClose();
      showToast(STRINGS.modal.uploadSuccess);
    } catch {
      setError(STRINGS.modal.uploadError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 min-[720px]:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="input-post-modal-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="flex h-dvh w-full flex-col bg-[var(--surface)] shadow-[var(--shadow)] min-[720px]:h-auto min-[720px]:max-h-[90dvh] min-[720px]:max-w-[640px] min-[720px]:rounded-[16px_16px_0_16px] min-[720px]:border-[3px] min-[720px]:border-[var(--line)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
          <h2 id="input-post-modal-title" className="font-heading text-[22px] font-bold text-[var(--text)]">
            {STRINGS.modal.title}
          </h2>
          <Button
            variant="ghost"
            size="iconSm"
            aria-label={STRINGS.modal.closeLabel}
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
          <Select
            id="modal-post-type"
            label={STRINGS.modal.typeLabel}
            value={type}
            onChange={(e) => {
              setType(e.target.value as PostType);
              setMediaUrl('');
              setFileName('');
            }}
          >
            {POST_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="modal-post-file" className="text-[14px] font-medium text-[var(--text)]">
              {STRINGS.modal.fileLabel}
            </label>
            <input
              id="modal-post-file"
              type="file"
              accept={getAcceptByType(type)}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setFileName(file.name);
                setMediaUrl(URL.createObjectURL(file));
              }}
              className="rounded-[12px] border-[1.5px] border-dashed border-[var(--line)] bg-[var(--bg)] p-3 text-[14px] text-[var(--muted)]"
            />
            <p className="text-[13px] text-[var(--muted)]">{STRINGS.modal.fileHint}</p>

            {mediaUrl && (
              <div className="mt-1 overflow-hidden rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-2">
                {type === 'video' ? (
                  <video src={mediaUrl} controls className="max-h-40 w-full rounded-[8px]" />
                ) : type === 'paper' ? (
                  <div className="flex items-center gap-2 text-[14px] text-[var(--text)]">
                    <FileText className="h-5 w-5 text-[var(--hi)]" />
                    <span className="truncate">{fileName}</span>
                  </div>
                ) : (
                  <img
                    src={mediaUrl}
                    alt={fileName || 'Pratinjau'}
                    className="max-h-40 w-full rounded-[8px] object-cover"
                  />
                )}
              </div>
            )}
          </div>

          <Input
            id="modal-post-title"
            label={STRINGS.modal.titleLabel}
            placeholder={STRINGS.modal.titlePlaceholder}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="modal-post-desc" className="text-[14px] font-medium text-[var(--text)]">
                {STRINGS.modal.descLabel}
              </label>
              <Button
                type="button"
                variant="accent"
                size="sm"
                disabled={aiLoading}
                onClick={handleAiSuggest}
              >
                <Sparkles className="h-4 w-4" />
                <span>{aiLoading ? STRINGS.modal.aiLoading : STRINGS.modal.aiSuggest}</span>
              </Button>
            </div>
            <Textarea
              id="modal-post-desc"
              placeholder={STRINGS.modal.descPlaceholder}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Input
              id="modal-post-tags"
              label={STRINGS.modal.tagsLabel}
              placeholder={STRINGS.modal.tagsPlaceholder}
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
            />
            <p className="text-[13px] text-[var(--muted)]">{STRINGS.modal.prodiHint}</p>
            <div className="flex flex-wrap gap-2">
              {PRODI_LIST.map((prodi) => (
                <TagChip
                  key={prodi}
                  tag={prodi}
                  selected={parsedTags.includes(prodi.toLowerCase())}
                  onClick={() => toggleProdiTag(prodi)}
                />
              ))}
            </div>
          </div>

          <Input
            id="modal-post-repo"
            type="url"
            label={STRINGS.modal.repoLabel}
            placeholder={STRINGS.modal.repoPlaceholder}
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
          />

          {candidates.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-[14px] font-medium text-[var(--text)]">
                {STRINGS.modal.collabLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {candidates.map((candidate) => (
                  <TagChip
                    key={candidate._id}
                    tag={candidate.name}
                    raw
                    selected={collaboratorIds.includes(candidate._id)}
                    onClick={() => toggleCollaborator(candidate._id)}
                  />
                ))}
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="text-[14px] font-medium text-[var(--text)]">
              {error}
            </p>
          )}

          {/* Footer */}
          <div className="mt-2 flex justify-end gap-2.5 border-t border-[var(--line)] pt-4">
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              {STRINGS.modal.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? STRINGS.modal.submitting : STRINGS.modal.submit}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
