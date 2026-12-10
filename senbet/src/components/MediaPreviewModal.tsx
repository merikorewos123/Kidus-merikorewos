import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Headphones, Video, X } from 'lucide-react';
import { getEntityDownloadUrl, getEntityPreviewUrl, getFileDownloadUrl, getStoredToken, type FileEntityKind } from '../utils/api';
import type { ResourceType, TelegramPartInfo } from '../types';

interface MediaPreviewPart {
  id: number;
  label: string;
  fileName: string;
  fileUrl: string;
}

interface MediaPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  fileType: ResourceType;
  fileUrl: string;
  fileName: string;
  entityKind?: FileEntityKind;
  entityId?: number;
  parts?: MediaPreviewPart[];
  telegramParts?: TelegramPartInfo[];
  onSelectPart?: (partId: number) => void;
}

declare global {
  interface HTMLElementTagNameMap {
    'office-viewer': HTMLElement;
  }
}

const OFFICE_VIEWER_SCRIPT = 'https://unpkg.com/@p10node/office-engine@0.21.0/dist/office-engine.embed.js';
let officeViewerScriptPromise: Promise<void> | null = null;

function loadOfficeViewer(): Promise<void> {
  if (customElements.get('office-viewer')) return Promise.resolve();
  if (!officeViewerScriptPromise) {
    officeViewerScriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-senbet-office-viewer]');
      const script = existing || document.createElement('script');
      const finish = () => customElements.get('office-viewer')
        ? resolve()
        : reject(new Error('Office preview component did not register.'));
      script.addEventListener('load', finish, { once: true });
      script.addEventListener('error', () => reject(new Error('Office preview library could not be loaded.')), { once: true });
      if (!existing) {
        script.src = OFFICE_VIEWER_SCRIPT;
        script.async = true;
        script.dataset.senbetOfficeViewer = 'true';
        document.head.appendChild(script);
      }
    }).catch((error) => {
      officeViewerScriptPromise = null;
      throw error;
    });
  }
  return officeViewerScriptPromise;
}

function getExtension(name: string): string {
  return name.toLowerCase().split('.').pop() || '';
}

function isImageFileName(name: string): boolean {
  return ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(getExtension(name));
}

function isOfficeFileName(name: string): boolean {
  return ['docx', 'doc', 'xlsx', 'xls', 'pptx', 'ppt', 'odt', 'ods', 'odp', 'rtf', 'csv', 'txt', 'md'].includes(getExtension(name));
}

const OfficeViewerElement: any = 'office-viewer';

function OfficeDocumentPreview({ src, fileName, title }: { src: string; fileName: string; title: string }) {
  const [objectUrl, setObjectUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let localObjectUrl = '';
    setError('');
    setObjectUrl('');

    async function preparePreview() {
      try {
        await loadOfficeViewer();
        const token = getStoredToken();
        const response = await fetch(src, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!response.ok) throw new Error(`Preview request failed (HTTP ${response.status}).`);
        const blob = await response.blob();
        localObjectUrl = URL.createObjectURL(new Blob([blob], { type: blob.type || 'application/octet-stream' }));
        if (!cancelled) setObjectUrl(localObjectUrl);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Preview could not be opened.');
      }
    }

    preparePreview();
    return () => {
      cancelled = true;
      if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
    };
  }, [src]);

  if (error) {
    return (
      <div className="glass-card flex min-h-[42vh] flex-col items-center justify-center rounded-2xl px-6 py-10 text-center">
        <FileSpreadsheet className="mb-3 h-10 w-10 text-amber-200" />
        <p className="text-sm font-semibold text-white">ቅድመ-እይታው ሊከፈት አልቻለም</p>
        <p className="mt-2 max-w-lg text-xs text-white/65">{error}</p>
        <p className="mt-2 text-xs text-white/65">ፋይሉን በማውረድ መክፈት ይችላሉ።</p>
      </div>
    );
  }

  if (!objectUrl) {
    return (
      <div className="glass-card flex min-h-[42vh] items-center justify-center rounded-2xl text-sm text-white/75">
        የሰነዱን ቅድመ-እይታ በመጫን ላይ...
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-white/20 bg-white">
      <OfficeViewerElement
        src={objectUrl}
        name={fileName}
        theme="dark"
        aria-label={`${title} — ${fileName}`}
        style={{ display: 'block', width: '100%', height: '65vh' }}
      />
    </div>
  );
}

