import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { Role } from "@/generated/prisma/enums";
import { authOptions } from "@/lib/auth";
import { runHomeworkAssistant, type HomeworkChatMessage } from "@/lib/homework-ai";
import { allowRateLimit } from "@/lib/rate-limit";

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(8000),
});

const bodySchema = z.object({
  messages: z.array(messageSchema).min(1).max(24),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== Role.STUDENT) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!allowRateLimit(`homework-ai:${session.user.id}`, 40, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: "rate_limited", message: "Too many messages this hour. Try again later." },
      { status: 429 },
    );
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const messages: HomeworkChatMessage[] = parsed.data.messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const result = await runHomeworkAssistant(messages);

  if ("error" in result) {
    if (result.error === "not_configured") {
      return NextResponse.json(
        {
          error: "not_configured",
          message:
            "Homework assistant is not configured. Set OPENAI_API_KEY in the server environment (see .env.example).",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: result.error, message: "The assistant could not respond. Try again shortly." },
      { status: 502 },
    );
  }

  return NextResponse.json({ reply: result.text });
}
