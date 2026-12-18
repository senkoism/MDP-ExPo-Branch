import {
  FileText,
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
import { getApiErrorMessage } from '../api/client';
import { personToUserSummary } from '../api/mappers';
import { generateAiDraftApi, type AiDraftResponse } from '../api/posts';
import { searchInternalUsersApi } from '../api/users';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { LIMITS, POST_TYPE_LABELS, PRODI_TAGS, UI_STRINGS } from '../lib/constants';
import { derivePostType } from '../lib/postType';
import { derivePostProdiTags, normalizeProdiTag, prodiFromNpm } from '../lib/prodi';
import { formatTag } from '../lib/utils';
import { isValidHttpUrl, postSchema } from '../lib/validators';
import type { PostMedia, ProdiTag } from '../types/post';
import type { User } from '../types/user';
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
    upsertPeople,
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
      upsertPeople={upsertPeople}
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
  upsertPeople: ReturnType<typeof useAuth>['upsertPeople'];
  editingPost: ReturnType<typeof useAuth>['editingPost'];
  closeComposer: () => void;
  createPost: ReturnType<typeof useAuth>['createPost'];
  updatePost: ReturnType<typeof useAuth>['updatePost'];
  showToast: (msg: string) => void;
}

function ComposerDialogInner({
  user,
  users,
  upsertPeople,
  editingPost,
  closeComposer,
  createPost,
  updatePost,
  showToast,
}: InnerProps) {
  const isEditMode = Boolean(editingPost);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const authorProdi = user.prodi ?? prodiFromNpm(user.npm);

  const initialFreeTags = (editingPost?.tags ?? []).filter(
    (t) => !PRODI_CODE_SET.has(t.toLowerCase())
  );

  const [title, setTitle] = useState(editingPost?.title ?? '');
  const [description, setDescription] = useState(editingPost?.description ?? '');
  const [media, setMedia] = useState<PostMedia[]>(editingPost?.media ?? []);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [links, setLinks] = useState<string[]>(editingPost?.links ?? []);
  const [manualProdiTags, setManualProdiTags] = useState<ProdiTag[]>(
    editingPost?.manualProdiTags ?? []
  );
  const [freeTags, setFreeTags] = useState<string[]>(initialFreeTags);
  const [tagInput, setTagInput] = useState('');
  const [tagError, setTagError] = useState('');
  const [collaboratorIds, setCollaboratorIds] = useState<string[]>(
    editingPost?.collaboratorIds ?? []
  );
  const [collabQuery, setCollabQuery] = useState('');
  const debouncedCollabQuery = useDebounce(collabQuery, 250);
  const [collabCandidates, setCollabCandidates] = useState<User[]>([]);

  const [showLinks, setShowLinks] = useState((editingPost?.links.length ?? 0) > 0);
  const [showTags, setShowTags] = useState(
    initialFreeTags.length > 0 || (editingPost?.manualProdiTags?.length ?? 0) > 0
  );
  const [showCollab, setShowCollab] = useState((editingPost?.collaboratorIds.length ?? 0) > 0);

  const [aiOpen, setAiOpen] = useState(false);
  const [aiContext, setAiContext] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [pendingDraft, setPendingDraft] = useState<AiDraftResponse | null>(null);

  const [attachmentHint, setAttachmentHint] = useState('');
  const [discardOpen, setDiscardOpen] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedCollaborators = users.filter(
    (u) => collaboratorIds.includes(u._id) && u.role === 'internal' && u._id !== user._id
  );

  const autoProdiTags = derivePostProdiTags({
    authorProdi,
    collaboratorProdis: selectedCollaborators.map((c) => c.prodi ?? prodiFromNpm(c.npm)),
    manualProdiTags: [],
  });

  const combinedProdiTags = derivePostProdiTags({
    authorProdi,
    collaboratorProdis: selectedCollaborators.map((c) => c.prodi ?? prodiFromNpm(c.npm)),
    manualProdiTags,
  });

  const allTags = [
    ...combinedProdiTags.map((p) => p.toLowerCase()),
    ...freeTags.slice(0, LIMITS.tagsMax),
  ];

  const nonEmptyLinks = links.map((l) => l.trim()).filter(Boolean);
  const hasAttachmentOrLink = media.length > 0 || nonEmptyLinks.length > 0;
  const derivedType = derivePostType({ media, links: nonEmptyLinks });

  const isDirty =
    title !== (editingPost?.title ?? '') ||
    description !== (editingPost?.description ?? '') ||
    links.join('|') !== (editingPost?.links.join('|') ?? '') ||
    media.length !== (editingPost?.media.length ?? 0);

  useEffect(() => {
    if (!showCollab) return;
    let active = true;
    searchInternalUsersApi(debouncedCollabQuery)
      .then((people) => {
        if (!active) return;
        const mapped = people
          .map(personToUserSummary)
          .filter((u): u is User => Boolean(u));
        upsertPeople(mapped);
        setCollabCandidates(mapped);
      })
      .catch(() => {
        if (active) setCollabCandidates([]);
      });
    return () => {
      active = false;
    };
  }, [showCollab, debouncedCollabQuery, upsertPeople]);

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

  const handleToggleLinksToolbar = () => {
    if (!showLinks) {
      setShowLinks(true);
      if (links.length === 0) {
        setLinks(['']);
      }
    } else {
      setShowLinks(false);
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
      setSelectedFiles([file]);
      setMedia([
        {
          url: URL.createObjectURL(file),
          publicId: `local-${Date.now()}`,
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

      const picked = files.slice(0, remainingSlots);
      const added: PostMedia[] = picked.map((file, idx) => ({
        url: URL.createObjectURL(file),
        publicId: `local-${Date.now()}-${idx}`,
        resourceType: 'image',
      }));
      setSelectedFiles((prev) => [...prev, ...picked]);
  setMedia((prev) => [...prev, ...added]);
};

const toggleManualProdi = (prodi: ProdiTag) => {
  if (autoProdiTags.includes(prodi)) return;
  setManualProdiTags((prev) =>
    prev.includes(prodi) ? prev.filter((p) => p !== prodi) : [...prev, prodi]
  );
};

const addTagFromInput = (raw: string) => {
  setTagError('');
  const clean = raw.trim().toLowerCase().replace(/^#/, '');
  if (!clean) return;

  const prodiMatch = normalizeProdiTag(clean);
  if (prodiMatch) {
    if (!autoProdiTags.includes(prodiMatch) && !manualProdiTags.includes(prodiMatch)) {
      setManualProdiTags((prev) => [...prev, prodiMatch]);
    }
    setTagInput('');
    return;
  }

  if (!/^[a-z0-9_]{1,24}$/.test(clean)) {
    setTagError('Tag hanya boleh huruf kecil, angka, dan _ (maks 24 karakter)');
    return;
  }
  if (freeTags.includes(clean) || freeTags.length >= LIMITS.tagsMax) return;
  setFreeTags((prev) => [...prev, clean]);
  setTagInput('');
};

const internalCandidates = collabCandidates.filter((u) => u._id !== user._id);

  const applyDraft = (draft: AiDraftResponse) => {
    setTitle(draft.title);
    setDescription(draft.description);
    const safeFreeTags = draft.tags
      .filter((t) => !PRODI_CODE_SET.has(t.toLowerCase()))
      .slice(0, LIMITS.tagsMax);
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
        const draft = await generateAiDraftApi({
          context: trimmed,
          title: title.trim() || undefined,
          description: description.trim() || undefined,
        });

        const hasExistingContent =
          Boolean(title.trim()) || Boolean(description.trim()) || freeTags.length > 0;
        if(hasExistingContent) {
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

    // Validate non-empty links, or any link row that has text
    const linksForValidation = links.map((l) => l.trim()).filter((l) => l.length > 0);
    const validation = postSchema.safeParse({
      title,
      description,
      tags: allTags,
      mediaKinds: media.map((m) => m.resourceType),
      links: linksForValidation,
    });

      const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        if (!validation.success) {
          setError(validation.error.issues[0]?.message ?? 'Periksa kembali input Anda');
          return;
        }

        const payload = {
          title: title.trim(),
          description: description.trim(),
          freeTags,
          manualProdiTags,
          links: validation.data.links,
          collaboratorIds,
          files: selectedFiles,
        };

          setSubmitting(true);
          try {
            if (isEditMode && editingPost) {
              await updatePost(editingPost._id, payload);
              showToast(UI_STRINGS.composer.updatedToast);
            } else {
              await createPost(payload);
              showToast(UI_STRINGS.composer.createdToast);
            }
            closeComposer();
          } catch (err) {
            setError(getApiErrorMessage(err, 'Gagal menyimpan postingan'));
          } finally {
            setSubmitting(false);
          }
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
                {/* Top row */}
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
                    disabled={!validation.success || submitting}
                    className="min-[720px]:hidden"
                  >
                    {submitting ? UI_STRINGS.composer.submitting : submitLabel}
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
                                  const target = media[idx];
                                  if (target?.url.startsWith('blob:')) {
                                    URL.revokeObjectURL(target.url);
                                  }
                                  setMedia((prev) => prev.filter((_, i) => i !== idx));
                                  setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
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

                    {/* 5. Unified links (0 to 3) */}
                    {showLinks && (
                      <div className="space-y-2 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-3">
                        {links.map((url, idx) => {
                          const trimmed = url.trim();
                          const isValidPreview = trimmed.length > 0 && isValidHttpUrl(trimmed);
                          return (
                            <div key={idx} className="space-y-1.5">
                              <div className="flex items-center gap-2">
                                <input
                                  type="url"
                                  maxLength={300}
                                  placeholder={UI_STRINGS.composer.linkPlaceholder}
                                  aria-label={`${UI_STRINGS.composer.linksAria} ${idx + 1}`}
                                  value={url}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setLinks((prev) => prev.map((item, i) => (i === idx ? val : item)));
                                  }}
                                  className="h-[40px] flex-1 rounded-[12px] border border-[var(--line)] bg-[var(--surface)] px-3 text-[14px] text-[var(--text)] placeholder:text-[var(--muted)]"
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="iconSm"
                                  aria-label={UI_STRINGS.composer.removeLinkAria}
                                  onClick={() =>
                                    setLinks((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                              {isValidPreview && <LinkCard url={trimmed} />}
                            </div>
                          );
                        })}

                        {links.length < LIMITS.maxLinks && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setLinks((prev) => [...prev, ''])}
                          >
                            {UI_STRINGS.composer.addLinkBtn}
                          </Button>
                        )}
                      </div>
                    )}

                    {/* Automatic locked prodi chips + manual prodi picker + free hashtags */}
                    {(autoProdiTags.length > 0 || manualProdiTags.length > 0 || showTags) && (
                      <div className="space-y-2 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {autoProdiTags.map((prodi) => (
                            <Badge
                              key={prodi}
                              variant="hi"
                              icon={<Lock className="h-3 w-3" />}
                              title={UI_STRINGS.composer.prodiTagLockedHint}
                            >
                              {formatTag(prodi)}
                            </Badge>
                          ))}
                          {manualProdiTags
                            .filter((prodi) => !autoProdiTags.includes(prodi))
                            .map((prodi) => (
                              <button
                                key={prodi}
                                type="button"
                                onClick={() => toggleManualProdi(prodi)}
                                className="cursor-pointer rounded-full"
                              >
                                <Badge variant="hi">{formatTag(prodi)} ×</Badge>
                              </button>
                            ))}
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

                        {autoProdiTags.length > 0 && (
                          <p className="text-[12px] text-[var(--muted)]">
                            {UI_STRINGS.composer.prodiTagLockedHint}
                          </p>
                        )}

                        {showTags && (
                          <>
                            <div className="space-y-1 pt-1">
                              <span className="text-[12px] font-medium text-[var(--muted)]">
                                {UI_STRINGS.composer.manualProdiLabel}
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {PRODI_TAGS.map((prodi) => {
                                  const isAuto = autoProdiTags.includes(prodi);
                                  const isManual = manualProdiTags.includes(prodi);
                                  return (
                                    <TagChip
                                      key={prodi}
                                      tag={prodi}
                                      selected={isAuto || isManual}
                                      onClick={isAuto ? undefined : () => toggleManualProdi(prodi)}
                                    />
                                  );
                                })}
                              </div>
                            </div>

                            <div className="flex gap-2 pt-1">
                              <input
                                type="text"
                                placeholder={UI_STRINGS.composer.tagsPlaceholder}
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addTagFromInput(tagInput);
                                  }
                                }}
                                className="h-[36px] flex-1 rounded-[12px] border border-[var(--line)] bg-[var(--surface)] px-3 text-[14px] text-[var(--text)]"
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                aria-label={UI_STRINGS.composer.addTagAria}
                                onClick={() => addTagFromInput(tagInput)}
                              >
                                +
                              </Button>
                            </div>
                          </>
                        )}

                        {tagError && (
                          <p role="alert" className="text-[13px] text-[var(--text)]">
                            {tagError}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Collaborator picker */}
                    {showCollab && (
                      <div className="space-y-2 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] p-3">
                        <input
                          type="text"
                          placeholder={UI_STRINGS.composer.collabPlaceholder}
                          value={collabQuery}
                          onChange={(e) => setCollabQuery(e.target.value)}
                          className="h-[36px] w-full rounded-[12px] border border-[var(--line)] bg-[var(--surface)] px-3 text-[14px] text-[var(--text)]"
                        />

                        {selectedCollaborators.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {selectedCollaborators.map((c) => {
                              const cProdi = c.prodi ?? prodiFromNpm(c.npm);
                              return (
                                <button
                                  key={c._id}
                                  type="button"
                                  onClick={() =>
                                    setCollaboratorIds((prev) => prev.filter((id) => id !== c._id))
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hi)] bg-[var(--soft)] py-1 pl-1 pr-2.5 text-[13px] font-semibold text-[var(--text)] cursor-pointer"
                                >
                                  <UserAvatar name={c.name} avatarUrl={c.avatarUrl} size="sm" />
                                  <span>{c.name}</span>
                                  {cProdi && (
                                    <span className="text-[var(--muted)]">{formatTag(cProdi)}</span>
                                  )}
                                  <span aria-hidden="true">×</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex flex-col gap-1">
                          {internalCandidates
                            .filter((c) => !collaboratorIds.includes(c._id))
                            .map((candidate) => {
                              const cProdi = candidate.prodi ?? prodiFromNpm(candidate.npm);
                              return (
                                <button
                                  key={candidate._id}
                                  type="button"
                                  onClick={() =>
                                    setCollaboratorIds((prev) => [...prev, candidate._id])
                                  }
                                  className="flex items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-left hover:bg-[var(--soft)] cursor-pointer"
                                >
                                  <UserAvatar
                                    name={candidate.name}
                                    avatarUrl={candidate.avatarUrl}
                                    size="sm"
                                  />
                                  <span className="truncate text-[14px] font-semibold text-[var(--text)]">
                                    {candidate.name}
                                  </span>
                                  {cProdi && (
                                    <span className="text-[13px] text-[var(--muted)]">
                                      {formatTag(cProdi)}
                                    </span>
                                  )}
                                </button>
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

                {/* Toolbar row: 5 buttons (paperclip, link, hash, user-plus, sparkles) */}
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
                    aria-label={UI_STRINGS.composer.linksAria}
                    onClick={handleToggleLinksToolbar}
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
                    disabled={!validation.success || submitting}
                    className="hidden min-[720px]:inline-flex"
                  >
                    {submitting ? UI_STRINGS.composer.submitting : submitLabel}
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
