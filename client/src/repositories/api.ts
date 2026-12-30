let token = "";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (options.method && options.method !== "GET") headers.set("X-CSRF-TOKEN", token);
  const response = await fetch("/api" + path, { ...options, headers, credentials: "same-origin" });
  if (!response.ok) {
    let message = "操作に失敗しました。";
    try { const data = await response.json(); message = data.message ?? data.title ?? message; } catch { /* no response body */ }
    throw new Error(message + " (" + response.status + ")");
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

export async function csrf() { token = (await request<{ token: string }>("/auth/csrf")).token; }
export function get<T>(path: string) { return request<T>(path); }
export function post<T = void>(path: string, data?: unknown) { return request<T>(path, { method: "POST", body: data === undefined ? undefined : JSON.stringify(data) }); }
export function put<T = void>(path: string, data: unknown) { return request<T>(path, { method: "PUT", body: JSON.stringify(data) }); }
