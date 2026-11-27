import React, { useRef, useState } from 'react';
import { Upload, FileText, X, AlertCircle } from 'lucide-react';

interface SelectedFileInfo {
  fileName: string;
  fileType: string;
  fileSizeKB: number;
  previewDataUrl?: string;
}

interface FileUploadFieldProps {
  accept?: string;
  maxSizeMB?: number;
  onFileSelected: (file: SelectedFileInfo | null) => void;
  label?: string;
}

export const FileUploadField: React.FC<FileUploadFieldProps> = ({
  accept = '.pdf,.png,.jpg,.jpeg,.csv,.xlsx,.txt',
  maxSizeMB = 2,
  onFileSelected,
  label = 'Select File (Local Browser Demo Storage)',
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selected, setSelected] = useState<SelectedFileInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const maxBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxBytes) {
      setError(`File exceeds the ${maxSizeMB} MB browser demo storage limit.`);
      onFileSelected(null);
      return;
    }

    const baseInfo: SelectedFileInfo = {
      fileName: file.name,
      fileType: file.type || 'application/octet-stream',
      fileSizeKB: Math.max(1, Math.round(file.size / 1024)),
    };

    if (file.type.startsWith('image/') && file.size <= 512 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        const withPreview = { ...baseInfo, previewDataUrl: String(reader.result) };
        setSelected(withPreview);
        onFileSelected(withPreview);
      };
      reader.readAsDataURL(file);
    } else {
      setSelected(baseInfo);
      onFileSelected(baseInfo);
    }
  };

  const clearFile = () => {
    setSelected(null);
    setError(null);
    onFileSelected(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">{label}</label>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />
      {!selected ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full border-2 border-dashed border-slate-200 hover:border-[#0D8A7E] rounded-xl p-5 text-center transition-colors bg-slate-50/60 hover:bg-[#EDF9F4]/40"
        >
          <Upload className="w-6 h-6 text-[#0D8A7E] mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">Click to choose a file from your device</p>
          <p className="text-xs text-slate-500 mt-1">
            Accepted: {accept} · Max {maxSizeMB} MB · Stored locally in browser demo mode
          </p>
        </button>
      ) : (
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#0D8A7E]/30 bg-[#EDF9F4]/50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#0D8A7E]/15 text-[#0D8A7E] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#0F223A] truncate">{selected.fileName}</p>
              <p className="text-xs text-slate-500 tabular-nums">{selected.fileSizeKB} KB · Ready to save</p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearFile}
            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-white transition-colors"
            aria-label="Remove selected file"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {error && (
        <p className="flex items-center gap-1.5 text-xs text-red-600 mt-1.5">
          <AlertCircle className="w-3.5 h-3.5" />
          {error}
        </p>
      )}
    </div>
  );
};
