import React, { useRef, useState } from 'react';
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';

function compressImageToDataUrl(file, maxWidth = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      if (file.type === 'image/gif' || file.size <= 350 * 1024) {
        resolve(result);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export default function ImageDropzone({
  value,
  onChange,
  label = 'Upload photo from device',
  hint = 'PNG, JPG, WebP or GIF — drag & drop or click to choose',
  compact = false,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please pick a valid image file (PNG, JPG, WebP, or GIF).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError('Image is larger than 12 MB — please choose a smaller file.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setFileName(file.name);
      onChange(dataUrl);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const clear = (e) => {
    e.stopPropagation();
    setFileName('');
    setError('');
    if (inputRef.current) inputRef.current.value = '';
    onChange('');
  };

  return (
    <div className="stack-sm" style={{ gap: 6 }}>
      {label ? <span className="field-label" style={{ marginBottom: 0 }}>{label}</span> : null}

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        style={{ display: 'none' }}
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {value ? (
        <div className="dropzone-preview">
          <img src={value} alt="Selected upload preview" />
          <div className="dropzone-preview-bar">
            <span className="text-xs" style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {fileName || 'Attached image ready'}
            </span>
            <div className="row" style={{ gap: 6 }}>
              <button
                type="button"
                className="btn chip-glass btn-sm"
                style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                onClick={() => inputRef.current?.click()}
              >
                Replace
              </button>
              <button
                type="button"
                className="btn btn-danger-soft btn-sm"
                style={{ padding: '4px 8px' }}
                onClick={clear}
                aria-label="Remove photo"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          className={`dropzone ${dragging ? 'dragging' : ''} ${compact ? 'compact' : ''}`}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          <span className="dropzone-icon">
            {busy ? <UploadCloud size={18} /> : <ImagePlus size={18} />}
          </span>
          <div>
            <strong className="text-sm">{busy ? 'Preparing image…' : 'Choose image from files'}</strong>
            <div className="text-xs muted">{hint}</div>
          </div>
        </div>
      )}

      {error ? <div className="text-xs" style={{ color: 'var(--danger)', fontWeight: 600 }}>{error}</div> : null}
    </div>
  );
}
