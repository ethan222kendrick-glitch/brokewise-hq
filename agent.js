const MODEL = "@cf/zai-org/glm-4.7-flash";

export async function onRequestGet() {
  return Response.json({
    status: "online",
    message: "BrokeWise AI endpoint is running."
  });
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.AI) {
      return Response.json(
        { error: "AI binding is missing." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const role = String(body.role || "Scriptwriter").slice(0, 80);
    const brief = String(body.brief || "").trim().slice(0, 6000);

    if (!brief) {
      return Response.json(
        { error: "Task brief is required." },
        { status: 400 }
      );
    }

    const result = await env.AI.run(MODEL, {
      messages: [
        {
          role: "system",
          content: `You are the ${role} AI employee at BrokeWise Tales HQ. Produce useful, detailed work. Be honest about anything you cannot verify or perform.`
        },
        { role: "user", content: brief }
      ],
      max_tokens: 1800
    });

    const output =
      result?.response ||
      result?.output ||
      result?.choices?.[0]?.message?.content;

    if (!output) {
      return Response.json(
        { error: "AI returned no text.", details: result },
        { status: 502 }
      );
    }

    return Response.json({ role, output, model: MODEL });
  } catch (error) {
    return Response.json(
      { error: error?.message || "AI backend error." },
      { status: 500 }
    );
  }
}
