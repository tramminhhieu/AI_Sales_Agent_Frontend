import { useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";

const MAX_SIZE_MB = 5;
const ACCEPTED = ["image/jpeg", "image/png"];

interface ImagePickerProps {
  value: string | null;
  onChange: (url: string | null) => void;
}

/**
 * Chọn 1 ảnh chính + xem trước.
 * TẠM THỜI: đọc file thành data URL và gửi thẳng lên (mock lưu trong bộ nhớ).
 * Khi BE có API upload (vd S3 presigned URL): upload file trước → nhận về URL → onChange(url).
 */
export function ImagePicker({ value, onChange }: ImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFile(file: File | undefined) {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) return setError("Please choose a JPG or PNG image.");
    if (file.size > MAX_SIZE_MB * 1024 * 1024) return setError(`The image is larger than ${MAX_SIZE_MB}MB.`);
    setError(null);
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result));
    reader.readAsDataURL(file);
  }

  return (
    <section className="card">
      <div className="card-header">
        <h3>Photo</h3>
      </div>
      <div className="card-body">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(",")}
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = ""; // cho phép chọn lại cùng 1 file
          }}
        />

        {value ? (
          <>
            <div className="aspect-square overflow-hidden rounded-md border border-line bg-surface-hover">
              <img src={value} alt="Product" className="size-full object-cover" />
            </div>
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={() => inputRef.current?.click()}>
                <Upload className="size-4" aria-hidden />
                Replace
              </Button>
              <Button size="sm" variant="danger" onClick={() => onChange(null)}>
                <Trash2 className="size-4" aria-hidden />
                Remove
              </Button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-line-strong bg-surface-subtle text-fg-muted transition-colors hover:border-primary hover:text-primary-text"
          >
            <ImagePlus className="size-5" aria-hidden />
            <span className="text-sm font-medium">Add photo</span>
            <span className="text-xs">JPG or PNG, up to {MAX_SIZE_MB}MB</span>
          </button>
        )}

        {error ? <p className="field-error">{error}</p> : <p className="hint">Square photos look best.</p>}
      </div>
    </section>
  );
}