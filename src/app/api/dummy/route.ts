export function GET() {
  return Response.json({
    message: "Dummy API is ready",
    method: "GET",
  });
}

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json(
        { error: "Request body must be valid JSON." },
        { status: 400 }
      );
    }

    throw error;
  }

  return Response.json({
    method: "POST",
    received: payload,
  });
}