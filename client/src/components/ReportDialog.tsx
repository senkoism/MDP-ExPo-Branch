import axios from 'axios';
import { useEffect, useState, type FormEvent } from 'react';
import { getApiErrorMessage } from '../api/client';
import { reportPostApi, type ReportReason } from '../api/posts';
import { UI_STRINGS } from '../lib/constants';
import { cn } from '../lib/utils';
import { Button } from './ui/button';
import { Textarea } from './ui/input';
import { useToast } from './ui/toast';

const REASON_OPTIONS: ReadonlyArray<{ value: ReportReason; label: string }> = [
  { value: 'spam', label: UI_STRINGS.report.reasons.spam },
  { value: 'inappropriate', label: UI_STRINGS.report.reasons.inappropriate },
  { value: 'harassment', label: UI_STRINGS.report.reasons.harassment },
  { value: 'plagiarism', label: UI_STRINGS.report.reasons.plagiarism },
  { value: 'malicious_link', label: UI_STRINGS.report.reasons.malicious_link },
  { value: 'other', label: UI_STRINGS.report.reasons.other },
];

export interface ReportDialogProps {
  postId: string;
  open: boolean;
  onClose: () => void;
}

export function ReportDialog({ postId, open, onClose }: ReportDialogProps) {
  if (!open) return null;

  return <ReportDialogInner key={postId} postId={postId} onClose={onClose} />;
}

function ReportDialogInner({ postId, onClose }: { postId: string; onClose: () => void }) {
  const { showToast } = useToast();
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleEsc);
    };
  }, [submitting, onClose]);

  const isValid =
    reason !== '' && (reason !== 'other' || details.trim().length > 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValid || submitting) return;

    setSubmitting(true);
    try {
      await reportPostApi(postId, {
        reason,
        details: details.trim(),
      });
      showToast(UI_STRINGS.report.successToast);
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        showToast(UI_STRINGS.report.duplicateToast);
        onClose();
        return;
      }
      showToast(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-dialog-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-[420px] overflow-y-auto rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow)]"
      >
        <h2
          id="report-dialog-title"
          className="font-heading text-[20px] font-bold text-[var(--text)]"
        >
          {UI_STRINGS.report.title}
        </h2>
        <p className="mt-1.5 text-[14px] text-[var(--muted)]">
          {UI_STRINGS.report.subtitle}
        </p>

            <fieldset className="mt-5 flex flex-col gap-0">
              <legend className="mb-1.5 text-[14px] font-medium text-[var(--muted)]">
                {UI_STRINGS.report.reasonLegend}
              </legend>
              {REASON_OPTIONS.map((option) => {
                const checked = reason === option.value;
                return (
                  <label
                    key={option.value}
                    className={cn(
                      'flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-[12px] px-2.5 text-[15px] text-[var(--text)]',
                      checked ? 'bg-[var(--soft)]' : 'hover:bg-[var(--soft)]'
                    )}
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={option.value}
                      checked={checked}
                      onChange={() => setReason(option.value)}
                      className="h-[18px] w-[18px] shrink-0 accent-[var(--hi)]"
                    />
                    <span>{option.label}</span>
                  </label>
                );
              })}
            </fieldset>

              <div className="mt-5">
                <Textarea
                  id="report-details"
                  label={UI_STRINGS.report.detailsLabel}
                  maxLength={500}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  className="min-h-[80px]"
                />
                <p className="mt-1 text-right text-[13px] text-[var(--muted)]">
                  {details.length}/500
                </p>
              </div>

                <div className="mt-5 flex justify-end gap-2">
                  <Button type="button" variant="outline" disabled={submitting} onClick={onClose}>
                    {UI_STRINGS.report.cancelBtn}
                  </Button>
                  <Button type="submit" variant="primary" disabled={!isValid || submitting}>
                    {submitting ? UI_STRINGS.report.submittingBtn : UI_STRINGS.report.submitBtn}
                  </Button>
                </div>
              </form>
            </div>
            );
}

