import React, { useState, useRef } from "react";
import {
  Upload,
  Trash2,
  Star,
  ArrowLeft,
  ArrowRight,
  Link as LinkIcon,
  Sparkles,
  Eye,
} from "lucide-react";
import api from "../../services/api";
import { resolveImageUrl, handleImageError } from "../../utils/imageUrl";
import { Modal } from "../ui/Modal";

interface TurfImageManagerProps {
  images: string[];
  onChange: (newImages: string[]) => void;
}

const PRESET_ATHLETIC_PHOTOS = [
  {
    name: "Tournament Football Arena (Floodlit)",
    url: "https://images.unsplash.com/photo-1575361204480-aadea25e6e68?auto=format&fit=crop&w=1200&q=80",
    tag: "Football",
  },
  {
    name: "FIFA Monofilament Pitch (Daylight)",
    url: "https://images.unsplash.com/photo-1529900748604-07564a03e7a6?auto=format&fit=crop&w=1200&q=80",
    tag: "Football",
  },
  {
    name: "Box Cricket & Futsal Enclosure",
    url: "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80",
    tag: "Cricket",
  },
  {
    name: "Cricket Bowling Nets & Pitch",
    url: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1200&q=80",
    tag: "Cricket",
  },
  {
    name: "All-Weather Multi-Sport Dome",
    url: "https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=1200&q=80",
    tag: "Multi-Sport",
  },
  {
    name: "Indoor Badminton & Futsal Arena",
    url: "https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=1200&q=80",
    tag: "Indoor",
  },
];

