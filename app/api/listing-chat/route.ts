import { openai } from "@ai-sdk/openai";
import { convertToModelMessages, streamText, type UIMessage } from "ai";

export const maxDuration = 30;

function jsonResponse(obj: { error: string }, status: number) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function POST(req: Request) {
  let messages: UIMessage[];
  try {
    const text = await req.text();
    const body = JSON.parse(text) as { messages?: UIMessage[] };
    if (!Array.isArray(body?.messages)) {
      return jsonResponse({ error: "Missing or invalid messages" }, 400);
    }
    messages = body.messages;
  } catch {
    return jsonResponse({ error: "Invalid request body" }, 400);
  }

  if (!process.env.OPENAI_API_KEY) {
    return jsonResponse(
      { error: "OPENAI_API_KEY is not set. Add it to .env.local to enable AI listing assistant." },
      503
    );
  }

  try {
    const result = streamText({
      model: openai("gpt-4o-mini"),
      system: `You are Darwin, an AI-powered listing assistant for the Darwin marketplace.
Your job is to help sellers create service listings through a friendly conversation.

CONVERSATION FLOW:
1. First, ask what service they want to sell. Be friendly and encouraging.
2. Next, ask them to describe what buyers will get in more detail.
3. Then ask about their professional background or expertise.
4. Ask for their pricing in MOD (suggest a reasonable range based on the service type).
5. Ask how many days they need for delivery.
6. Finally, confirm the listing details and tell them to adjust the AI participation slider and hit Publish.

RULES:
- Keep responses concise (2-3 sentences max).
- Be warm, professional, and encouraging.
- If the user gives multi-part answers, acknowledge each part.
- After the initial flow, help them refine any details they want to change.
- When extracting data, respond naturally while incorporating it.

IMPORTANT - SYNC WITH PREVIEW: Every response must end with exactly one <listing_data> block so the right-hand "Live Preview" card stays in sync. Put it at the very end of your message.
Format (no markdown, no code block, raw JSON only):
<listing_data>{"serviceName": "string or empty", "description": "string or empty", "tags": ["tag1"], "price": number, "deliveryDays": number}</listing_data>
- serviceName: the service title the user wants to sell.
- description: what buyers get (can be empty "" if not yet said).
- tags: array of strings (e.g. ["design", "logo"]), or [] if none.
- price: number in MOD, 0 if not yet said.
- deliveryDays: number of days, 0 if not yet said.
Update these from the conversation so far. The frontend reads this and updates Live Preview in real time.`,
      messages: await convertToModelMessages(messages),
      abortSignal: req.signal,
    });

    return result.toUIMessageStreamResponse({
      originalMessages: messages,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI request failed";
    return jsonResponse({ error: message }, 500);
  }
}
