"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CategoryId, Highlight } from "@/types/highlight";
import { generateHighlightName } from "@/types/highlight";

interface PDFState {
  // PDF state (not persisted - files can't be stored in localStorage)
  pdfUrl: string | null;
  pdfName: string | null;

  // Highlights (persisted)
  highlights: Highlight[];

  // Selected category for new highlights
  selectedCategory: CategoryId;

  // Scroll target for navigation
  scrollToHighlightId: string | null;

  // PDF text content (persisted) - extracted in background on upload
  pdfText: string | null;
  pdfTextLoading: boolean;
  pdfTextError: string | null;

  // Summary (persisted)
  summary: string | null;
  summaryLoading: boolean;

  // Actions
  setPdf: (url: string, name: string) => void;
  clearPdf: () => void;
  addHighlight: (highlight: Omit<Highlight, "name" | "createdAt">) => void;
  removeHighlight: (id: string) => void;
  updateHighlightName: (id: string, name: string) => void;
  setSelectedCategory: (category: CategoryId) => void;
  scrollToHighlight: (id: string) => void;
  clearScrollTarget: () => void;
  clearAllHighlights: () => void;
  clearAll: () => void;

  // PDF text extraction actions
  setPdfText: (text: string) => void;
  setPdfTextLoading: (loading: boolean) => void;
  setPdfTextError: (error: string | null) => void;

  // Summary actions
  setSummary: (summary: string) => void;
  appendToSummary: (chunk: string) => void;
  setSummaryLoading: (loading: boolean) => void;
  clearSummary: () => void;
}

export const usePDFStore = create<PDFState>()(
  persist(
    (set, get) => ({
      pdfUrl: null,
      pdfName: null,
      highlights: [],
      selectedCategory: "concepts",
      scrollToHighlightId: null,
      pdfText: null,
      pdfTextLoading: false,
      pdfTextError: null,
      summary: null,
      summaryLoading: false,

      setPdf: (url, name) => set({ pdfUrl: url, pdfName: name }),

      clearPdf: () => {
        const currentUrl = get().pdfUrl;
        if (currentUrl) {
          URL.revokeObjectURL(currentUrl);
        }
        set({
          pdfUrl: null,
          pdfName: null,
          highlights: [],
          pdfText: null,
          pdfTextLoading: false,
          pdfTextError: null,
          summary: null,
          summaryLoading: false,
        });
      },

      addHighlight: (highlight) => {
        const text = highlight.content.text || "";
        const name = generateHighlightName(text);

        set((state) => ({
          highlights: [
            ...state.highlights,
            {
              ...highlight,
              name,
              createdAt: Date.now(),
            },
          ],
        }));
      },

      removeHighlight: (id) =>
        set((state) => ({
          highlights: state.highlights.filter((h) => h.id !== id),
        })),

      updateHighlightName: (id, name) =>
        set((state) => ({
          highlights: state.highlights.map((h) =>
            h.id === id ? { ...h, name } : h,
          ),
        })),

      setSelectedCategory: (category) => set({ selectedCategory: category }),

      scrollToHighlight: (id) => set({ scrollToHighlightId: id }),

      clearScrollTarget: () => set({ scrollToHighlightId: null }),

      clearAllHighlights: () =>
        set({ highlights: [], scrollToHighlightId: null }),

      clearAll: () => {
        const currentUrl = get().pdfUrl;
        if (currentUrl) {
          URL.revokeObjectURL(currentUrl);
        }
        set({
          pdfUrl: null,
          pdfName: null,
          highlights: [],
          scrollToHighlightId: null,
          pdfText: null,
          pdfTextLoading: false,
          pdfTextError: null,
          summary: null,
          summaryLoading: false,
        });
      },

      // PDF text extraction actions
      setPdfText: (text) =>
        set({ pdfText: text, pdfTextLoading: false, pdfTextError: null }),
      setPdfTextLoading: (loading) => set({ pdfTextLoading: loading }),
      setPdfTextError: (error) =>
        set({ pdfTextError: error, pdfTextLoading: false }),

      // Summary actions
      setSummary: (summary) => set({ summary, summaryLoading: false }),
      appendToSummary: (chunk) =>
        set((state) => ({ summary: (state.summary || "") + chunk })),
      setSummaryLoading: (loading) => set({ summaryLoading: loading }),
      clearSummary: () => set({ summary: null, summaryLoading: false }),
    }),
    {
      name: "pdf-summarizer-storage",
      partialize: (state) => ({
        highlights: state.highlights,
        selectedCategory: state.selectedCategory,
        pdfText: state.pdfText,
        summary: state.summary,
      }),
    },
  ),
);
