"use client";

import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { usePDFStore } from "@/stores/pdf-store";

export function UploadZone() {
  const setPdf = usePDFStore((state) => state.setPdf);

  const handleFile = useCallback(
    (file: File) => {
      if (file.type !== "application/pdf") {
        alert("Please upload a PDF file");
        return;
      }
      const url = URL.createObjectURL(file);
      setPdf(url, file.name);
    },
    [setPdf],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile],
  );

  return (
    <Card
      className="flex h-full flex-col items-center justify-center gap-6 border-2 border-dashed p-8"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      <div className="flex flex-col items-center gap-2 text-center">
        <svg
          className="h-16 w-16 text-muted-foreground"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <title>PDF Icon</title>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <h2 className="text-xl font-semibold">Upload a PDF</h2>
        <p className="text-sm text-muted-foreground">
          Drag and drop your PDF here, or click to browse
        </p>
      </div>

      <Button asChild>
        <label className="cursor-pointer">
          Choose File
          <input
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={handleInputChange}
          />
        </label>
      </Button>
    </Card>
  );
}
