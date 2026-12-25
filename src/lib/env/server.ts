import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

export function parseServerEnv(source: NodeJS.ProcessEnv) {
  const result = schema.safeParse(source);
  if (!result.success) {
    // Только имена: значения переменных могут содержать секреты.
    const names = result.error.issues.map((issue) => issue.path.join("."));
    throw new Error(
      `Неверные переменные окружения: ${names.join(", ")}. Образец — .env.example`,
    );
  }
  return result.data;
}

export const isDemoEnabled = () => process.env.DEMO_LOGIN === "true";
