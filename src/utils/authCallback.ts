type ParsedUser = any;

export function parseAuthCallbackUrl(incomingUrl: string): { token: string | null; user: ParsedUser | null } {
  let parsed: URL;
  try {
    parsed = new URL(incomingUrl);
  } catch {
    return { token: null, user: null };
  }

  const query = parsed.searchParams;
  const hashParams = parsed.hash?.startsWith('#') ? new URLSearchParams(parsed.hash.slice(1)) : null;

  const token =
    query.get('token') ||
    query.get('access_token') ||
    hashParams?.get('token') ||
    hashParams?.get('access_token') ||
    null;

  const userParam = query.get('user') || hashParams?.get('user');
  if (!userParam) return { token, user: null };

  try {
    return { token, user: JSON.parse(decodeURIComponent(userParam)) };
  } catch {
    return { token, user: null };
  }
}

