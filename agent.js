export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI) {
      return Response.json({ error: "Cloudflare Workers AI binding named AI is not configured yet." }, { status: 503 });
    }
    const body = await request.json();
    const role = String(body.role || "Scriptwriter").slice(0, 80);
    const brief = String(body.brief || "").trim().slice(0, 6000);
    if (!brief) return Response.json({ error: "Task brief is required." }, { status: 400 });

    const roleInstructions = {
      "Research Lead": "Act as a careful research assistant. Separate verified facts from hypotheses. Never invent sources, statistics, or trend data. If browsing is unavailable, say what needs verification.",
      "Strategist": "Act as a short-form content strategist. Give a clear audience, hook, angle, retention plan, and practical recommendation.",
      "Scriptwriter": "Act as a skilled Filipino/Taglish short-form storyteller. Create an engaging, natural script with a strong opening, clear progression, and memorable ending. Follow the language requested in the brief.",
      "Creative Director": "Act as a visual creative director. Produce a scene-by-scene visual direction with consistent characters, expressive movement, cinematic lighting, camera framing, and sound cues.",
      "Quality Controller": "Act as a strict quality controller. Identify weaknesses, factual risks, pacing issues, unclear wording, and concrete fixes. Do not merely praise the work."
    };
    const system = `You are an AI employee inside BrokeWise Tales HQ. Your role is ${role}. ${roleInstructions[role] || roleInstructions.Scriptwriter} Be honest about limitations. Do not claim to have browsed, published, rendered video, or completed external actions unless tools actually did so.`;
    const result = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
      messages: [
        { role: "system", content: system },
        { role: "user", content: brief }
      ],
      max_tokens: 1800
    });
    const output = result.response || result.output || JSON.stringify(result);
    return Response.json({ role, output, model: "@cf/zai-org/glm-4.7-flash" });
  } catch (error) {
    return Response.json({ error: error?.message || "Unexpected AI backend error." }, { status: 500 });
  }
}
