import "server-only";
import { ipAddress } from "@vercel/functions";
import { headers } from "next/headers";

export const readIp = async (): Promise<string | null> =>
  ipAddress(await headers()) ?? null;
