const TOKEN_TTL = 24 * 60 * 60 * 1000;
const usedTokens = new Set<string>();

export function createShareToken(): string {
  const token = Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 6);
  usedTokens.add(token);
  setTimeout(() => usedTokens.delete(token), TOKEN_TTL);
  return token;
}

export function consumeShareToken(token: string): boolean {
  if (!usedTokens.has(token)) return false;
  usedTokens.delete(token);
  return true;
}

export function verifyShareToken(token: string): boolean {
  return usedTokens.has(token);
}
