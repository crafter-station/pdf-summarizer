import { client } from "@/lib/openai/client";
import type { CategoryId } from "@/types/highlight";

interface HighlightData {
  text: string;
  categoryId: CategoryId;
}

interface SummaryRequest {
  pdfText: string;
  highlights: HighlightData[];
}

export async function POST(request: Request) {
  try {
    const { pdfText, highlights }: SummaryRequest = await request.json();

    if (!pdfText) {
      return new Response(JSON.stringify({ error: "PDF text is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Format highlights by category for the prompt
    const highlightsByCategory = highlights.reduce(
      (acc, h) => {
        if (!acc[h.categoryId]) {
          acc[h.categoryId] = [];
        }
        acc[h.categoryId].push(h.text);
        return acc;
      },
      {} as Record<string, string[]>,
    );

    const highlightsSection = Object.entries(highlightsByCategory)
      .map(([category, texts]) => {
        const categoryName =
          category === "important-facts"
            ? "Important Facts"
            : category.charAt(0).toUpperCase() + category.slice(1);
        return `### ${categoryName}:\n${texts.map((t) => `- "${t}"`).join("\n")}`;
      })
      .join("\n\n");

    const systemPrompt = `You are an expert summarizer. Your task is to create a comprehensive summary of a PDF document, with special focus on the sections that the user has highlighted.

The user has highlighted certain passages and categorized them as:
- Examples: Practical examples or case studies
- Concepts: Key concepts, definitions, or theoretical frameworks  
- Important Facts: Critical facts, statistics, or key information

Create a well-structured summary that:
1. Provides context from the full document
2. Emphasizes and expands on the highlighted sections
3. Connects the highlighted information to the broader document themes
4. Is clear, concise, and actionable

Format your response in Markdown with clear sections.`;

    const userPrompt = `## Full PDF Content:
${pdfText}

${highlights.length > 0 ? `## User's Highlights:\n${highlightsSection}` : "## Note: No highlights provided yet."}

Please create a comprehensive summary that focuses on ${highlights.length > 0 ? "the highlighted sections while providing context from the full document" : "the key points of the document"}.`;

    const stream = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: true,
    });

    // Create a ReadableStream from the OpenAI stream
    const encoder = new TextEncoder();
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (content) {
              controller.enqueue(encoder.encode(content));
            }
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
      },
    });
  } catch (error) {
    console.error("Summary generation error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to generate summary" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}
