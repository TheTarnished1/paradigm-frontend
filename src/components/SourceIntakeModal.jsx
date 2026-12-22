"use client";

import { useState, useRef, useEffect } from "react";
import {
  X,
  FileUp,
  FileText,
  Layers,
  Pin,
  Sparkles,
  WifiOff,
  AlertCircle,
  Check,
  Camera,
} from "lucide-react";
import { uploadStudyFile, compileNotesDeck } from "../lib/api";
import { chunkRawText, compileNotesLocally } from "../lib/localDeckCompiler";
import { isImageFile, prepareStudyPhoto } from "../lib/imagePrep";
import { slugify } from "../data/courses";

const MAX_CLIENT_PDF_BYTES = 4 * 1024 * 1024;

export function SourceIntakeModal({
  open,
  onClose,
  onPinSource,
  onAddCompiledCourse,
  onOpenLegal,
}) {
  const [inputTab, setInputTab] = useState("upload"); // "upload" | "photo" | "paste"
  const [targetPath, setTargetPath] = useState("deck"); // "deck" | "grounding"
  const [selectedFile, setSelectedFile] = useState(null);
  const [photoMeta, setPhotoMeta] = useState(null); // { file, previewUrl, originalKB, compressedKB, width, height }
  const [pastedText, setPastedText] = useState("");
  const [deckTitle, setDeckTitle] = useState("");
  const [deckSubtitle, setDeckSubtitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef(null);
  const photoInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    const url = photoMeta?.previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [photoMeta]);

  if (!open) return null;

  const resetForm = () => {
    setSelectedFile(null);
    setPhotoMeta(null);
    setPastedText("");
    setDeckTitle("");
    setDeckSubtitle("");
    setErrorMsg("");
    setStatusNote("");
  };

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    setErrorMsg("");
    setStatusNote("");
    if (!file) return;

    try {
      setStatusNote("Optimizing photo for fast mobile upload...");
      const prepared = await prepareStudyPhoto(file);
      setPhotoMeta(prepared);
      setSelectedFile(null);
      setStatusNote("");
      if (!deckTitle.trim()) {
        const base = (file.name || "Board Notes")
          .replace(/\.(png|jpe?g|webp)$/i, "")
          .replace(/[_-]+/g, " ");
        setDeckTitle(base.slice(0, 48));
      }
    } catch (err) {
      setStatusNote("");
      setErrorMsg(err.message || "Could not prepare that image.");
    } finally {
      if (e.target) e.target.value = "";
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    setErrorMsg("");
    setStatusNote("");
    if (!file) return;

    if (isImageFile(file)) {
      setInputTab("photo");
      await handlePhotoSelect(e);
      return;
    }

    const lower = file.name.toLowerCase();
    if (
      !lower.endsWith(".pdf") &&
      !lower.endsWith(".pptx") &&
      !lower.endsWith(".txt") &&
      !lower.endsWith(".md")
    ) {
      setErrorMsg("Supported formats: .pdf, .pptx, .txt, .md, or photo (.png, .jpg, .webp).");
      return;
    }
    if ((lower.endsWith(".pdf") || lower.endsWith(".pptx")) && file.size > MAX_CLIENT_PDF_BYTES) {
      setErrorMsg("File exceeds 4 MB limit. Compress the deck or paste text directly (0 KB).");
      return;
    }

    setSelectedFile(file);
    setPhotoMeta(null);
    if (!deckTitle.trim()) {
      const base = file.name.replace(/\.(pdf|pptx|txt|md)$/i, "").replace(/[_-]+/g, " ");
      setDeckTitle(base.slice(0, 48));
    }
  };

  const extractSourceMaterial = async () => {
    if (inputTab === "paste") {
      const clean = pastedText.trim();
      if (clean.length < 40) {
        throw new Error("Paste at least a short paragraph of notes (40+ characters).");
      }
      const label = deckTitle.trim() || "Pasted Study Notes";
      const chunks = chunkRawText(clean, label);
      return {
        filename: `${label}.txt`,
        extractedText: clean.slice(0, 30000),
        chunks,
        charCount: clean.length,
        truncated: clean.length > 30000,
      };
    }

    if (inputTab === "photo") {
      if (!photoMeta?.file) {
        throw new Error("Snap or choose a notebook/whiteboard photo first.");
      }
      setStatusNote("Reading handwriting & equations from photo...");
      const res = await uploadStudyFile(photoMeta.file);
      return {
        filename: res.filename || photoMeta.file.name,
        extractedText: res.extracted_text || "",
        chunks:
          Array.isArray(res.chunks) && res.chunks.length > 0
            ? res.chunks
            : chunkRawText(res.extracted_text || "", photoMeta.file.name),
        charCount: res.char_count || (res.extracted_text || "").length,
        truncated: Boolean(res.truncated),
      };
    }

    if (!selectedFile) {
      throw new Error("Choose a .pdf, .pptx, .txt, or .md file first.");
    }

    const lower = selectedFile.name.toLowerCase();
    if (lower.endsWith(".txt") || lower.endsWith(".md")) {
      // Zero-network local parse for plain text & Markdown
      const raw = await selectedFile.text();
      if (raw.trim().length < 20) {
        throw new Error("Selected text file is empty.");
      }
      const chunks = chunkRawText(raw, selectedFile.name);
      return {
        filename: selectedFile.name,
        extractedText: raw.slice(0, 30000),
        chunks,
        charCount: raw.length,
        truncated: raw.length > 30000,
      };
    }

    // PDF and PowerPoint (.pptx) go to /api/upload
    setStatusNote(
      lower.endsWith(".pptx")
        ? "Extracting slide-indexed text from PowerPoint..."
        : "Extracting page-indexed text from PDF..."
    );
    const res = await uploadStudyFile(selectedFile);
    return {
      filename: res.filename || selectedFile.name,
      extractedText: res.extracted_text || "",
      chunks:
        Array.isArray(res.chunks) && res.chunks.length > 0
          ? res.chunks
          : chunkRawText(res.extracted_text || "", selectedFile.name),
      charCount: res.char_count || (res.extracted_text || "").length,
      truncated: Boolean(res.truncated),
    };
  };

  const handleSubmit = async (preferOfflineParse = false) => {
    setBusy(true);
    setErrorMsg("");
    setStatusNote("");

    try {
      const material = await extractSourceMaterial();
      const sourceRecord = {
        id: `src-${Date.now().toString(36)}`,
        filename: material.filename,
        charCount: material.charCount,
        truncated: material.truncated,
        chunks: material.chunks,
        createdAt: new Date().toISOString(),
      };

      // Always pin the source so Tutor citations work seamlessly
      onPinSource(sourceRecord);

      if (targetPath === "grounding") {
        resetForm();
        onClose();
        return;
      }

      // Path B: Compile into native Oris Study Plates
      const title =
        deckTitle.trim() || material.filename.replace(/\.(pdf|pptx|txt|md|png|jpe?g|webp)$/i, "");
      const subtitle = deckSubtitle.trim() || "Imported Study Notes";

      if (preferOfflineParse || !navigator.onLine) {
        const localCourse = compileNotesLocally({
          title,
          subtitle,
          rawText: material.extractedText,
          chunks: material.chunks,
        });
        onAddCompiledCourse(localCourse);
        resetForm();
        onClose();
        return;
      }

      // Online AI-structured deck compile with automatic local fallback
      setStatusNote("Structuring principles, formulas, traps, and worked proofs...");
      try {
        const compiled = await compileNotesDeck({
          title,
          subtitle,
          text: material.extractedText.slice(0, 24000),
          maxTopics: 5,
        });

        const courseId = `custom-${slugify(compiled.course_name || title)}-${Date.now().toString(36).slice(-4)}`;
        const normalizedCourse = {
          id: courseId,
          name: (compiled.course_name || title).slice(0, 60),
          sub: (compiled.course_sub || subtitle).slice(0, 90),
          builtin: false,
          source: "imported-ai",
          sourceId: sourceRecord.id,
          createdAt: new Date().toISOString(),
          topics: (compiled.topics || []).map((t, i) => ({
            id: `${courseId}:${String(i + 1).padStart(2, "0")}-${slugify(t.title)}`,
            title: t.title,
            concept: t.concept,
            formulas: t.formulas?.length ? t.formulas : [t.title],
            tips: t.tips?.length ? t.tips : ["Review definitions and conditions carefully."],
            eg: {
              q: t.eg?.q || `State and apply the core principle of ${t.title}.`,
              a: t.eg?.a || t.concept,
            },
            sourceRefs: t.source_refs || [],
          })),
        };

        if (normalizedCourse.topics.length === 0) {
          throw new Error("Empty AI deck");
        }
        onAddCompiledCourse(normalizedCourse);
      } catch {
        // Automatic offline-capable deterministic fallback
        const fallbackCourse = compileNotesLocally({
          title,
          subtitle,
          rawText: material.extractedText,
          chunks: material.chunks,
        });
        onAddCompiledCourse(fallbackCourse);
      }

      resetForm();
      onClose();
    } catch (err) {
      setErrorMsg(err.message || "Could not process study notes.");
    } finally {
      setBusy(false);
      setStatusNote("");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
        onClick={() => !busy && onClose()}
      />

      <div className="relative z-10 w-full max-w-[580px] overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-overlay)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-5 py-4">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
              SOURCE INTAKE
            </div>
            <h2 id="import-modal-title" className="m-0 text-base font-bold text-ink">
              Import Lecture Notes
            </h2>
          </div>
          <button
            type="button"
            onClick={() => !busy && onClose()}
            aria-label="Close import modal"
            className="grid size-8 place-items-center rounded-lg border border-border bg-surface text-muted hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[78vh] space-y-5 overflow-y-auto px-5 py-5">
          {/* Output Destination Fork */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setTargetPath("deck")}
              className={`flex items-start gap-2.5 rounded-[12px] border p-3 text-left transition-colors ${
                targetPath === "deck"
                  ? "border-ink bg-ink text-bg"
                  : "border-border bg-surface-subtle text-ink hover:border-border-strong"
              }`}
            >
              <Layers size={16} className="mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold">Build Study Plates</div>
                <div
                  className={`mt-0.5 text-[11px] leading-snug ${
                    targetPath === "deck" ? "text-bg/75" : "text-muted"
                  }`}
                >
                  Creates a custom course deck with formulas, traps &amp; Recall Gate + pins source.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTargetPath("grounding")}
              className={`flex items-start gap-2.5 rounded-[12px] border p-3 text-left transition-colors ${
                targetPath === "grounding"
                  ? "border-ink bg-ink text-bg"
                  : "border-border bg-surface-subtle text-ink hover:border-border-strong"
              }`}
            >
              <Pin size={16} className="mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold">Pin for Tutor &amp; Quiz</div>
                <div
                  className={`mt-0.5 text-[11px] leading-snug ${
                    targetPath === "grounding" ? "text-bg/75" : "text-muted"
                  }`}
                >
                  Grounds Tutor answers and quizzes strictly in your notes with [S1] citations.
                </div>
              </div>
            </button>
          </div>

          {/* Input Surface Tabs */}
          <div className="flex flex-wrap border-b border-border">
            {[
              { id: "upload", label: "PDF / PPTX / TXT" },
              { id: "photo", label: "Notebook / Board Photo" },
              { id: "paste", label: "Paste Notes (0 KB)" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setInputTab(tab.id);
                  setErrorMsg("");
                }}
                className={`border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                  inputTab === tab.id
                    ? "border-ink text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {inputTab === "upload" ? (
            <div className="space-y-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/plain,text/markdown,image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="sr-only"
                id="oris-file-upload"
              />
              <label
                htmlFor="oris-file-upload"
                className="flex cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-border-strong bg-surface-subtle px-4 py-7 text-center transition-colors hover:border-ink"
              >
                <FileUp size={20} className="text-accent" />
                <div className="mt-2 text-xs font-semibold text-ink">
                  {selectedFile
                    ? selectedFile.name
                    : "Choose a PDF, PowerPoint (.pptx), TXT, or Photo"}
                </div>
                <div className="tabular mt-1 font-mono text-[10px] text-muted">
                  {selectedFile
                    ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB · ${
                        selectedFile.name.toLowerCase().endsWith(".pdf")
                          ? "Server PDF extraction"
                          : selectedFile.name.toLowerCase().endsWith(".pptx")
                            ? "Server slide extraction"
                            : "0 KB instant local read"
                      }`
                    : "PDF / PPTX max 4 MB · TXT/MD parsed instantly in browser"}
                </div>
              </label>
            </div>
          ) : inputTab === "photo" ? (
            <div className="space-y-3">
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                capture="environment"
                onChange={handlePhotoSelect}
                className="sr-only"
                id="oris-photo-camera"
              />
              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoSelect}
                className="sr-only"
                id="oris-photo-gallery"
              />

              {photoMeta ? (
                <div className="rounded-[12px] border border-border bg-surface-subtle p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-ink">
                        {photoMeta.file.name}
                      </div>
                      <div className="tabular font-mono text-[10px] text-muted">
                        {photoMeta.width}×{photoMeta.height}px · {photoMeta.compressedKB} KB
                        {photoMeta.compressedKB < photoMeta.originalKB
                          ? ` (compressed from ${photoMeta.originalKB} KB)`
                          : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPhotoMeta(null)}
                      className="rounded-[7px] border border-border bg-surface px-2 py-1 font-mono text-[10px] text-muted hover:border-ink hover:text-ink"
                    >
                      Replace
                    </button>
                  </div>
                  <img
                    src={photoMeta.previewUrl}
                    alt="Selected notebook or board preview"
                    className="max-h-44 w-full rounded-[8px] border border-border bg-surface object-contain"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label
                    htmlFor="oris-photo-camera"
                    className="flex cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-accent-rule bg-surface-subtle px-4 py-6 text-center transition-colors hover:border-ink"
                  >
                    <Camera size={20} className="text-accent" />
                    <div className="mt-2 text-xs font-semibold text-ink">Snap Board / Notebook</div>
                    <div className="mt-0.5 font-mono text-[10px] text-muted">
                      Opens phone camera · auto-compressed
                    </div>
                  </label>
                  <label
                    htmlFor="oris-photo-gallery"
                    className="flex cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-border-strong bg-surface-subtle px-4 py-6 text-center transition-colors hover:border-ink"
                  >
                    <FileUp size={20} className="text-accent" />
                    <div className="mt-2 text-xs font-semibold text-ink">Upload Saved Photo</div>
                    <div className="mt-0.5 font-mono text-[10px] text-muted">
                      PNG, JPG, or WebP · OCR + equations
                    </div>
                  </label>
                </div>
              )}
            </div>
          ) : (
            <div>
              <label
                htmlFor="oris-paste-notes"
                className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
              >
                <span>Paste class notes, summaries, or past questions</span>
                <span className="tabular">{pastedText.length.toLocaleString()} chars</span>
              </label>
              <textarea
                id="oris-paste-notes"
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                rows={6}
                placeholder="Paste headings, definitions, formulas, and worked examples here..."
                className="w-full resize-y rounded-[12px] border border-border bg-surface-subtle p-3 font-mono text-xs leading-relaxed text-ink placeholder:text-muted/65 focus:border-ink focus:bg-surface focus:outline-none"
              />
            </div>
          )}

          {/* Optional Course Title / Subtitle */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="oris-deck-title"
                className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
              >
                Course / Deck Title
              </label>
              <input
                id="oris-deck-title"
                type="text"
                value={deckTitle}
                onChange={(e) => setDeckTitle(e.target.value)}
                placeholder="e.g. CHM 102 or GST 104"
                maxLength={60}
                className="w-full rounded-[9px] border border-border bg-surface px-3 py-2 text-xs text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="oris-deck-sub"
                className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
              >
                Subtitle / Module
              </label>
              <input
                id="oris-deck-sub"
                type="text"
                value={deckSubtitle}
                onChange={(e) => setDeckSubtitle(e.target.value)}
                placeholder="e.g. Organic Reactions · Week 4"
                maxLength={90}
                className="w-full rounded-[9px] border border-border bg-surface px-3 py-2 text-xs text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[10px] border border-accent-rule bg-surface-subtle p-3 text-xs text-accent-linen"
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {statusNote && (
            <div className="flex items-center gap-2 font-mono text-[11px] text-muted">
              <FileText size={13} className="text-accent" />
              <span>{statusNote}</span>
            </div>
          )}

          <p className="m-0 text-[11px] leading-relaxed text-muted">
            Offline paste &amp; Instant Offline Parse stay 100% on your device. PDF extraction,
            photo OCR, and AI Deck Compile process your note content via our API. Only import notes
            you have the right to use for personal study.{" "}
            {onOpenLegal && (
              <button
                type="button"
                onClick={() => onOpenLegal("privacy")}
                className="font-medium text-accent-linen underline underline-offset-2 hover:text-ink"
              >
                Privacy &amp; Terms
              </button>
            )}
          </p>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-subtle px-5 py-3.5">
          {targetPath === "deck" ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSubmit(true)}
              className="inline-flex items-center gap-1.5 rounded-[9px] border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-ink disabled:opacity-50"
            >
              <WifiOff size={13} />
              <span>Instant Offline Parse (0 KB)</span>
            </button>
          ) : (
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
              Stored locally after extraction
            </span>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => handleSubmit(false)}
            className="inline-flex items-center gap-1.5 rounded-[9px] bg-ink px-4 py-2 text-xs font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {targetPath === "deck" ? <Sparkles size={13} /> : <Check size={13} />}
            <span>
              {busy
                ? "Processing..."
                : targetPath === "deck"
                  ? "Compile Study Plates"
                  : "Pin Reference Source"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
