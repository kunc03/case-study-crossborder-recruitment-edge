import { validateAndCompressFile } from '../utils/fileUploader';

export interface SupabaseResult<T = any> {
  data: T | null;
  error: any | null;
  count?: number | null;
  status?: number;
  statusText?: string;
}

type FilterOp =
  | { type: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'like' | 'ilike' | 'is' | 'not_is'; col: string; val: any }
  | { type: 'in'; col: string; vals: any[] }
  | { type: 'or'; expr: string };

interface QueryOrder {
  col: string;
  ascending: boolean;
  nullsFirst?: boolean;
}

const SESSION_COOKIE_KEY = 'token';
const authListeners = new Set<(event: string, session: any) => void>();

function readLocalSession(): { access_token: string; refresh_token: string; user: any } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('kb-auth-session');
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage failures
  }
  return null;
}

function writeLocalSession(session: { access_token: string; refresh_token: string; user: any } | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      localStorage.removeItem('kb-auth-session');
    } else {
      localStorage.setItem('kb-auth-session', JSON.stringify(session));
    }
  } catch {
    // ignore
  }
}

function notifyAuthListeners(event: string, session: any) {
  for (const cb of authListeners) {
    try {
      cb(event, session);
    } catch (e) {
      console.error('[useSupabase] Auth callback error:', e);
    }
  }
}

class LocalPostgrestQuery<T = any> implements PromiseLike<SupabaseResult<T>> {
  private readonly table: string;
  private method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET';
  private selectExpr = '*';
  private countMode: 'exact' | 'planned' | 'estimated' | null = null;
  private headOnly = false;
  private filters: FilterOp[] = [];
  private orders: QueryOrder[] = [];
  private limitVal: number | null = null;
  private rangeVal: [number, number] | null = null;
  private payload: any = null;
  private upsertMode = false;
  private onConflictCol: string | null = null;
  private wantSingle = false;
  private wantMaybeSingle = false;

  constructor(table: string) {
    this.table = table;
  }

  select(columns = '*', opts?: { count?: 'exact' | 'planned' | 'estimated'; head?: boolean }) {
    this.selectExpr = columns;
    if (opts?.count) this.countMode = opts.count;
    if (opts?.head) this.headOnly = true;
    return this;
  }

  insert(rows: any) {
    this.method = 'POST';
    this.payload = rows;
    return this;
  }

  update(values: any) {
    this.method = 'PATCH';
    this.payload = values;
    return this;
  }

  upsert(rows: any, opts?: { onConflict?: string }) {
    this.method = 'POST';
    this.upsertMode = true;
    this.onConflictCol = opts?.onConflict || null;
    this.payload = rows;
    return this;
  }

  delete() {
    this.method = 'DELETE';
    return this;
  }

  eq(col: string, val: any) {
    this.filters.push({ type: 'eq', col, val });
    return this;
  }

  neq(col: string, val: any) {
    this.filters.push({ type: 'neq', col, val });
    return this;
  }

  gt(col: string, val: any) {
    this.filters.push({ type: 'gt', col, val });
    return this;
  }

  gte(col: string, val: any) {
    this.filters.push({ type: 'gte', col, val });
    return this;
  }

  lt(col: string, val: any) {
    this.filters.push({ type: 'lt', col, val });
    return this;
  }

  lte(col: string, val: any) {
    this.filters.push({ type: 'lte', col, val });
    return this;
  }

  like(col: string, val: any) {
    this.filters.push({ type: 'like', col, val });
    return this;
  }

  ilike(col: string, val: any) {
    this.filters.push({ type: 'ilike', col, val });
    return this;
  }

  is(col: string, val: any) {
    this.filters.push({ type: 'is', col, val });
    return this;
  }

  not(col: string, op: string, val: any) {
    if (op === 'is') {
      this.filters.push({ type: 'not_is', col, val });
    } else if (op === 'eq') {
      this.filters.push({ type: 'neq', col, val });
    }
    return this;
  }

  in(col: string, vals: any[]) {
    this.filters.push({ type: 'in', col, vals });
    return this;
  }

  or(expr: string) {
    this.filters.push({ type: 'or', expr });
    return this;
  }

