import { Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { TagChip } from '../components/TagChip';
import { Button } from '../components/ui/button';
import { Input, Select, Textarea } from '../components/ui/input';
import { useToast } from '../components/ui/toast';
import { useAuth, type CreatePostInput } from '../context/AuthContext';
import { POST_TYPES, PRODI_TAGS, UI_STRINGS } from '../lib/constants';
import type { Post, PostType } from '../types/post';

interface PostFormProps {
  mode: 'create' | 'edit';
  initialPost?: Post;
}

export function PostForm({ mode, initialPost }: PostFormProps) {
  const { user, users, createPost, updatePost } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [type, setType] = useState<PostType>(initialPost?.type ?? 'app');
  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [description, setDescription] = useState(initialPost?.description ?? '');
  const [tagsRaw, setTagsRaw] = useState(initialPost?.tags.join(', ') ?? 'if');
  const [repoUrl, setRepoUrl] = useState(initialPost?.repoUrl ?? '');
  const [collaboratorIds, setCollaboratorIds] = useState<string[]>(
    initialPost?.collaborators.map((c) => c._id) ?? []
  );
  const [mediaUrl, setMediaUrl] = useState(initialPost?.media[0]?.url ?? '');
  const [aiLoading, setAiLoading] = useState(false);

  const internalCandidates = users.filter(
    (u) => u.role === 'internal' && u._id !== user?._id
  );

  const toggleCollaborator = (uid: string) => {
    setCollaboratorIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const toggleProdiInTags = (prodi: string) => {
    const key = prodi.toLowerCase();
    const list = tagsRaw
      .split(',')
      .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean);
    const next = list.includes(key)
      ? list.filter((t) => t !== key)
      : [...list, key];
    setTagsRaw(next.join(', '));
  };

  const handleAiSuggest = () => {
    setAiLoading(true);
    window.setTimeout(() => {
      if (!description.trim()) {
        setDescription(
          `Karya ${type} "${title || 'Mahasiswa MDP'}" yang dirancang untuk mempermudah aktivitas akademik dan kolaborasi di lingkungan kampus Universitas MDP.`
        );
      }
      const existing = tagsRaw
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
      const merged = Array.from(new Set([...existing, 'mdp', type]));
      setTagsRaw(merged.join(', '));
      setAiLoading(false);
      showToast(UI_STRINGS.postForm.aiSuccess);
    }, 500);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const tags = tagsRaw
      .split(',')
      .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean);

    const payload: CreatePostInput = {
      type,
      title: title.trim(),
      description: description.trim(),
      tags,
      repoUrl: repoUrl.trim() || undefined,
      collaboratorIds,
      mediaUrl: mediaUrl.trim() || undefined,
    };

    if (mode === 'create') {
      const created = createPost(payload);
      showToast('Karya dipublikasikan');
      navigate(`/post/${created._id}`);
    } else if (initialPost) {
      updatePost(initialPost._id, payload);
      showToast(UI_STRINGS.profile.savedToast);
      navigate(`/post/${initialPost._id}`);
    }
  };

  return (
    <div className="mx-auto max-w-[680px]">
      <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow)] sm:p-8">
        <h1 className="font-heading text-[26px] font-bold text-[var(--text)]">
          {mode === 'create'
            ? UI_STRINGS.postForm.createTitle
            : UI_STRINGS.postForm.editTitle}
        </h1>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
          <Select
            id="post-type"
            label={UI_STRINGS.postForm.typeLabel}
            value={type}
            onChange={(e) => setType(e.target.value as PostType)}
          >
            {POST_TYPES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="post-file"
              className="text-[14px] font-medium text-[var(--text)]"
            >
              {UI_STRINGS.postForm.fileLabel}
            </label>
            <input
              id="post-file"
              type="file"
              accept="image/*,video/*,.pdf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setMediaUrl(URL.createObjectURL(file));
              }}
              className="rounded-[12px] border-[1.5px] border-dashed border-[var(--line)] bg-[var(--bg)] p-3 text-[14px] text-[var(--muted)]"
            />
            <p className="text-[13px] text-[var(--muted)]">
              {UI_STRINGS.postForm.fileHint}
            </p>
          </div>

          <Input
            id="post-title"
            label={UI_STRINGS.postForm.titleLabel}
            placeholder={UI_STRINGS.postForm.titlePlaceholder}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="post-desc"
                className="text-[14px] font-medium text-[var(--text)]"
              >
                {UI_STRINGS.postForm.descLabel}
              </label>
              <Button
                type="button"
                variant="accent"
                size="sm"
                disabled={aiLoading}
                onClick={handleAiSuggest}
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {aiLoading
                    ? UI_STRINGS.postForm.aiSuggesting
                    : UI_STRINGS.postForm.aiSuggest}
                </span>
              </Button>
            </div>
            <Textarea
              id="post-desc"
              placeholder={UI_STRINGS.postForm.descPlaceholder}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Input
              id="post-tags"
              label={UI_STRINGS.postForm.tagsLabel}
              placeholder={UI_STRINGS.postForm.tagsPlaceholder}
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
            />
            <p className="text-[13px] text-[var(--muted)]">
              {UI_STRINGS.postForm.prodiHint}
            </p>
            <div className="flex flex-wrap gap-2">
              {PRODI_TAGS.map((prodi) => {
                const selected = tagsRaw
                  .toLowerCase()
                  .split(',')
                  .map((t) => t.trim().replace(/^#/, ''))
                  .includes(prodi.toLowerCase());
                return (
                  <TagChip
                    key={prodi}
                    tag={prodi}
                    selected={selected}
                    onClick={() => toggleProdiInTags(prodi)}
                  />
                );
              })}
            </div>
          </div>

          <Input
            id="post-repo"
            type="url"
            label={UI_STRINGS.postForm.repoLabel}
            placeholder={UI_STRINGS.postForm.repoPlaceholder}
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
          />

          {internalCandidates.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-[14px] font-medium text-[var(--text)]">
                {UI_STRINGS.postForm.collabLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {internalCandidates.map((candidate) => {
                  const selected = collaboratorIds.includes(candidate._id);
                  return (
                    <TagChip
                      key={candidate._id}
                      tag={candidate.name}
                      selected={selected}
                      onClick={() => toggleCollaborator(candidate._id)}
                    />
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => navigate(-1)}>
              {UI_STRINGS.postDetail.cancel}
            </Button>
            <Button type="submit">
              {mode === 'create'
                ? UI_STRINGS.postForm.submitCreate
                : UI_STRINGS.postForm.submitEdit}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

