import {
  FileText,
  GitBranch,
  Hash,
  Link as LinkIcon,
  Loader2,
  Lock,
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
import { prodiFromNpm } from '../lib/prodi';
import { formatTag } from '../lib/utils';
import { postSchema } from '../lib/validators';
import type { PostMedia } from '../types/post';
import { ConfirmDialog } from './ConfirmDialog';
import { LinkCard } from './LinkCard';
import { PostTypeIcon } from './PostItem';
import { TagChip } from './TagChip';
import { UserAvatar } from './UserAvatar';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { useToast } from './ui/toast';

const ACCEPT_ALL_MEDIA = 'image/jpeg,image/png,image/webp,video/mp4,video/webm,.pdf,application/pdf';
const PRODI_CODE_SET = new Set(PRODI_TAGS.map((p) => p.toLowerCase()));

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

  const authorProdi = prodiFromNpm(user.npm);
  const lockedProdiTag = authorProdi?.toLowerCase();

  const initialFreeTags = (editingPost?.tags ?? []).filter(
    (t) => !PRODI_CODE_SET.has(t.toLowerCase())
  );

  const [title, setTitle] = useState(editingPost?.title ?? '');
  const [description, setDescription] = useState(editingPost?.description ?? '');
  const [media, setMedia] = useState<PostMedia[]>(editingPost?.media ?? []);
  const [repoUrl, setRepoUrl] = useState(editingPost?.repoUrl ?? '');
  const [projectUrl, setProjectUrl] = useState(editingPost?.projectUrl ?? '');
  const [freeTags, setFreeTags] = useState<string[]>(initialFreeTags);
  const [tagInput, setTagInput] = useState('');
  const [tagError, setTagError] = useState('');
  const [collaboratorIds, setCollaboratorIds] = useState<string[]>(
    editingPost?.collaboratorIds ?? []
  );
  const [collabQuery, setCollabQuery] = useState('');

  const [showRepo, setShowRepo] = useState(Boolean(editingPost?.repoUrl));
  const [showProject, setShowProject] = useState(Boolean(editingPost?.projectUrl));
  const [showTags, setShowTags] = useState(initialFreeTags.length > 0);
  const [showCollab, setShowCollab] = useState((editingPost?.collaboratorIds.length ?? 0) > 0);

  const [aiOpen, setAiOpen] = useState(false);
  const [aiContext, setAiContext] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [pendingDraft, setPendingDraft] = useState<AiDraftOutput | null>(null);

  const [attachmentHint, setAttachmentHint] = useState('');
  const [discardOpen, setDiscardOpen] = useState(false);
  const [error, setError] = useState('');

  const allTags = lockedProdiTag
    ? [lockedProdiTag, ...freeTags].slice(0, LIMITS.tagsMax)
    : freeTags.slice(0, LIMITS.tagsMax);

  const maxFreeTags = lockedProdiTag ? LIMITS.tagsMax - 1 : LIMITS.tagsMax;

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

    const addFreeTag = (raw: string) => {
      setTagError('');
      const clean = raw.trim().toLowerCase().replace(/^#/, '');
      if (!clean) return;
      if (PRODI_CODE_SET.has(clean)) {
        setTagError(UI_STRINGS.composer.prodiTagRejected);
        return;
      }
      if (!/^[a-z0-9_]{1,24}$/.test(clean)) {
        setTagError('Tag hanya boleh huruf kecil, angka, dan _ (maks 24 karakter)');
        return;
      }
      if (freeTags.includes(clean) || freeTags.length >= maxFreeTags) return;
      setFreeTags((prev) => [...prev, clean]);
      setTagInput('');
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
      const safeFreeTags = draft.tags
        .filter((t) => !PRODI_CODE_SET.has(t.toLowerCase()))
        .slice(0, maxFreeTags);
      setFreeTags(safeFreeTags);
      if (safeFreeTags.length > 0) setShowTags(true);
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
        Boolean(title.trim()) || Boolean(description.trim()) || freeTags.length > 0;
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
      tags: allTags,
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
        tags: allTags,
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

    const submitLabel = isEditMode ? UI_STRINGS.composer.saveEdit : UI_STRINGS.composer.submit;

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
            className="flex h-[100dvh] w-full flex-col bg-[var(--surface)] shadow-[var(--shadow)] min-[720px]:h-auto min-[720px]:max-h-[90dvh] min-[720px]:max-w-[560px] min-[720px]:rounded-[16px] min-[720px]:border min-[720px]:border-[var(--line)]"
          >
              {/* Top row: 56px on phones with X left and Posting right */}
              <div className="flex h-[56px] shrink-0 items-center justify-between px-4 min-[720px]:h-auto min-[720px]:pt-3">
                <Button
                  variant="ghost"
                  size="iconSm"
                  aria-label={UI_STRINGS.composer.closeAria}
                  onClick={handleCloseAttempt}
                >
                  <X className="h-5 w-5" />
                </Button>

                {isEditMode && (
                    <span className="hidden text-[13px] text-[var(--muted)] min-[720px]:inline">
                      {UI_STRINGS.composer.editMediaLocked}
                    </span>
            )}

                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={!validation.success}
                      className="min-[720px]:hidden"
                    >
                      {submitLabel}
                    </Button>
                  </div>

                {/* Scrolling body */}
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
                                <span className="truncate">{UI_STRINGS.common.documentFallback}</span>
                              </div>
                            ) : (
                              <img src={m.url} alt="" className="h-32 w-full object-cover" />
                            )}
                            {!isEditMode && (
                              <button
                                type="button"
                                aria-label={UI_STRINGS.composer.removeAttachmentAria}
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

                      {/* Tags: locked prodi chip + free hashtags */ }
              {(showTags || lockedProdiTag) && (
                      <div className="space-y-2 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {lockedProdiTag && (
                      <Badge variant="hi" icon={<Lock className="h-3 w-3" />}>
                        {formatTag(lockedProdiTag)}
                      </Badge>
                    )}
                    {freeTags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setFreeTags((prev) => prev.filter((item) => item !== t))}
                        className="cursor-pointer rounded-full"
                      >
                        <Badge variant="soft">{formatTag(t)} ×</Badge>
                      </button>
                    ))}
                  </div>
                                  {lockedProdiTag && (
                                    <p className="text-[12px] text-[var(--muted)]">
                                      {UI_STRINGS.composer.prodiTagLockedHint}
                                    </p>
                                  )}
                                  {showTags && (
                                    <div className="flex gap-2">
                                      <input
                                        type="text"
                                        placeholder={UI_STRINGS.composer.tagsPlaceholder}
                                        value={tagInput}
                                        onChange={(e) => setTagInput(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            addFreeTag(tagInput);
                                          }
                                        }}
                                        className="h-[36px] flex-1 rounded-[12px] border border-[var(--line)] bg-[var(--surface)] px-3 text-[14px] text-[var(--text)]"
                                      />
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        aria-label={UI_STRINGS.composer.addTagAria}
                                        onClick={() => addFreeTag(tagInput)}
                                      >
                                        +
                                      </Button>
                                    </div>
                                  )}
                                  {tagError && (
                                    <p role="alert" className="text-[13px] text-[var(--text)]">
                                      {tagError}
                                    </p>
                                  )}
                                </div>
                              )
                            }

              { showCollab && (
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

                      {/* Toolbar row docked at bottom on phones */}
                      <div className="flex shrink-0 items-center gap-0.5 border-t border-[var(--line)] px-4 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] min-[720px]:pb-2.5">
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

                          <span className="ml-auto text-[14px] text-[var(--muted)] min-[720px]:mr-3">
                            {description.length}/{LIMITS.descriptionMax}
                          </span>

                          <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            disabled={!validation.success}
                            className="hidden min-[720px]:inline-flex"
                          >
                            {submitLabel}
                          </Button>
                      </div>
                    </form>
                  </div>

                  {/* Confirm overwrite AI draft */}
                    <ConfirmDialog
        open={pendingDraft !== null}
                    title={UI_STRINGS.composer.aiOverwriteTitle}
                    description={UI_STRINGS.composer.aiOverwriteDesc}
                  onNo={() => setPendingDraft(null)}
                  onYes={() => {
                    if (pendingDraft) applyDraft(pendingDraft);
                    setPendingDraft(null);
                  }}
      />

                  {/* Confirm discard */}
                    <ConfirmDialog
        open={discardOpen}
                    title={UI_STRINGS.composer.discardTitle}
                    description={UI_STRINGS.composer.discardDesc}
                  onNo={() => setDiscardOpen(false)}
                  onYes={() => {
                    setDiscardOpen(false);
                    closeComposer();
                  }}
      />
                </>
                );
}
