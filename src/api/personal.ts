import type { AccountResult, AdventureApi, Credentials, Interest, Profile, Registration } from './types';

type PersonalApi = Pick<AdventureApi, 'register' | 'login' | 'logout' | 'getProfile' | 'getInterestCatalog' | 'updateProfile' | 'setProfileLocation'>;
export type Method = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

interface Session {
  username: string;
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
  refreshing?: Promise<void>;
  pendingSave?: Promise<unknown>;
  closing?: boolean;
  localAvatar?: string | null;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readErrorCode(body: unknown) {
  return isObject(body) && isObject(body.error) ? body.error.code : undefined;
}

function readTokens(body: unknown) {
  if (!isObject(body) || typeof body.access_token !== 'string' || !body.access_token ||
    typeof body.refresh_token !== 'string' || !body.refresh_token) {
    throw new Error('Не удалось получить сессию');
  }
  return { accessToken: body.access_token, refreshToken: body.refresh_token };
}

function readProfile(body: unknown) {
  if (!isObject(body) || typeof body.username !== 'string' || !body.username || typeof body.userId !== 'string' ||
    (body.displayName != null && typeof body.displayName !== 'string') ||
    (body.bio !== null && typeof body.bio !== 'string') ||
    (body.avatarUrl !== null && typeof body.avatarUrl !== 'string')) {
    throw new Error('Не удалось загрузить профиль');
  }
  return { userId: body.userId, username: body.username, displayName: body.displayName, bio: body.bio, avatarUrl: body.avatarUrl };
}

function readInterests(body: unknown): Interest[] {
  if (!Array.isArray(body)) throw new Error('Не удалось загрузить интересы');
  return body.map((item: unknown) => {
    if (!isObject(item) || typeof item.id !== 'number' || !Number.isInteger(item.id) || item.id <= 0 ||
      typeof item.name !== 'string' || !item.name.trim()) throw new Error('Не удалось загрузить интересы');
    return { id: item.id, name: item.name };
  });
}

export function createPersonalApi(baseUrl: string) {
  const base = baseUrl.replace(/\/+$/, '');
  let session: Session | undefined;

  async function request(path: string, method: Method, payload?: object, token?: string) {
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

  async function refresh(current: Session) {
    const result = await request('/v1/auth/refresh', 'POST', { refresh_token: current.refreshToken });
    if (!result.ok) throw new Error('Не удалось обновить сессию');
    Object.assign(current, readTokens(result.body));
  }

  async function authorized(current: Session, path: string, method: Method, payload?: object) {
    if (current.closing) throw new Error('Сессия завершается');
    const token = current.accessToken;
    let response = await request(path, method, payload, token);
    if (response.status === 401 && !current.closing) {
      if (token === current.accessToken) {
        current.refreshing ??= refresh(current).finally(() => { current.refreshing = undefined; });
        await current.refreshing;
      }
      if (!current.closing) response = await request(path, method, payload, current.accessToken);
    }
    if (!response.ok) throw new ApiError(response.status);
    return response.body;
  }

  function getCurrentSession(username?: string) {
    if (!session || session.closing || (username !== undefined && session.username !== username)) {
      throw new Error('Профиль недоступен');
    }
    return session;
  }

  const loadDetails = async (current: Session) => readProfile(await authorized(current, '/v1/profile', 'GET'));
  const loadOwnInterests = async (current: Session) => readInterests(await authorized(current, '/v1/profile/interests', 'GET'));

  function toProfile(current: Session, details: ReturnType<typeof readProfile>, interests: Interest[]): Profile {
    return {
      username: details.username,
      email: current.email,
      name: details.displayName ?? '',
      bio: details.bio ?? '',
      avatar: current.localAvatar === undefined ? details.avatarUrl : current.localAvatar,
      interests,
    };
  }

  async function loadProfile(current: Session) {
    const [details, interests] = await Promise.all([loadDetails(current), loadOwnInterests(current)]);
    current.userId = details.userId;
    return toProfile(current, details, interests);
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
    if (!result.ok) throw new Error('Не удалось получить сессию');
    const current: Session = { username: '', userId: '', email: input.email, ...readTokens(result.body) };
    const profile = await loadProfile(current);
    current.username = profile.username;
    session = current;
    return { ok: true, profile };
  }

  const personal: PersonalApi = {
    register: (input) => authenticate('register', input),
    login: (input) => authenticate('login', input),
    async logout() {
      const current = session;
      if (!current || current.closing) return;
      current.closing = true;
      try {
        await current.refreshing?.catch(() => undefined);
        const response = await request('/v1/auth/logout', 'POST', { refresh_token: current.refreshToken });
        if (!response.ok && response.status !== 401) throw new Error('Не удалось завершить сессию');
        if (session === current) session = undefined;
      } finally {
        if (session === current) current.closing = false;
      }
    },
    async getProfile(username) {
      return loadProfile(getCurrentSession(username));
    },
    async getInterestCatalog() {
      return readInterests(await authorized(getCurrentSession(), '/v1/interests', 'GET'));
    },
    async setProfileLocation(position) {
      await authorized(getCurrentSession(), '/v1/profile/location', position ? 'PUT' : 'DELETE', position ?? undefined);
    },
    async updateProfile(username, { name, bio, avatar, interestIds }) {
      const current = getCurrentSession(username);
      const save = async () => {
        if (getCurrentSession(username) !== current) throw new Error('Сессия сменилась');
        let [details, interests] = await Promise.all([loadDetails(current), loadOwnInterests(current)]);
        if (name !== undefined || bio !== undefined) {
          details = readProfile(await authorized(current, '/v1/profile', 'PUT', {
            username: details.username,
            ...(name === undefined ? {} : { displayName: name }),
            bio: bio === undefined ? details.bio : bio || null,
            avatarUrl: details.avatarUrl,
          }));
          if (name !== undefined && details.displayName === undefined) throw new Error('API не поддерживает отображаемое имя');
        }
        if (interestIds !== undefined) {
          const saved = new Set(interests.map(({ id }) => id));
          const selected = new Set(interestIds);
          for (const id of selected) {
            if (!saved.has(id)) await authorized(current, `/v1/profile/interests/${id}`, 'PUT');
          }
          for (const id of saved) {
            if (!selected.has(id)) await authorized(current, `/v1/profile/interests/${id}`, 'DELETE');
          }
          interests = await loadOwnInterests(current);
        }
        if (getCurrentSession(username) !== current) throw new Error('Сессия сменилась');
        if (avatar !== undefined) current.localAvatar = avatar;
        return toProfile(current, details, interests);
      };
      const pending = current.pendingSave ? current.pendingSave.then(save, save) : save();
      current.pendingSave = pending;
      try {
        return await pending;
      } finally {
        if (current.pendingSave === pending) current.pendingSave = undefined;
      }
    },
  };
  return {
    personal,
    async call(path: string, method: Method = 'GET', payload?: object, publicRead = false) {
      if (session) return authorized(getCurrentSession(), path, method, payload);
      if (!publicRead) throw new ApiError(401);
      const response = await request(path, method, payload);
      if (!response.ok) throw new ApiError(response.status);
      return response.body;
    },
    identity: () => session?.userId,
    async connect(path: string) {
      const current = getCurrentSession();
      // Confirm the session before opening a socket. Browser WebSockets cannot set Authorization.
      await authorized(current, '/v1/profile', 'GET');
      if (session !== current || current.closing) throw new ApiError(401);
      const location = globalThis.location?.origin;
      const socketBase = /^https?:\/\//.test(base) ? base : location && (!base || base.startsWith('/')) ? location + base : undefined;
      if (!socketBase) throw new Error('Для WebSocket нужен адрес API');
      const url = socketBase.replace(/^http(s?):/, 'ws$1:') + path;
      return new WebSocket(url, ['adventure.v1', 'bearer.' + current.accessToken]);
    },
  };
}

export class ApiError extends Error {
  constructor(readonly status: number) {
    super('Ошибка запроса');
  }
}