export const TurfImageManager: React.FC<TurfImageManagerProps> = ({
  images,
  onChange,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlInputValue, setUrlInputValue] = useState("");
  const [showPresets, setShowPresets] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle local file uploads with server WebP processing
  const handleFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setUploadError(null);

    const fileList = Array.from(files);
    // Client-side file size and format guard
    for (const file of fileList) {
      if (file.size > 10 * 1024 * 1024) {
        setUploadError(`File "${file.name}" exceeds the 10MB limit. Please select smaller images.`);
        return;
      }
      const ext = file.name.toLowerCase();
      if (!ext.match(/\.(jpe?g|png|webp|gif)$/i)) {
        setUploadError(`File "${file.name}" has an unsupported format. Please upload JPG, PNG, or WebP.`);
        return;
      }
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      fileList.forEach((file) => {
        formData.append("images", file);
      });

      const response = await api.post("/turfs/upload-image/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (response.data && Array.isArray(response.data.urls) && response.data.urls.length > 0) {
        onChange([...images, ...response.data.urls]);
      } else if (response.data && response.data.url) {
        onChange([...images, response.data.url]);
      } else {
        throw new Error("No image URLs returned from upload server.");
      }
    } catch (err: any) {
      console.error("Server image upload failed:", err);
      const serverMsg =
        err?.response?.data?.error ||
        err?.message ||
        "Upload failed. Please ensure the backend is running and valid image files were selected.";
      setUploadError(serverMsg);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleAddUrl = () => {
    if (!urlInputValue.trim()) return;
    onChange([...images, urlInputValue.trim()]);
    setUrlInputValue("");
    setShowUrlInput(false);
  };

  const handleSetCover = (index: number) => {
    if (index === 0) return;
    const item = images[index];
    const filtered = images.filter((_, i) => i !== index);
    onChange([item, ...filtered]);
  };

  const handleMove = (index: number, direction: "left" | "right") => {
    const targetIndex = direction === "left" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    const newArr = [...images];
    const temp = newArr[index];
    newArr[index] = newArr[targetIndex];
    newArr[targetIndex] = temp;
    onChange(newArr);
  };

  const handleRemove = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  const handleAddPreset = (url: string) => {
    if (images.includes(url)) return;
    onChange([...images, url]);
  };

  return (
    <div className="space-y-4">
      {/* Top action row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="block text-xs font-bold text-slate-800">
            Pitch Gallery &amp; Media ({images.length} photos)
          </span>
          <span className="text-[11px] text-slate-600">
            Upload custom high-res photos from your device, drag &amp; drop, or add image URLs.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowUrlInput(!showUrlInput)}
            aria-expanded={showUrlInput}
            className="min-h-[44px] md:min-h-0 inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
          >
            <LinkIcon className="w-3 h-3 text-slate-600" aria-hidden="true" />
            <span>{showUrlInput ? "Hide URL" : "+ Add by URL"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPresets(!showPresets)}
            aria-expanded={showPresets}
            className="min-h-[44px] md:min-h-0 inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#047857] text-xs font-bold border border-emerald-200 transition-all cursor-pointer"
          >
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            <span>Preset Gallery</span>
          </button>
        </div>
      </div>

      {/* URL Input Row */}
      {showUrlInput && (
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            aria-label="Image URL"
            placeholder="Paste image link (e.g. https://...)"
            value={urlInputValue}
            onChange={(e) => setUrlInputValue(e.target.value)}
            className="flex-1 min-h-[44px] md:min-h-0 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-[#047857]"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="min-h-[44px] md:min-h-0 px-3 py-1.5 bg-[#047857] text-white rounded-lg text-xs font-bold hover:bg-[#065F46] cursor-pointer shrink-0"
          >
            Add Image
          </button>
        </div>
      )}

      {/* Athletic Presets Drawer */}
      {showPresets && (
        <div className="p-3 bg-emerald-50/50 rounded-2xl border border-emerald-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-[#047857] tracking-wider">
              Quick Athletic Turf Presets
            </span>
            <button
              type="button"
              onClick={() => setShowPresets(false)}
              aria-label="Close preset gallery"
              className="min-h-[44px] md:min-h-0 px-2 text-xs text-slate-600 hover:text-slate-900 font-bold cursor-pointer"
            >
              ✕ Close
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PRESET_ATHLETIC_PHOTOS.map((preset, idx) => {
              const isAdded = images.includes(preset.url);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAdded}
                  onClick={() => !isAdded && handleAddPreset(preset.url)}
                  className={`relative group rounded-xl overflow-hidden border text-left transition-all ${
                    isAdded
                      ? "border-emerald-500 opacity-60 cursor-not-allowed"
                      : "border-slate-200 hover:border-emerald-500 hover:shadow-sm cursor-pointer"
                  }`}
                >
                  <img
                    src={resolveImageUrl(preset.url, preset.tag)}
                    alt={preset.name}
                    className="w-full h-16 object-cover"
                    referrerPolicy="no-referrer"
                    crossOrigin="anonymous"
                    onError={(e) => handleImageError(e, preset.tag)}
                  />
                  <div className="absolute inset-0 bg-slate-900/50 p-1.5 flex flex-col justify-between text-white">
                    <span className="text-[9px] font-bold bg-black/70 px-1 py-0.5 rounded self-start">
                      {preset.tag}
                    </span>
                    <span className="text-[10px] font-bold leading-tight line-clamp-1">
                      {isAdded ? "✓ Added" : preset.name}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all flex flex-col items-center justify-center space-y-3 ${
          isDragging
            ? "border-[#047857] bg-[#ECFDF5]/50 scale-[1.01]"
            : "border-slate-300 hover:border-[#047857] bg-slate-50/40"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          aria-label="Upload turf images"
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files);
          }}
        />

        <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] text-[#047857] flex items-center justify-center shadow-xs" aria-hidden="true">
          {isUploading ? (
            <div className="w-6 h-6 border-2 border-[#047857] border-t-transparent rounded-full animate-spin" />
          ) : (
            <Upload className="w-6 h-6" />
          )}
        </div>

        <div>
          <p className="text-xs font-bold text-slate-800">
            {isUploading
              ? "Uploading & processing image files..."
              : "Drop image files here, or browse from your device"}
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5">
            Supports JPEG, PNG, WebP (Multi-select enabled, up to 10MB per file)
          </p>
        </div>

        <button
          type="button"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[44px] md:min-h-0 px-4 py-2 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
        >
          Browse Image Files
        </button>
      </div>

      {/* Upload Error Banner */}
      {uploadError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between animate-in fade-in duration-200">
          <div className="flex items-center space-x-2">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" aria-hidden="true" />
            <span className="font-semibold">{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            aria-label="Dismiss upload error"
            className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 flex items-center justify-center text-rose-600 hover:text-rose-800 text-sm font-bold ml-2 cursor-pointer px-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Gallery Strip with Controls */}
      {images.length > 0 && (
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-slate-600 block">
            Current Images ({images.length}) — First photo is the main cover
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {images.map((imgUrl, idx) => {
              const isCover = idx === 0;
              return (
                <div
                  key={idx}
                  className={`group relative rounded-2xl overflow-hidden border bg-white shadow-xs transition-all ${
                    isCover
                      ? "ring-2 ring-[#047857] border-emerald-600"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <img
                    src={resolveImageUrl(imgUrl)}
                    alt={`Turf image ${idx + 1}`}
                    className="w-full h-28 sm:h-24 object-cover"
                    referrerPolicy="no-referrer"
                    crossOrigin="anonymous"
                    onError={handleImageError}
                  />

                  {/* Cover badge */}
                  {isCover ? (
                    <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-[#047857] text-white text-[10px] font-extrabold flex items-center space-x-1 shadow-sm">
                      <Star className="w-2.5 h-2.5 fill-white" aria-hidden="true" />
                      <span>Main Cover</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSetCover(idx);
                      }}
                      className="absolute top-1.5 left-1.5 min-h-[32px] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 px-2 py-0.5 rounded-md bg-black/80 hover:bg-[#047857] text-white text-[10px] font-bold transition-all cursor-pointer"
                    >
                      Make Cover
                    </button>
                  )}

                  {/* Action overlay buttons */}
                  <div className="absolute bottom-1.5 right-1.5 flex items-center space-x-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity bg-black/75 backdrop-blur-xs p-1 rounded-lg">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMove(idx, "left");
                        }}
                        title="Move left"
                        aria-label={`Move image ${idx + 1} left`}
                        className="min-w-[32px] min-h-[32px] md:min-w-0 md:min-h-0 flex items-center justify-center p-1 text-white hover:text-emerald-300 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}

                    {idx < images.length - 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMove(idx, "right");
                        }}
                        title="Move right"
                        aria-label={`Move image ${idx + 1} right`}
                        className="min-w-[32px] min-h-[32px] md:min-w-0 md:min-h-0 flex items-center justify-center p-1 text-white hover:text-emerald-300 cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewImage(imgUrl);
                      }}
                      title="Preview"
                      aria-label={`Preview image ${idx + 1}`}
                      className="min-w-[32px] min-h-[32px] md:min-w-0 md:min-h-0 flex items-center justify-center p-1 text-white hover:text-blue-300 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemove(idx);
                      }}
                      title="Delete"
                      aria-label={`Delete image ${idx + 1}`}
                      className="min-w-[32px] min-h-[32px] md:min-w-0 md:min-h-0 flex items-center justify-center p-1 text-white hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Lightbox Preview Modal */}
      <Modal
        isOpen={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title="Image High-Res Preview"
        maxWidth="2xl"
      >
        {previewImage && (
          <div className="bg-slate-900 rounded-2xl overflow-hidden p-2 border border-slate-700">
            <img
              src={resolveImageUrl(previewImage)}
              alt="Preview"
              className="w-full max-h-[70vh] object-contain rounded-xl mx-auto"
              referrerPolicy="no-referrer"
              crossOrigin="anonymous"
              onError={handleImageError}
            />
          </div>
        )}
      </Modal>
    </div>
  );
};
