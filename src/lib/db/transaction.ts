import "server-only";
import type { PoolClient } from "pg";
import { getPool } from "./pool";

/**
 * Выполняет `work` в одной транзакции: успех фиксирует все изменения,
 * любая ошибка отменяет их целиком. Запросы внутри выполнять только через `client`.
 */
export async function withTransaction<Result>(
  work: (client: PoolClient) => Promise<Result>,
): Promise<Result> {
  const client = await getPool().connect();
  let brokenConnection: Error | undefined;

  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      brokenConnection = rollbackError as Error;
    }
    throw error;
  } finally {
    // Подключение с неудачным откатом закрывается, а не возвращается в пул.
    client.release(brokenConnection);
  }
}
