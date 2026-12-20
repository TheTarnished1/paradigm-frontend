"use client";

import { useState, useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MessageSquare, Sparkles, Brain } from "lucide-react";

export function SelectionActionPill({
  containerRef,
  onAskTutor,
  onUnpack,
  onQuizExcerpt,
}) {
  const sysReduced = useReducedMotion();
  const [selection, setSelection] = useState(null); // { text, top, left }

  useEffect(() => {
    const readSelection = () => {
      const container = containerRef?.current;
      if (!container) return;
      if (document.querySelector('[role="dialog"]')) {
        setSelection(null);
        return;
      }
      const activeEl = document.activeElement;
      const activeTag = (activeEl?.tagName || "").toLowerCase();
      if (
        activeTag === "input" ||
        activeTag === "textarea" ||
        activeTag === "select" ||
        activeEl?.isContentEditable
      ) {
        setSelection(null);
        return;
      }
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setSelection(null);
        return;
      }
      const text = sel.toString().trim();
      if (text.length < 8 || text.length > 420) {
        setSelection(null);
        return;
      }
      const range = sel.getRangeAt(0);
      const ancestor = range.commonAncestorContainer;
      if (!container.contains(ancestor)) {
        setSelection(null);
        return;
      }
      const anchorEl =
        ancestor.nodeType === 1 ? ancestor : ancestor.parentElement;
      if (anchorEl?.closest?.('input, textarea, select, [contenteditable="true"], [role="dialog"]')) {
        setSelection(null);
        return;
      }
      const rect = range.getBoundingClientRect();
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        setSelection(null);
        return;
      }
      const centerX = Math.max(120, Math.min(window.innerWidth - 120, rect.left + rect.width / 2));
      const topY = rect.top > 72 ? rect.top - 48 : rect.bottom + 10;
      setSelection({ text, top: topY, left: centerX });
    };

    const handleClear = () => setSelection(null);
    const handleKey = (e) => {
      if (e.key === "Escape") {
        setSelection(null);
        return;
      }
      readSelection();
    };

    document.addEventListener("pointerup", readSelection);
    document.addEventListener("keyup", handleKey);
    window.addEventListener("scroll", handleClear, { passive: true });
    window.addEventListener("resize", handleClear, { passive: true });
    return () => {
      document.removeEventListener("pointerup", readSelection);
      document.removeEventListener("keyup", handleKey);
      window.removeEventListener("scroll", handleClear);
      window.removeEventListener("resize", handleClear);
    };
  }, [containerRef]);

  if (!selection) return null;

  const fire = (fn) => {
    const excerpt = selection.text;
    setSelection(null);
    window.getSelection()?.removeAllRanges();
    fn(excerpt);
  };

  return (
    <div
      style={{
        position: "fixed",
        top: selection.top,
        left: selection.left,
        transform: "translateX(-50%)",
      }}
      className="no-print z-40"
    >
      <motion.div
        role="toolbar"
        aria-label="Selection study actions"
        initial={sysReduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }}
        animate={sysReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
        style={{ transformOrigin: "bottom center" }}
        className="flex items-center divide-x divide-bg/15 rounded-full border border-ink bg-ink px-1 py-1 text-bg shadow-[var(--shadow-overlay)]"
      >
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => fire(onAskTutor)}
          className="inline-flex items-center gap-1.5 rounded-l-full px-2.5 py-1 text-[11px] font-semibold text-bg transition-opacity hover:opacity-85"
        >
          <MessageSquare size={12} className="text-accent-rule" />
          <span>Ask Tutor</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => fire(onUnpack)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-bg transition-opacity hover:opacity-85"
        >
          <Sparkles size={12} className="text-accent-rule" />
          <span>Unpack</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => fire(onQuizExcerpt)}
          className="inline-flex items-center gap-1.5 rounded-r-full px-2.5 py-1 text-[11px] font-semibold text-bg transition-opacity hover:opacity-85"
        >
          <Brain size={12} className="text-accent-rule" />
          <span>Quiz This</span>
        </button>
      </motion.div>
    </div>
  );
}
