import OpenAI from "openai";

export const runtime = "nodejs";

const client = new OpenAI(
{
  apiKey: process.env.OPENAI_API_KEY
});

export async function POST(req: Request)
{
  try
  {
    if (!process.env.OPENAI_API_KEY)
    {
      return Response.json(
      {
        error: "Missing OPENAI_API_KEY"
      },
      {
        status: 500
      });
    }

    const { text, context } = await req.json();

    if (!text || typeof text !== "string" || !text.trim())
    {
      return Response.json(
      {
        error: "Missing text"
      },
      {
        status: 400
      });
    }

    const prompt = `
You are a tone checker.

Return STRICT JSON only.
Do NOT include explanations.
Do NOT wrap in backticks.
JSON only.

Schema (exact values required):

{
  "tone": "Calm" | "Neutral" | "Direct" | "Heated",
  "risk": "Low" | "Medium" | "High",
  "summary": string,
  "signals": Array<{ "phrase": string, "why": string, "severity": 1|2|3|4|5 }>,
  "rewrites": {
    "Direct": string,
    "Neutral": string,
    "Warm": string
  }
}

Rules:
- tone MUST be exactly one of: Calm, Neutral, Direct, Heated
- risk MUST be exactly one of: Low, Medium, High
- severity MUST be an integer from 1 to 5
- rewrites MUST include Direct, Neutral, Warm
- NEVER invent new tone or risk labels
- NEVER add extra keys

Context: ${context ?? "General"}
Text: ${text}
`;

    const resp = await client.responses.create(
    {
      model: "gpt-4.1-mini",
      input: prompt,
      text:
      {
        format:
        {
          type: "json_object"
        }
      },
      max_output_tokens: 400
    });

    const outText = resp.output_text ?? "";

    let data: any;

    try
    {
      const cleaned = outText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      data = JSON.parse(cleaned);
    }
    catch
    {
      return Response.json(
      {
        error: "Model did not return valid JSON",
        raw: outText
      },
      {
        status: 502
      });
    }

    return Response.json(data);
  }
  catch (err: any)
  {
    return Response.json(
    {
      error: "Server error",
      detail: String(err?.message ?? err)
    },
    {
      status: 500
    });
  }
}