import * as webix from "webix";
import { get, post, put } from "../repositories/api";
import { column, fill, run, selected, showError } from "../common/ui";
import type { ManagedUser } from "../models/types";

export class UsersView {
  public users(area: any) {
    webix.ui({ id: "content", rows: [
      { template: "<h2>ユーザー管理</h2>", height: 55, borderless: true },
      { view: "datatable", id: "users-table", select: "row", columns: [
        column("login", "ログイン名"), column("name", "表示名", 180), column("role", "役割"),
        { id: "active", header: "状態", template: (r: ManagedUser) => r.active ? "有効" : "停止", width: 120 }
      ] },
      { cols: [{ view: "button", value: "登録", click: () => this.userDialog() },
        { view: "button", value: "編集", click: () => { const row = selected("users-table"); if (row) this.userDialog(row); else showError("ユーザーを選択してください。"); } }, {}] }
    ] }, area);
    void run(() => this.loadUsers());
  }
  private async loadUsers() { fill("users-table", await get<ManagedUser[]>("/users")); }
  private userDialog(row?: Record<string, any>) {
    const win = webix.ui({ view: "window", modal: true, position: "center", width: 450, head: row ? "ユーザーの編集" : "ユーザーの登録",
      body: { view: "form", elements: [
        { view: "text", name: "login", label: "ログイン名", value: row?.login ?? "" },
        { view: "text", name: "name", label: "表示名", value: row?.name ?? "" },
        { view: "select", name: "role", label: "役割", value: row?.role ?? "User", options: [{ id: "User", value: "一般" }, { id: "Admin", value: "管理者" }] },
        { view: "checkbox", name: "active", labelRight: "有効", value: row?.active === false ? 0 : 1 },
        { cols: [{ view: "button", value: "保存", click: () => run(async () => {
          const values = (win.getBody() as webix.ui.form).getValues();
          if (!values.login.trim() || !values.name.trim()) throw new Error("ログイン名と表示名を入力してください。");
          values.active = !!values.active;
          if (row) await put("/users/" + row.id, values); else await post("/users", values);
          win.close(); await this.loadUsers();
        }) }, { view: "button", value: "閉じる", click: () => win.close() }] }
      ] } }) as webix.ui.window;
    win.show();
  }
}