export function MediaPreviewModal({
  isOpen,
  onClose,
  title,
  description,
  fileType,
  fileUrl,
  fileName,
  entityKind,
  entityId,
  parts,
  telegramParts,
  onSelectPart,
}: MediaPreviewModalProps) {
  const [selectedTgPart, setSelectedTgPart] = useState<number | null>(null);

  useEffect(() => {
    setSelectedTgPart(null);
  }, [entityId, fileUrl]);

  if (!isOpen) return null;

  const hasTelegramParts = !parts && Array.isArray(telegramParts) && telegramParts.length > 0;
  const activeTgPart =
    hasTelegramParts && selectedTgPart !== null
      ? telegramParts!.find((p) => p.partIndex === selectedTgPart) || null
      : null;

  const activeFileName = activeTgPart ? activeTgPart.partFilename : fileName;
  const downloadHref = activeTgPart
    ? activeTgPart.downloadUrl
    : entityKind && entityId
    ? getEntityDownloadUrl(entityKind, entityId, fileUrl, fileName)
    : getFileDownloadUrl(fileUrl, fileName);
  const previewSrc = activeTgPart
    ? activeTgPart.previewUrl
    : getEntityPreviewUrl(entityKind, entityId, fileUrl);

  const isDocImage = fileType === 'doc' && isImageFileName(activeFileName);
  const isOfficeDocument = fileType === 'doc' && isOfficeFileName(activeFileName);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="glass-window flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[24px]">
        <div className="flex items-center justify-between gap-4 border-b border-white/15 px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-white/70">
              {fileType === 'pdf' && <FileText className="h-3.5 w-3.5 text-amber-300" />}
              {fileType === 'doc' && <FileSpreadsheet className="h-3.5 w-3.5 text-amber-300" />}
              {fileType === 'audio' && <Headphones className="h-3.5 w-3.5 text-amber-300" />}
              {fileType === 'video' && <Video className="h-3.5 w-3.5 text-amber-300" />}
              <span className="font-semibold text-amber-200">{fileType.toUpperCase()}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{activeFileName}</span>
            </div>
            <h3 className="mt-0.5 truncate text-lg font-semibold text-white">{title}</h3>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <a href={downloadHref} download={activeFileName} className="glass-btn-secondary px-3.5 py-2">
              <Download className="h-3.5 w-3.5" />
              <span>አውርድ</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
              aria-label="ዝጋ"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-950/35 p-6">
          {description && <p className="mb-4 text-sm leading-relaxed text-white/80">{description}</p>}

          {parts && parts.length > 1 && onSelectPart && (
            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-white/5 p-3">
              <span className="mr-1 text-[11px] font-semibold text-white/70">ክፍሎች / Parts:</span>
              {parts.map((part) => (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => onSelectPart(part.id)}
                  className={`whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${part.id === entityId ? 'bg-amber-300 text-zinc-950 shadow-sm' : 'border border-white/20 bg-white/10 text-white/85 hover:bg-white/20'}`}
                >
                  {part.label}
                </button>
              ))}
            </div>
          )}

          {hasTelegramParts && telegramParts!.length > 1 && (
            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-white/5 p-3">
              <span className="mr-1 text-[11px] font-semibold text-white/70">ማጫወቻ / ክፍሎች:</span>
              <button
                type="button"
                onClick={() => setSelectedTgPart(null)}
                className={`whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${selectedTgPart === null ? 'bg-amber-300 text-zinc-950 shadow-sm' : 'border border-white/20 bg-white/10 text-white/85 hover:bg-white/20'}`}
              >
                ሙሉ ፋይል / Full
              </button>
              {telegramParts!.map((part) => (
                <button
                  key={part.partIndex}
                  type="button"
                  onClick={() => setSelectedTgPart(part.partIndex)}
                  className={`whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${selectedTgPart === part.partIndex ? 'bg-amber-300 text-zinc-950 shadow-sm' : 'border border-white/20 bg-white/10 text-white/85 hover:bg-white/20'}`}
                >
                  {part.partLabel}
                </button>
              ))}
            </div>
          )}

          {fileType === 'pdf' && (
            <div className="overflow-hidden rounded-2xl border border-white/20 bg-white">
              <iframe key={previewSrc} src={previewSrc} title={title} className="h-[68vh] w-full" />
            </div>
          )}

          {isDocImage && (
            <div className="flex justify-center overflow-hidden rounded-2xl border border-white/20 bg-slate-950/60 p-4">
              <img src={previewSrc} alt={activeFileName} className="max-h-[68vh] rounded-xl object-contain" />
            </div>
          )}

          {isOfficeDocument && (
            <OfficeDocumentPreview src={previewSrc} fileName={activeFileName} title={title} />
          )}

          {fileType === 'doc' && !isDocImage && !isOfficeDocument && (
            <div className="glass-card flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
              <FileSpreadsheet className="mb-4 h-10 w-10 text-amber-200" />
              <p className="text-sm font-semibold text-white">{activeFileName}</p>
              <p className="mt-2 max-w-md text-xs text-white/70">
                የዚህ ፋይል አይነት በBrowser ቅድመ-እይታ አይደገፍም። ከታች ያለውን አውርድ በመጫን ይክፈቱት።
              </p>
            </div>
          )}

          {fileType === 'audio' && (
            <div className="glass-card flex flex-col items-center justify-center rounded-2xl px-6 py-12">
              <Headphones className="mb-4 h-10 w-10 text-amber-200" />
              <p className="mb-4 text-sm font-medium text-white">{activeFileName}</p>
              <audio key={previewSrc} controls preload="metadata" src={previewSrc} className="w-full max-w-lg" />
            </div>
          )}

          {fileType === 'video' && (
            <div className="overflow-hidden rounded-2xl border border-white/20 bg-zinc-950">
              <video key={previewSrc} controls preload="metadata" src={previewSrc} className="max-h-[68vh] w-full" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
