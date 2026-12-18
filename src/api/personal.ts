import type { AccountResult, AdventureApi, Credentials, Profile, Registration } from './types';

type PersonalApi = Pick<AdventureApi, 'register' | 'login' | 'logout' | 'getProfile' | 'updateProfile'>;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readErrorCode(body: unknown) {
  return isObject(body) && isObject(body.error) ? body.error.code : undefined;
}

export function createPersonalApi(baseUrl: string): PersonalApi {
  const base = baseUrl.replace(/\/+$/, '');
  let session: { profile: Profile; refreshToken: string } | undefined;

  async function request(path: string, method: 'GET' | 'POST', payload?: object, token?: string) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await fetch(base + path, {
        method,
        headers: {
          Accept: 'application/json',
          ...(payload ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        body: payload ? JSON.stringify(payload) : undefined,
        credentials: 'omit',
        signal: controller.signal,
      });
      const body: unknown = response.headers.get('content-type')?.includes('application/json')
        ? await response.json()
        : undefined;
      return { status: response.status, ok: response.ok, body };
    } finally {
      clearTimeout(timeout);
    }
  }

  async function authenticate(action: 'register' | 'login', input: Registration | Credentials): Promise<AccountResult> {
    const result = await request('/v1/auth/' + action, 'POST', input);
    if (result.status === 401) return { ok: false, reason: 'invalid-credentials' };
    if (result.status === 400) return { ok: false, reason: 'invalid-input' };
    if (result.status === 409) {
      const code = readErrorCode(result.body);
      if (code === 'email_taken') return { ok: false, reason: 'email-taken' };
      if (code === 'username_taken') return { ok: false, reason: 'username-taken' };
    }
    const tokens = result.body;
    if (!result.ok || !isObject(tokens) ||
      typeof tokens.access_token !== 'string' || !tokens.access_token ||
      typeof tokens.refresh_token !== 'string' || !tokens.refresh_token) {
      throw new Error('Не удалось получить сессию');
    }

    const ownProfile = await request('/v1/profile', 'GET', undefined, tokens.access_token);
    const profile = ownProfile.body;
    if (!ownProfile.ok || !isObject(profile) || typeof profile.username !== 'string' || !profile.username ||
      (profile.bio !== null && typeof profile.bio !== 'string') ||
      (profile.avatarUrl !== null && typeof profile.avatarUrl !== 'string')) {
      throw new Error('Не удалось загрузить профиль');
    }
    const accountProfile: Profile = {
      username: profile.username,
      email: input.email,
      name: '',
      bio: profile.bio ?? '',
      avatar: profile.avatarUrl,
      interests: [],
    };
    session = { profile: accountProfile, refreshToken: tokens.refresh_token };
    return { ok: true, profile: accountProfile };
  }

  function getCurrentSession(username: string) {
    if (!session || session.profile.username !== username) throw new Error('Профиль недоступен');
    return session;
  }

  return {
    register: (input) => authenticate('register', input),
    login: (input) => authenticate('login', input),
    async logout() {
      const current = session;
      if (!current) return;
      const response = await request('/v1/auth/logout', 'POST', { refresh_token: current.refreshToken });
      if (!response.ok && response.status !== 401) throw new Error('Не удалось завершить сессию');
      if (session === current) session = undefined;
    },
    async getProfile(username) {
      return getCurrentSession(username).profile;
    },
    async updateProfile(username, changes) {
      const current = getCurrentSession(username);
      current.profile = { ...current.profile, ...changes };
      return current.profile;
    },
  };
}
