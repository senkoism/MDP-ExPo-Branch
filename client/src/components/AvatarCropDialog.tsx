import { ArrowLeft, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import Cropper, { type Area, type Point } from 'react-easy-crop';
import { UI_STRINGS } from '../lib/constants';
import { Button } from './ui/button';

const OUTPUT_SIZE = 512;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
}

async function createCroppedAvatarFile(imageSrc: string, pixelCrop: Area): Promise<File> {
  const image = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas context unavailable');
  }

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    OUTPUT_SIZE,
    OUTPUT_SIZE
  );

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((result) => resolve(result), 'image/png');
  });

  if (!blob) {
    throw new Error('Failed to encode PNG');
  }

  return new File([blob], 'avatar.png', { type: 'image/png' });
}

export interface AvatarCropDialogProps {
  open: boolean;
  imageSrc: string | null;
  onCancel: () => void;
  onApply: (file: File) => void;
}

export function AvatarCropDialog({
  open,
  imageSrc,
  onCancel,
  onApply,
}: AvatarCropDialogProps) {
  if (!open || !imageSrc) return null;

  return (
    <AvatarCropDialogInner
      key={imageSrc}
      imageSrc={imageSrc}
      onCancel={onCancel}
      onApply={onApply}
    />
  );
}

interface InnerProps {
  imageSrc: string;
  onCancel: () => void;
  onApply: (file: File) => void;
}

function AvatarCropDialogInner({ imageSrc, onCancel, onApply }: InnerProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !processing) {
        onCancel();
      }
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleEsc);
    };
  }, [processing, onCancel]);

  const handleCropComplete = useCallback((_croppedArea: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleApply = async () => {
    if (!croppedAreaPixels || processing) return;
    setProcessing(true);
    setError('');
    try {
      const file = await createCroppedAvatarFile(imageSrc, croppedAreaPixels);
      onApply(file);
    } catch {
      setError(UI_STRINGS.settings.cropError);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-crop-title"
      onClick={() => {
        if (!processing) onCancel();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 min-[720px]:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[100dvh] w-full flex-col bg-[var(--surface)] p-4 shadow-[var(--shadow)] min-[720px]:h-auto min-[720px]:max-w-[480px] min-[720px]:rounded-[16px] min-[720px]:border min-[720px]:border-[var(--line)]"
      >
        {/* Header */}
        <div className="mb-3 flex shrink-0 items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="iconSm"
            aria-label={UI_STRINGS.settings.cropBackAria}
            disabled={processing}
            onClick={onCancel}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h2
            id="avatar-crop-title"
            className="flex-1 font-heading text-[20px] font-bold text-[var(--text)]"
          >
            {UI_STRINGS.settings.cropTitle}
          </h2>
        </div>

        {/* Crop area */}
        <div className="relative min-h-[240px] flex-1 overflow-hidden rounded-[12px] bg-[var(--soft)] overscroll-contain min-[720px]:h-[360px] min-[720px]:flex-none">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            minZoom={1}
            maxZoom={3}
            aspect={1}
            cropShape="round"
            showGrid={false}
            zoomWithScroll
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={handleCropComplete}
          />
        </div>

        {/* Zoom slider */}
        <div className="mt-3 flex shrink-0 items-center gap-3">
          <ZoomOut className="h-5 w-5 shrink-0 text-[var(--muted)]" aria-hidden="true" />
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label={UI_STRINGS.settings.cropZoomAria}
            className="h-2 flex-1 cursor-pointer accent-[var(--hi)]"
          />
          <ZoomIn className="h-5 w-5 shrink-0 text-[var(--muted)]" aria-hidden="true" />
        </div>

        {error && (
          <p role="alert" className="mt-2 text-[14px] font-medium text-[var(--text)]">
            {error}
          </p>
        )}

        {/* Footer actions */}
        <div className="mt-4 flex shrink-0 justify-end gap-2.5 pb-[env(safe-area-inset-bottom)] min-[720px]:pb-0">
          <Button type="button" variant="outline" disabled={processing} onClick={onCancel}>
            {UI_STRINGS.settings.cropCancelBtn}
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={processing || !croppedAreaPixels}
            onClick={handleApply}
          >
            {processing ? UI_STRINGS.settings.cropApplyingBtn : UI_STRINGS.settings.cropApplyBtn}
          </Button>
        </div>
      </div>
    </div>
  );
}
