let inMemorySessionToken: string | null = null;

export function setCentralSessionToken(token: string | null): void {
  inMemorySessionToken = token && token.trim() ? token.trim() : null;
}

export function getCentralSessionToken(): string | null {
  return inMemorySessionToken;
}

export function buildCentralAuthHeaders(
  extra?: Record<string, string>,
  moduleSlug?: string
): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'MEVO-Client',
    ...(extra || {}),
  };
  if (moduleSlug) {
    headers['X-Mevo-Module'] = moduleSlug;
  }
  if (inMemorySessionToken) {
    headers['Authorization'] = `Bearer ${inMemorySessionToken}`;
  }
  return headers;
}