  order(col: string, opts?: { ascending?: boolean; nullsFirst?: boolean }) {
    this.orders.push({ col, ascending: opts?.ascending !== false, nullsFirst: opts?.nullsFirst });
    return this;
  }

  limit(n: number) {
    this.limitVal = n;
    return this;
  }

  range(from: number, to: number) {
    this.rangeVal = [from, to];
    return this;
  }

  single<R = T>() {
    this.wantSingle = true;
    return this as unknown as LocalPostgrestQuery<R>;
  }

  maybeSingle<R = T>() {
    this.wantMaybeSingle = true;
    return this as unknown as LocalPostgrestQuery<R>;
  }

  private getAuthHeaders(): Record<string, string> {
    const tokenCookie = useCookie<string | null>(SESSION_COOKIE_KEY);
    const localSession = readLocalSession();
    const bearer = tokenCookie.value || localSession?.access_token || 'kb-local-demo-anon-key';
    return { Authorization: `Bearer ${bearer}` };
  }

  async execute(): Promise<SupabaseResult<T>> {
    try {
      const response = await $fetch<SupabaseResult<T>>(`/api/rest/v1/${encodeURIComponent(this.table)}`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: {
          __postgrest: true,
          method: this.method,
          select: this.selectExpr,
          count: this.countMode,
          head: this.headOnly,
          filters: this.filters,
          orders: this.orders,
          limit: this.limitVal,
          range: this.rangeVal,
          payload: this.payload,
          upsert: this.upsertMode,
          onConflict: this.onConflictCol,
          single: this.wantSingle,
          maybeSingle: this.wantMaybeSingle,
        },
      });
      return {
        ...response,
        status: response?.error ? (response.error.status || 400) : (response?.status ?? 200),
        statusText: response?.error ? 'Error' : (response?.statusText ?? 'OK'),
      };
    } catch (err: any) {
      return {
        data: null,
        error: {
          message: err?.data?.message || err?.message || 'Database query error',
          code: err?.data?.code || 'ERR_QUERY',
          status: err?.statusCode || 500,
        },
      };
    }
  }

  then<TResult1 = SupabaseResult<T>, TResult2 = never>(
    onfulfilled?: ((value: SupabaseResult<T>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

let cachedClient: any = null;

export const useSupabase = () => {
  if (cachedClient) return cachedClient;

  cachedClient = {
    from<T = any>(table: string) {
      return new LocalPostgrestQuery<T>(table);
    },

    async rpc(fnName: string, params?: Record<string, any>) {
      try {
        const res = await $fetch<any>(`/api/rest/v1/rpc/${encodeURIComponent(fnName)}`, {
          method: 'POST',
          body: params || {},
        });
        return { data: res?.data ?? res, error: res?.error || null };
      } catch (err: any) {
        return {
          data: null,
          error: { message: err?.data?.message || err?.message || `RPC ${fnName} failed` },
        };
      }
    },

    storage: {
      from(bucket: string) {
        return {
          async upload(path: string, fileBody: File | Blob, fileOptions?: { upsert?: boolean }) {
            let bodyToUpload: any = fileBody;
            if (bucket === 'Uploads' && (fileBody instanceof File || fileBody instanceof Blob)) {
              try {
                bodyToUpload = await validateAndCompressFile(fileBody, 'auto');
              } catch (err: unknown) {
                return { data: null, error: err as Error };
              }
            }
            await $fetch(`/api/storage/v1/object/${bucket}/${path}`, {
              method: 'POST',
              headers: { 'x-upsert': String(Boolean(fileOptions?.upsert)) },
              body: bodyToUpload,
            });
            return { data: { path }, error: null };
          },

          getPublicUrl(path: string) {
            return {
              data: {
                publicUrl: `/api/storage/v1/object/public/${bucket}/${path}`,
              },
            };
          },

          async createSignedUrl(path: string, _expiresIn = 60) {
            return {
              data: {
                signedUrl: `/api/storage/v1/object/public/${bucket}/${path}?signed=demo`,
              },
              error: null,
            };
          },

          async remove(paths: string[]) {
            await $fetch(`/api/storage/v1/remove/${bucket}`, {
              method: 'POST',
              body: { paths },
            });
            return { data: paths, error: null };
          },
        };
      },
    },

    auth: {
      async getUser() {
        const local = readLocalSession();
        if (local?.user) return { data: { user: local.user }, error: null };
        const tokenCookie = useCookie<string | null>(SESSION_COOKIE_KEY);
        if (tokenCookie.value) {
          try {
            const res = await $fetch<any>('/api/auth/v1/user', {
              headers: { Authorization: `Bearer ${tokenCookie.value}` },
            });
            return { data: { user: res?.user || null }, error: null };
          } catch {
            return { data: { user: null }, error: null };
          }
        }
        return { data: { user: null }, error: null };
      },

      async getSession() {
        const local = readLocalSession();
        return { data: { session: local }, error: null };
      },

      async signInWithPassword({ email, password }: { email: string; password: string }) {
        try {
          const res = await $fetch<any>('/api/auth/v1/token', {
            method: 'POST',
            body: { email, password },
          });
          if (res?.session) {
            writeLocalSession(res.session);
            notifyAuthListeners('SIGNED_IN', res.session);
          }
          return { data: { user: res?.user || null, session: res?.session || null }, error: null };
        } catch (err: any) {
          return {
            data: { user: null, session: null },
            error: { message: err?.data?.message || err?.message || 'Invalid credentials' },
          };
        }
      },

      async signUp({ email, password, options }: { email: string; password: string; options?: any }) {
        try {
          const res = await $fetch<any>('/api/auth/v1/signup', {
            method: 'POST',
            body: { email, password, data: options?.data },
          });
          if (res?.session) {
            writeLocalSession(res.session);
            notifyAuthListeners('SIGNED_IN', res.session);
          }
          return { data: { user: res?.user, session: res?.session }, error: null };
        } catch (err: any) {
          return { data: { user: null, session: null }, error: { message: err?.data?.message || 'Signup failed' } };
        }
      },

      async signInWithOtp({ email }: { email: string }) {
        await $fetch('/api/auth/v1/otp', { method: 'POST', body: { email } });
        return { data: { user: null, session: null }, error: null };
      },

      async verifyOtp({ email, token }: { email: string; token: string; type?: string }) {
        const res = await $fetch<any>('/api/auth/v1/verify-otp', { method: 'POST', body: { email, token } });
        if (res?.session) {
          writeLocalSession(res.session);
          notifyAuthListeners('SIGNED_IN', res.session);
        }
        return { data: { user: res?.user, session: res?.session }, error: null };
      },

      async signInWithOAuth({ provider }: { provider: string; options?: any }) {
        const res = await $fetch<any>('/api/auth/v1/oauth', { method: 'POST', body: { provider } });
        if (res?.session) {
          writeLocalSession(res.session);
          notifyAuthListeners('SIGNED_IN', res.session);
        }
        return { data: { provider, url: '/', session: res?.session }, error: null };
      },

      async setSession({ access_token, refresh_token }: { access_token: string; refresh_token: string }) {
        const res = await $fetch<any>('/api/auth/v1/user', {
          headers: { Authorization: `Bearer ${access_token}` },
        });
        const session = { access_token, refresh_token, user: res?.user };
        writeLocalSession(session);
        notifyAuthListeners('SIGNED_IN', session);
        return { data: { user: session.user, session }, error: null };
      },

      async signOut() {
        writeLocalSession(null);
        notifyAuthListeners('SIGNED_OUT', null);
        return { error: null };
      },

      onAuthStateChange(callback: (event: string, session: any) => void) {
        authListeners.add(callback);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                authListeners.delete(callback);
              },
            },
          },
        };
      },
    },
  };

  return cachedClient;
};

export const getImageUrl = (path: string): string => {
  if (!path) return '';
  if (path.startsWith('data:image/') || path.startsWith('/') || path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const supabase = useSupabase();
  const { data } = supabase.storage.from('Uploads').getPublicUrl(path);
  return data.publicUrl;
};

export const getSignedFileUrl = async (path: string, expiresIn = 60): Promise<string | null> => {
  if (!path) return null;
  if (path.startsWith('/')) return path;
  const supabase = useSupabase();
  const { data, error } = await supabase.storage.from('Uploads').createSignedUrl(path, expiresIn);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
};
