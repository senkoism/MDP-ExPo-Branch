import {
  FileText,
  GitBranch,
  Hash,
  Link as LinkIcon,
  Loader2,
  Paperclip,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { LIMITS, POST_TYPE_LABELS, PRODI_TAGS, UI_STRINGS } from '../lib/constants';
import { generateDraft, type AiDraftOutput } from '../lib/mockAi';
import { derivePostType } from '../lib/postType';
import { formatTag } from '../lib/utils';
import { postSchema } from '../lib/validators';
import type { PostMedia } from '../types/post';
import { LinkCard } from './LinkCard';
import { PostTypeIcon } from './PostItem';
import { TagChip } from './TagChip';
import { UserAvatar } from './UserAvatar';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Dialog } from './ui/dialog';
import { useToast } from './ui/toast';

const ACCEPT_ALL_MEDIA = 'image/jpeg,image/png,image/webp,video/mp4,video/webm,.pdf,application/pdf';

function detectResourceType(file: File): PostMedia['resourceType'] | null {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    return 'raw';
  }
  if (file.type.startsWith('video/')) {
    return 'video';
  }
  if (file.type.startsWith('image/')) {
    return 'image';
  }
  return null;
}

export function ComposerDialog() {
  const {
    user,
    users,
    composerOpen,
    editingPost,
    closeComposer,
    createPost,
    updatePost,
  } = useAuth();
  const { showToast } = useToast();

  if (!composerOpen || !user) return null;

  return (
    <ComposerDialogInner
      key={editingPost?._id ?? 'new'}
      user={user}
      users={users}
      editingPost={editingPost}
      closeComposer={closeComposer}
      createPost={createPost}
      updatePost={updatePost}
      showToast={showToast}
    />
  );
}

interface InnerProps {
  user: NonNullable<ReturnType<typeof useAuth>['user']>;
  users: ReturnType<typeof useAuth>['users'];
  editingPost: ReturnType<typeof useAuth>['editingPost'];
  closeComposer: () => void;
  createPost: ReturnType<typeof useAuth>['createPost'];
  updatePost: ReturnType<typeof useAuth>['updatePost'];
  showToast: (msg: string) => void;
}

