import { csrf, get, post } from "../repositories/api";
import type { User } from "../models/types";
export let currentUser: User | null = null;
export async function restore() {
  await csrf();
  try { currentUser = await get<User>("/auth/me"); } catch { currentUser = null; }
}
export async function login(loginName: string, password: string) {
  currentUser = await post<User>("/auth/login", { login: loginName, password });
  await csrf();
}
export async function logout() {
  await post("/auth/logout");
  currentUser = null;
  await csrf();
}
