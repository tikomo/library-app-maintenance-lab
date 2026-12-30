import * as webix from "webix";
import * as session from "../services/session";
import { get, post, put } from "../repositories/api";
import { column, fill, run, selected, showError } from "../common/ui";
import type { Book } from "../models/types";

export class BooksView {
  public books(area: any) {
    const admin = session.currentUser?.role === "Admin";
    webix.ui({ id: "content", rows: [
      { template: admin ? "<h2>蔵書マスター管理</h2>" : "<h2>蔵書検索</h2>", height: 55, borderless: true },
      { cols: [{ view: "text", id: "search", placeholder: "タイトル・著者・管理番号" },
        ...(admin ? [{ view: "checkbox", id: "overdue-only", labelRight: "期限超過のみ", width: 150 }] : []),
        { view: "button", value: "検索", width: 100, click: () => run(() => this.loadBooks()) }] },
      { view: "datatable", id: "books-table", select: "row", editable: admin, editaction: "dblclick",
        on: { onAfterEditStop: (state: { value: string; old: string }, editor: { row: string; column: string }) => {
          if (!admin || editor.column !== "isbn" || state.value === state.old) return;
          void run(async () => {
            const table = webix.$$("books-table") as webix.ui.datatable;
            const book = table.getItem(editor.row);
            try { await put("/books/" + book.bookId, { ...book, isbn: state.value }); }
            finally { await this.loadBooks(); }
          });
        } },
        columns: [
        column("code", "管理番号", 120), column("title", "タイトル", 250), column("author", "著者", 180),
        { ...column("isbn", admin ? "ISBN（ダブルクリックで編集）" : "ISBN", 200), editor: admin ? "text" : undefined },
        column("borrower", "貸出者", 150), column("dueOn", "返却期限", 130),
        { id: "status", header: "状態", width: 110, template: (row: Book) => row.overdue ? "期限超過" : row.borrower ? "貸出中" : "貸出可" }
      ] },
      { cols: admin ? [
        { view: "button", value: "本を登録", click: () => this.bookDialog() },
        { view: "button", value: "本を編集", click: () => { const row = selected("books-table"); if (row) this.bookDialog(row); else showError("本を選択してください。"); } },
        { view: "button", value: "蔵書を追加", click: () => this.addCopy() },
        { view: "button", value: "貸出履歴", click: () => this.history() },
        { view: "button", value: "利用停止", click: () => run(async () => {
          const row = selected("books-table"); if (!row) throw new Error("蔵書を選択してください。");
          await post("/copies/" + row.copyId + "/deactivate"); await this.loadBooks();
        }) }
      ] : [{ view: "button", value: "選択した本を借りる", width: 210, click: () => run(async () => {
        const row = selected("books-table"); if (!row) throw new Error("本を選択してください。");
        await post("/loans", { copyId: row.copyId }); await this.loadBooks();
      }) }, {}] }
    ] }, area);
    void run(() => this.loadBooks());
  }
  private async loadBooks() {
    const query = (webix.$$("search") as webix.ui.text).getValue();
    const overdue = webix.$$("overdue-only") as webix.ui.checkbox | undefined;
    fill("books-table", await get<Book[]>("/books?q=" + encodeURIComponent(String(query)) + "&overdueOnly=" + (overdue?.getValue() ? "true" : "false")));
  }
  private bookDialog(row?: Record<string, any>) {
    const win = webix.ui({ view: "window", modal: true, position: "center", width: 480, head: row ? "本の編集" : "本の登録",
      body: { view: "form", elements: [
        { view: "text", name: "title", label: "タイトル", value: row?.title ?? "" },
        { view: "text", name: "author", label: "著者", value: row?.author ?? "" },
        { view: "text", name: "isbn", label: "ISBN", value: row?.isbn ?? "" },
        { view: "text", name: "code", label: "管理番号", value: row?.code ?? "", readonly: !!row },
        { cols: [{ view: "button", value: "保存", css: "webix_primary", click: () => run(async () => {
          const values = (win.getBody() as webix.ui.form).getValues();
          if (!values.title.trim() || !values.author.trim() || !values.code.trim()) throw new Error("タイトル・著者・管理番号を入力してください。");
          if (row) await put("/books/" + row.bookId, values); else await post("/books", values);
          win.close(); await this.loadBooks();
        }) }, { view: "button", value: "閉じる", click: () => win.close() }] }
      ] } }) as webix.ui.window;
    win.show();
  }
  private addCopy() {
    const row = selected("books-table"); if (!row) { showError("本を選択してください。"); return; }
    const win = webix.ui({ view: "window", modal: true, position: "center", width: 400, head: "蔵書を追加",
      body: { view: "form", elements: [{ view: "text", name: "code", label: "管理番号" },
        { view: "button", value: "追加", click: () => run(async () => {
          const values = (win.getBody() as webix.ui.form).getValues();
          if (!values.code.trim()) throw new Error("管理番号を入力してください。");
          await post("/books/" + row.bookId + "/copies", values); win.close(); await this.loadBooks();
        }) }, { view: "button", value: "閉じる", click: () => win.close() }] } }) as webix.ui.window;
    win.show();
  }
  private history() {
    const row = selected("books-table"); if (!row) { showError("本を選択してください。"); return; }
    void run(async () => {
      const rows = await get<any[]>("/books/" + row.bookId + "/loans");
      const win = webix.ui({ view: "window", modal: true, position: "center", width: 700, height: 400, head: "貸出履歴",
        body: { rows: [{ view: "datatable", columns: [column("code", "管理番号"), column("borrower", "貸出者"),
          column("borrowedOn", "貸出日"), column("dueOn", "返却期限"), column("returnedAt", "返却日時", 200)], data: rows },
          { view: "button", value: "閉じる", click: () => win.close() }] } }) as webix.ui.window;
      win.show();
    });
  }
}
