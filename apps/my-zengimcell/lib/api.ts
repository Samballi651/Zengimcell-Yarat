import { NextResponse } from 'next/server';
import { currentMsisdn } from './session';

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (error: string, status = 400, extra: Record<string, unknown> = {}) => json({ error, ...extra }, status);

export async function requireMsisdn(): Promise<string | NextResponse> {
  const m = await currentMsisdn();
  return m ?? fail('unauthorized', 401);
}

export async function body<T = Record<string, unknown>>(req: Request): Promise<Partial<T>> {
  try { return (await req.json()) as Partial<T>; } catch { return {}; }
}