function ComposerDialogInner({
  user,
  users,
  editingPost,
  closeComposer,
  createPost,
  updatePost,
  showToast,
}: InnerProps) {
  const isEditMode = Boolean(editingPost);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(editingPost?.title ?? '');
  const [description, setDescription] = useState(editingPost?.description ?? '');
  const [media, setMedia] = useState<PostMedia[]>(editingPost?.media ?? []);
  const [repoUrl, setRepoUrl] = useState(editingPost?.repoUrl ?? '');
  const [projectUrl, setProjectUrl] = useState(editingPost?.projectUrl ?? '');
  const [tags, setTags] = useState<string[]>(editingPost?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [collaboratorIds, setCollaboratorIds] = useState<string[]>(
    editingPost?.collaborators.map((c) => c._id) ?? []
  );
  const [collabQuery, setCollabQuery] = useState('');

  const [showRepo, setShowRepo] = useState(Boolean(editingPost?.repoUrl));
  const [showProject, setShowProject] = useState(Boolean(editingPost?.projectUrl));
  const [showTags, setShowTags] = useState((editingPost?.tags.length ?? 0) > 0);
  const [showCollab, setShowCollab] = useState((editingPost?.collaborators.length ?? 0) > 0);

  const [aiOpen, setAiOpen] = useState(false);
  const [aiContext, setAiContext] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [pendingDraft, setPendingDraft] = useState<AiDraftOutput | null>(null);

  const [attachmentHint, setAttachmentHint] = useState('');
  const [discardOpen, setDiscardOpen] = useState(false);
  const [error, setError] = useState('');

  const hasAttachmentOrLink =
    media.length > 0 || Boolean(repoUrl.trim()) || Boolean(projectUrl.trim());
  const derivedType = derivePostType({
    media,
    repoUrl: repoUrl.trim() || undefined,
    projectUrl: projectUrl.trim() || undefined,
  });

  const isDirty =
    title !== (editingPost?.title ?? '') ||
    description !== (editingPost?.description ?? '') ||
    repoUrl !== (editingPost?.repoUrl ?? '') ||
    projectUrl !== (editingPost?.projectUrl ?? '') ||
    media.length !== (editingPost?.media.length ?? 0);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDirty) {
          setDiscardOpen(true);
        } else {
          closeComposer();
        }
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isDirty, closeComposer]);

  const handleCloseAttempt = () => {
    if (isDirty) {
      setDiscardOpen(true);
    } else {
      closeComposer();
    }
  };

  const handleFilesSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setAttachmentHint('');
    const detected = files.map(detectResourceType);
    if (detected.some((k) => k === null)) {
      setAttachmentHint(UI_STRINGS.composer.attachmentOneKindHint);
      return;
    }

    const firstNewKind = detected[0] as PostMedia['resourceType'];
    if (detected.some((k) => k !== firstNewKind)) {
      setAttachmentHint(UI_STRINGS.composer.attachmentOneKindHint);
      return;
    }

    if (media.length > 0 && media[0].resourceType !== firstNewKind) {
      setAttachmentHint(UI_STRINGS.composer.attachmentOneKindHint);
      return;
    }

    if (firstNewKind === 'video' || firstNewKind === 'raw') {
      if (media.length > 0 || files.length > 1) {
        setAttachmentHint(UI_STRINGS.composer.attachmentOneKindHint);
        return;
      }
      const file = files[0];
      setMedia([
        {
          url: URL.createObjectURL(file),
          publicId: `mock-${Date.now()}`,
          resourceType: firstNewKind,
        },
      ]);
      return;
    }

    // Images: up to 4
    const remainingSlots = LIMITS.maxImages - media.length;
    if (remainingSlots <= 0) {
      setAttachmentHint(`Maksimal ${LIMITS.maxImages} gambar per postingan`);
      return;
    }

    const added: PostMedia[] = files.slice(0, remainingSlots).map((file, idx) => ({
      url: URL.createObjectURL(file),
      publicId: `mock-${Date.now()}-${idx}`,
      resourceType: 'image',
    }));
    setMedia((prev) => [...prev, ...added]);
  };

  const addTag = (raw: string) => {
    const clean = raw.trim().toLowerCase().replace(/^#/, '');
    if (!clean || tags.includes(clean) || tags.length >= LIMITS.tagsMax) return;
    setTags((prev) => [...prev, clean]);
    setTagInput('');
  };

  const toggleProdiTag = (prodi: string) => {
    const clean = prodi.toLowerCase();
    if (tags.includes(clean)) {
      setTags((prev) => prev.filter((t) => t !== clean));
    } else if (tags.length < LIMITS.tagsMax) {
      setTags((prev) => [...prev, clean]);
    }
  };

  const internalCandidates = users.filter(
    (u) =>
      u.role === 'internal' &&
      u._id !== user._id &&
      u.name.toLowerCase().includes(collabQuery.trim().toLowerCase())
  );

  const applyDraft = (draft: AiDraftOutput) => {
    setTitle(draft.title);
    setDescription(draft.description);
    setTags(draft.tags);
    if (draft.tags.length > 0) setShowTags(true);
  };

  const handleGenerateDraft = async () => {
    const trimmed = aiContext.trim();
    if (trimmed.length < 10 || trimmed.length > 500) {
      setAiError(UI_STRINGS.composer.aiContextLengthError);
      return;
    }

    setAiError('');
    setAiLoading(true);
    try {
      const draft = await generateDraft({
        context: trimmed,
        title: title.trim() || undefined,
        description: description.trim() || undefined,
      });

      const hasExistingContent =
        Boolean(title.trim()) || Boolean(description.trim()) || tags.length > 0;
      if (hasExistingContent) {
        setPendingDraft(draft);
      } else {
        applyDraft(draft);
      }
    } catch {
      showToast(UI_STRINGS.composer.aiFailed);
    } finally {
      setAiLoading(false);
    }
  };

  const validation = postSchema.safeParse({
    title,
    description,
    tags,
    mediaKinds: media.map((m) => m.resourceType),
    repoUrl: repoUrl.trim() || undefined,
    projectUrl: projectUrl.trim() || undefined,
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validation.success) {
      setError(validation.error.issues[0]?.message ?? 'Periksa kembali input Anda');
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      tags,
      repoUrl: repoUrl.trim() || undefined,
      projectUrl: projectUrl.trim() || undefined,
      collaboratorIds,
      media,
    };

    if (isEditMode && editingPost) {
      updatePost(editingPost._id, payload);
      showToast(UI_STRINGS.composer.updatedToast);
    } else {
      createPost(payload);
      showToast(UI_STRINGS.composer.createdToast);
    }
    closeComposer();
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEditMode ? UI_STRINGS.post.edit : UI_STRINGS.nav.createPostAria}
        onClick={handleCloseAttempt}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 min-[720px]:p-5"
      >
        <form
          onSubmit={handleSubmit}
          onClick={(e) => e.stopPropagation()}
          className="flex h-dvh w-full flex-col bg-[var(--surface)] shadow-[var(--shadow)] min-[720px]:h-auto min-[720px]:max-h-[90dvh] min-[720px]:max-w-[560px] min-[720px]:rounded-[16px] min-[720px]:border min-[720px]:border-[var(--line)]"
        >
          {/* Top row */}
          <div className="flex items-center justify-between px-4 pt-3">
            <Button
              variant="ghost"
              size="iconSm"
              aria-label={UI_STRINGS.composer.closeAria}
              onClick={handleCloseAttempt}
            >
              <X className="h-5 w-5" />
            </Button>
            {isEditMode && (
              <span className="text-[13px] text-[var(--muted)]">
                {UI_STRINGS.composer.editMediaLocked}
              </span>
            )}
          </div>

          {/* Body */}
          <div className="flex flex-1 gap-3 overflow-y-auto px-4 py-3">
            <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="md" />

            <div className="min-w-0 flex-1 space-y-2.5">
              {/* 1. Title */}
              <input
                type="text"
                maxLength={LIMITS.titleMax}
                placeholder={UI_STRINGS.composer.titlePlaceholder}
                aria-label={UI_STRINGS.composer.titlePlaceholder}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border-0 bg-transparent py-1 font-heading text-[20px] font-bold text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
              />

              {/* 2. Description */}
              <textarea
                maxLength={LIMITS.descriptionMax}
                placeholder={UI_STRINGS.composer.descPlaceholder}
                aria-label={UI_STRINGS.composer.descPlaceholder}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-[96px] w-full resize-none border-0 bg-transparent text-[16px] text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
              />

              {/* 3. AI draft panel */}
              {aiOpen && (
                <div className="space-y-2 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-3">
                  <textarea
                    maxLength={500}
                    placeholder={UI_STRINGS.composer.aiContextPlaceholder}
                    aria-label={UI_STRINGS.composer.aiContextPlaceholder}
                    value={aiContext}
                    onChange={(e) => setAiContext(e.target.value)}
                    className="min-h-[72px] w-full resize-none rounded-[8px] border border-[var(--line)] bg-[var(--surface)] p-2.5 text-[14px] text-[var(--text)] placeholder:text-[var(--muted)]"
                  />
                  {aiError && (
                    <p role="alert" className="text-[13px] text-[var(--text)]">
                      {aiError}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] text-[var(--muted)]">
                      {UI_STRINGS.composer.aiNote}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={aiLoading}
                      onClick={handleGenerateDraft}
                    >
                      {aiLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>{UI_STRINGS.composer.aiGenerateBtn}</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* 4. Attachment previews */}
              {attachmentHint && (
                <p role="status" className="text-[13px] font-medium text-[var(--muted)]">
                  {attachmentHint}
                </p>
              )}

              {media.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {media.map((m, idx) => (
                    <div
                      key={m.publicId || idx}
                      className="relative overflow-hidden rounded-[12px] border border-[var(--line)] bg-[var(--bg)]"
                    >
                      {m.resourceType === 'video' ? (
                        <video src={m.url} controls className="h-32 w-full object-cover" />
                      ) : m.resourceType === 'raw' ? (
                        <div className="flex h-16 items-center gap-2 px-3 text-[14px]">
                          <FileText className="h-5 w-5 text-[var(--hi)]" />
                          <span className="truncate">Dokumen.pdf</span>
                        </div>
                      ) : (
                        <img src={m.url} alt="" className="h-32 w-full object-cover" />
                      )}
                      {!isEditMode && (
                        <button
                          type="button"
                          aria-label="Hapus lampiran"
                          onClick={() => {
                            setMedia((prev) => prev.filter((_, i) => i !== idx));
                            setAttachmentHint('');
                          }}
                          className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-[var(--text)] text-[var(--bg)] cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* 5. Optional toggled inputs */}
              {showRepo && (
                <div className="space-y-1.5">
                  <input
                    type="url"
                    placeholder={UI_STRINGS.composer.repoPlaceholder}
                    aria-label={UI_STRINGS.composer.repoAria}
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    className="h-[40px] w-full rounded-[12px] border border-[var(--line)] bg-[var(--bg)] px-3 text-[14px] text-[var(--text)] placeholder:text-[var(--muted)]"
                  />
                  {repoUrl.trim() && <LinkCard kind="repo" url={repoUrl.trim()} />}
                </div>
              )}

              {showProject && (
                <div className="space-y-1.5">
                  <input
                    type="url"
                    placeholder={UI_STRINGS.composer.projectPlaceholder}
                    aria-label={UI_STRINGS.composer.projectAria}
                    value={projectUrl}
                    onChange={(e) => setProjectUrl(e.target.value)}
                    className="h-[40px] w-full rounded-[12px] border border-[var(--line)] bg-[var(--bg)] px-3 text-[14px] text-[var(--text)] placeholder:text-[var(--muted)]"
                  />
                  {projectUrl.trim() && <LinkCard kind="project" url={projectUrl.trim()} />}
                </div>
              )}

              {showTags && (
                <div className="space-y-2 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-3">
                  <div className="flex flex-wrap gap-1.5">
                    {PRODI_TAGS.map((prodi) => (
                      <TagChip
                        key={prodi}
                        tag={prodi}
                        selected={tags.includes(prodi.toLowerCase())}
                        onClick={() => toggleProdiTag(prodi)}
                      />
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={UI_STRINGS.composer.tagsPlaceholder}
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag(tagInput);
                        }
                      }}
                      className="h-[36px] flex-1 rounded-[12px] border border-[var(--line)] bg-[var(--surface)] px-3 text-[14px] text-[var(--text)]"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => addTag(tagInput)}
                    >
                      +
                    </Button>
                  </div>
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {tags.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTags((prev) => prev.filter((item) => item !== t))}
                          className="cursor-pointer rounded-full"
                        >
                          <Badge variant="hi">{formatTag(t)} ×</Badge>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {showCollab && (
                <div className="space-y-2 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-3">
                  <input
                    type="text"
                    placeholder={UI_STRINGS.composer.collabPlaceholder}
                    value={collabQuery}
                    onChange={(e) => setCollabQuery(e.target.value)}
                    className="h-[36px] w-full rounded-[12px] border border-[var(--line)] bg-[var(--surface)] px-3 text-[14px] text-[var(--text)]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {internalCandidates.map((candidate) => {
                      const selected = collaboratorIds.includes(candidate._id);
                      return (
                        <TagChip
                          key={candidate._id}
                          tag={candidate.name}
                          raw
                          selected={selected}
                          onClick={() =>
                            setCollaboratorIds((prev) =>
                              selected
                                ? prev.filter((id) => id !== candidate._id)
                                : [...prev, candidate._id]
                            )
                          }
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 6. Read-only derived type badge */}
              {hasAttachmentOrLink && (
                <div className="pt-1">
                  <Badge variant="alt" icon={<PostTypeIcon type={derivedType} />}>
                    {POST_TYPE_LABELS[derivedType]}
                  </Badge>
                </div>
              )}

              {!error && isDirty && !validation.success && (
                <p className="text-[13px] text-[var(--muted)]">
                  {validation.error.issues[0]?.message}
                </p>
              )}

              {error && (
                <p role="alert" className="text-[14px] font-medium text-[var(--text)]">
                  {error}
                </p>
              )}
            </div>
          </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPT_ALL_MEDIA}
            onChange={handleFilesSelected}
            className="hidden"
          />

          {/* Toolbar row (all options always available; paperclip disabled in edit mode where media is locked) */}
          <div className="flex items-center gap-0.5 border-t border-[var(--line)] px-4 py-2.5">
            {!isEditMode && (
              <Button
                type="button"
                variant="ghost"
                size="iconSm"
                aria-label={UI_STRINGS.composer.attachAria}
                onClick={() => fileInputRef.current?.click()}
                className="text-[var(--hi)]"
              >
                <Paperclip className="h-5 w-5" />
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="iconSm"
              aria-label={UI_STRINGS.composer.repoAria}
              onClick={() => setShowRepo((prev) => !prev)}
              className="text-[var(--hi)]"
            >
              <GitBranch className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="iconSm"
              aria-label={UI_STRINGS.composer.projectAria}
              onClick={() => setShowProject((prev) => !prev)}
              className="text-[var(--hi)]"
            >
              <LinkIcon className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="iconSm"
              aria-label={UI_STRINGS.composer.tagsAria}
              onClick={() => setShowTags((prev) => !prev)}
              className="text-[var(--hi)]"
            >
              <Hash className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="iconSm"
              aria-label={UI_STRINGS.composer.collabAria}
              onClick={() => setShowCollab((prev) => !prev)}
              className="text-[var(--hi)]"
            >
              <UserPlus className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="iconSm"
              aria-label={UI_STRINGS.composer.aiAria}
              aria-pressed={aiOpen}
              onClick={() => setAiOpen((prev) => !prev)}
              className="text-[var(--hi)]"
            >
              <Sparkles className="h-5 w-5" />
            </Button>

            <span className="ml-auto mr-3 text-[14px] text-[var(--muted)]">
              {description.length}/{LIMITS.descriptionMax}
            </span>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!validation.success}
            >
              {isEditMode ? UI_STRINGS.composer.saveEdit : UI_STRINGS.composer.submit}
            </Button>
          </div>
        </form>
      </div>

      {/* Confirm overwrite AI draft */}
      <Dialog
        open={pendingDraft !== null}
        onClose={() => setPendingDraft(null)}
        title={UI_STRINGS.composer.aiOverwriteTitle}
        description={UI_STRINGS.composer.aiOverwriteDesc}
      >
        <Button variant="outline" onClick={() => setPendingDraft(null)}>
          {UI_STRINGS.post.cancel}
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            if (pendingDraft) applyDraft(pendingDraft);
            setPendingDraft(null);
          }}
        >
          {UI_STRINGS.composer.aiOverwriteConfirm}
        </Button>
      </Dialog>

      {/* Confirm discard */}
      <Dialog
        open={discardOpen}
        onClose={() => setDiscardOpen(false)}
        title={UI_STRINGS.composer.discardTitle}
        description={UI_STRINGS.composer.discardDesc}
      >
        <Button variant="outline" onClick={() => setDiscardOpen(false)}>
          {UI_STRINGS.post.cancel}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setDiscardOpen(false);
            closeComposer();
          }}
        >
          {UI_STRINGS.composer.discardConfirm}
        </Button>
      </Dialog>
    </>
  );
}
