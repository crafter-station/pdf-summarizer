import type { IHighlight } from "react-pdf-highlighter";

export type CategoryId = "examples" | "concepts" | "important-facts";

export interface Category {
  id: CategoryId;
  name: string;
  color: string;
  bgColor: string;
}

export const CATEGORIES: Category[] = [
  {
    id: "examples",
    name: "Examples",
    color: "#22c55e", // green-500
    bgColor: "rgba(34, 197, 94, 0.3)",
  },
  {
    id: "concepts",
    name: "Concepts",
    color: "#3b82f6", // blue-500
    bgColor: "rgba(59, 130, 246, 0.3)",
  },
  {
    id: "important-facts",
    name: "Important Facts",
    color: "#eab308", // yellow-500
    bgColor: "rgba(234, 179, 8, 0.3)",
  },
];

export interface Highlight extends IHighlight {
  name: string;
  categoryId: CategoryId;
  createdAt: number;
}

export function getCategoryById(id: CategoryId): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

export function generateHighlightName(text: string, maxLength = 15): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (trimmed.length <= maxLength) {
    return trimmed;
  }
  return `${trimmed.slice(0, maxLength)}...`;
}
