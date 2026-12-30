export type User = { id: number; name: string; role: "Admin" | "User" };
export type Book = { copyId: number; bookId: number; code: string; title: string; author: string; isbn: string; borrower: string | null; dueOn: string | null; overdue: boolean };
export type Loan = { id: number; code: string; title: string; borrowedOn: string; dueOn: string; overdue: boolean };
export type Notice = { id: number; message: string; createdAt: string; clearedAt: string | null };
export type ManagedUser = User & { login: string; active: boolean };
