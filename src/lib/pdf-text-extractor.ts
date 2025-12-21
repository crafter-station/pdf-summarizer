/**
 * Extracts text content from a PDF given its URL (including blob URLs)
 * This runs entirely client-side using pdfjs-dist
 * Uses dynamic import to avoid SSR issues with DOMMatrix
 */
export async function extractPdfText(pdfUrl: string): Promise<string> {
  // Dynamic import to ensure this only runs on the client
  const pdfjs = await import("pdfjs-dist");

  // Set up the worker
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();

  const loadingTask = pdfjs.getDocument(pdfUrl);
  const pdf = await loadingTask.promise;

  const textParts: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    const pageText = textContent.items
      .map((item) => {
        if ("str" in item) {
          return item.str;
        }
        return "";
      })
      .join(" ");

    if (pageText.trim()) {
      textParts.push(`--- Page ${pageNum} ---\n${pageText}`);
    }
  }

  return textParts.join("\n\n");
}
