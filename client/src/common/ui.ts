import * as webix from "webix";

export const escape = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
export const column = (id: string, header: string, width = 140) => ({
  id, header, width, template: (row: Record<string, unknown>) => escape(row[id])
});
export function selected(table: string): Record<string, any> | null {
  const view = webix.$$(table) as webix.ui.datatable;
  const id = view.getSelectedId();
  return id ? view.getItem(id) : null;
}
export function fill(table: string, rows: unknown[]) {
  const view = webix.$$(table) as webix.ui.datatable;
  view.clearAll(); view.parse(rows);
}
export function showError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const bar = webix.$$("message") as webix.ui.template | undefined;
  if (bar) bar.setHTML("エラー： " + escape(message));
  webix.alert({ title: "エラー", text: escape(message) });
}
export async function run(action: () => Promise<void>) {
  try { await action(); } catch (error) { showError(error); }
}
