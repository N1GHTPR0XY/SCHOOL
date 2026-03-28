const SYSTEM_PROMPT = `You are a homework study assistant for school students.
Rules:
- Help with concepts, strategies, and step-by-step reasoning. Do not produce text that can be submitted as a finished graded assignment (e.g. full essays, complete worksheet answers) when the student is clearly asking for that.
- Prefer hints, guiding questions, and partial examples. If they need the full solution for practice, suggest they check with their teacher.
- Keep answers clear and appropriately short unless the student asks for more depth.
- If the topic is unsafe or not school-related in a harmful way, refuse briefly and redirect to appropriate help.`;

export type HomeworkChatMessage = { role: "user" | "assistant"; content: string };

export async function runHomeworkAssistant(
  messages: HomeworkChatMessage[],
): Promise<{ text: string } | { error: string }> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey?.trim()) {
    return { error: "not_configured" };
  }

  const model = process.env.HOMEWORK_AI_MODEL?.trim() || "gpt-4o-mini";
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");

  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
      max_tokens: 900,
      temperature: 0.6,
    }),
  });

  if (!res.ok) {
    return { error: "provider_error" };
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    return { error: "empty_response" };
  }

  return { text };
}
