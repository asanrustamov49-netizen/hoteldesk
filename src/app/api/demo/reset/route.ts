import { resetDemo } from "@/modules/demo/server/reset";

const statuses = { done: 200, off: 404, forbidden: 401 };

export async function GET(request: Request) {
  const result = await resetDemo(request.headers.get("authorization"));
  return Response.json({ result }, { status: statuses[result] });
}
