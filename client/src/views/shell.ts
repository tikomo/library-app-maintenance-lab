import { JetView } from "webix-jet";
import * as webix from "webix";
import * as session from "../services/session";
import { get, post } from "../repositories/api";
import { column, escape, fill, run, selected, showError } from "../common/ui";
import type { Loan, Notice } from "../models/types";
import { labels } from "../resources/messages";
import { BooksView } from "./books";
import { UsersView } from "./users";

export default class ShellView extends JetView {
  config(): any { return { rows: [{ id: "root", template: "読み込み中..." }] }; }
  async init() {
    try { await session.restore(); this.renderSession(); }
    catch {
      this.replace({ id: "root", rows: [
        { template: "サーバーに接続できません。サーバーが起動しているか確認してください。", height: 70 },
        { cols: [{ view: "button", value: "再接続", width: 140, click: () => void this.init() }, {}] },
        {}
      ] });
    }
  }

  private replace(config: any) {
    webix.ui(config, webix.$$("root"));
  }
  private renderSession() {
    if (!session.currentUser) {
      this.replace({ id: "root", rows: [
        { height: 70, template: labels.app, css: "app-header" },
        { cols: [{}, { width: 420, rows: [
          { height: 65, template: "<h2>ログイン</h2>", borderless: true },
          { view: "form", id: "login-form", elements: [
            { view: "text", name: "login", label: "ログイン名", value: "user" },
            { view: "text", name: "password", label: "パスワード", type: "password", value: "library" },
            { view: "button", value: "ログイン", css: "webix_primary", click: () => run(async () => {
              const values = (webix.$$("login-form") as webix.ui.form).getValues();
              await session.login(values.login, values.password); this.renderSession();
            }) },
            { template: "学習用の初期ユーザー：admin / user / user2<br>共通パスワード：library", height: 65, borderless: true }
          ] }, {}
        ] }, {}] }
      ] });
      return;
    }
    const admin = session.currentUser.role === "Admin";
    const menu = [{ id: "dashboard", value: "ダッシュボード" }, { id: "books", value: admin ? "蔵書マスター管理" : "蔵書検索" },
      ...(admin ? [{ id: "users", value: "ユーザー管理" }] : []), { id: "notices", value: "メッセージ履歴" }];
    this.replace({ id: "root", rows: [
      { cols: [{ template: labels.app, css: "app-header" },
        { template: escape(session.currentUser.name) + (admin ? "（管理者）" : "（一般）"), width: 210 },
        { view: "button", value: "ログアウト", width: 120, click: () => run(async () => { await session.logout(); this.renderSession(); }) }] , height: 55 },
      { cols: [{ id: "message", template: "メッセージはありません。", css: "message-bar" },
        { view: "button", value: "クリア", width: 90, click: () => run(async () => {
          const notices = await get<Notice[]>("/notifications");
          const item = notices.find(n => !n.clearedAt);
          if (item) await post("/notifications/" + item.id + "/clear");
          await this.showNotice();
        }) }], height: 42 },
      { cols: [{ view: "list", id: "menu", width: 220, data: menu, select: true, on: { onAfterSelect: (id: string) => this.navigate(id) } },
        { id: "content", template: "" }] },
      { template: labels.footer, css: "app-footer", height: 30 }
    ] });
    (webix.$$("menu") as webix.ui.list).select("dashboard");
    void this.showNotice();
  }
  private async showNotice() {
    try {
      const notices = await get<Notice[]>("/notifications");
      const latest = notices.find(n => !n.clearedAt);
      (webix.$$("message") as webix.ui.template).setHTML(latest ? "通知： " + escape(latest.message) : "メッセージはありません。");
    } catch (e) { showError(e); }
  }
  private navigate(page: string) {
    const area = webix.$$("content");
    if (!area) return;
    if (page === "dashboard") this.dashboard(area);
    else if (page === "books") new BooksView().books(area);
    else if (page === "users" && session.currentUser?.role === "Admin") new UsersView().users(area);
    else if (page === "notices") this.notices(area);
  }
  private dashboard(area: any) {
    webix.ui({ id: "content", rows: [
      { template: "<h2>ダッシュボード</h2>", height: 55, borderless: true },
      ...(import.meta.env.DEV && session.currentUser?.role === "Admin" ? [{
        cols: [
          { view: "text", id: "batch-date", label: "基準日", placeholder: "YYYY-MM-DD" },
          { view: "button", value: "期限通知を手動作成", width: 200, click: () => run(async () => {
            const date = String((webix.$$("batch-date") as webix.ui.text).getValue());
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("基準日をYYYY-MM-DDで入力してください。");
            const result = await post<{ created: number }>("/development/overdue", { date });
            (webix.$$("message") as webix.ui.template).setHTML("期限通知を " + result.created + " 件作成しました。");
          }) }
        ]
      }, { template: "開発用：通知は現在のDBに保存されます。未来日の試験には専用DBを使ってください。", height: 35, borderless: true }] : []),
      { template: "自分が借りている本", height: 35, borderless: true },
      { view: "datatable", id: "my-loans", select: "row", columns: [
        column("title", "タイトル", 250), column("code", "管理番号"), column("borrowedOn", "貸出日"),
        column("dueOn", "返却期限"), { id: "overdue", header: "状態", template: (row: Loan) => row.overdue ? "期限超過" : "貸出中", width: 120 }
      ] },
      { cols: [{ view: "button", value: "選択した本を返却", width: 200, click: () => run(async () => {
        const row = selected("my-loans"); if (!row) throw new Error("本を選択してください。");
        await post("/loans/" + row.id + "/return"); await this.loadLoans(); await this.showNotice();
      }) }, {}] }
    ] }, area);
    void run(() => this.loadLoans());
  }
  private async loadLoans() { fill("my-loans", await get<Loan[]>("/loans/mine")); }
  private notices(area: any) {
    webix.ui({ id: "content", rows: [
      { template: "<h2>メッセージ履歴</h2>", height: 55, borderless: true },
      { view: "datatable", id: "notices-table", select: "row", columns: [
        column("message", "内容", 400), column("createdAt", "作成日時", 200), column("clearedAt", "クリア日時", 200)
      ] },
      { cols: [{ view: "button", value: "選択した通知をクリア", width: 220, click: () => run(async () => {
        const row = selected("notices-table"); if (!row) throw new Error("通知を選択してください。");
        await post("/notifications/" + row.id + "/clear");
        fill("notices-table", await get<Notice[]>("/notifications")); await this.showNotice();
      }) }, {}] }
    ] }, area);
    void run(async () => fill("notices-table", await get<Notice[]>("/notifications")));
  }
}
