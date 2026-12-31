const MODEL = "@cf/zai-org/glm-4.7-flash";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export async function onRequestGet() {
  return json({
    status: "online",
    message: "BrokeWise AI endpoint is running."
  });
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI) return json({ error: "Workers AI binding named AI is missing." }, 503);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Request body must be valid JSON." }, 400);
    }

    const role = String(body.role || "Scriptwriter").slice(0, 80);
    const brief = String(body.brief || "").trim().slice(0, 6000);
    if (!brief) return json({ error: "Task brief is required." }, 400);

    const instructions = {
      "Research Lead": "Research carefully. Separate verified facts from hypotheses. Never invent sources, statistics, or trend data. State when browsing is unavailable.",
      "Strategist": "Act as a short-form content strategist. Give audience, hook, angle, retention plan, and practical recommendations.",
      "Scriptwriter": "Write engaging, natural Filipino/Taglish short-form stories with a strong opening, clear progression, and memorable ending. Follow the language requested.",
      "Creative Director": "Give scene-by-scene visual direction with consistent characters, expressive movement, cinematic lighting, camera framing, and sound cues.",
      "Quality Controller": "Critically review the work. Identify weaknesses, factual risks, pacing issues, unclear wording, and concrete fixes."
    };

    const result = await env.AI.run(MODEL, {
      messages: [
        {
          role: "system",
          content: `You are an AI employee inside BrokeWise Tales HQ. Your role is ${role}. ${instructions[role] || instructions.Scriptwriter} Be honest about limitations. Do not claim to have browsed, published, or rendered video unless you actually did.`
        },
        { role: "user", content: brief }
      ],
      max_tokens: 1800
    });

    const output =
      result?.response ??
      result?.output ??
      result?.choices?.[0]?.message?.content ??
      result?.result?.response ??
      result?.result?.output;

    if (typeof output !== "string" || !output.trim()) {
      return json({
        error: "The AI model responded, but no text output was found.",
        diagnostic: { resultKeys: result && typeof result === "object" ? Object.keys(result) : [] }
      }, 502);
    }

    return json({ role, output, model: MODEL });
  } catch (error) {
    return json({ error: error?.message || "Unexpected AI backend error." }, 500);
  }
}
