import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const client = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = path.resolve(client, "..");
const stamp = new Date().toISOString().replace(/[:.]/g, "-") + "-" + randomUUID().slice(0, 8);
const evidence = path.join(root, "docs", "verification", "captures", stamp);
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "library-verification-"));
const db = path.join(scratch, "library.db");
const checks = [];
const pageErrors = [];
const children = [];
let browser;
let page;
fs.mkdirSync(path.dirname(evidence), { recursive: true });
fs.mkdirSync(evidence, { recursive: false });

function command(program, args, cwd, env) {
  const result = spawnSync(program, args, { cwd, env, encoding: "utf8", windowsHide: true });
  if (result.error || result.status !== 0) {
    throw new Error(program + " failed: " + (result.error?.message || result.stderr || result.stdout || "no output"));
  }
  return result.stdout + result.stderr;
}

function start(program, args, cwd, env, name) {
  const out = fs.openSync(path.join(evidence, name + ".log"), "wx");
  const child = spawn(program, args, { cwd, env, windowsHide: true, stdio: ["ignore", out, out] });
  fs.closeSync(out);
  child.on("error", error => { child.launchError = error; });
  children.push(child);
  return child;
}

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

async function ready(url, child, logPath, marker) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (child.launchError) throw child.launchError;
    if (child.exitCode !== null) throw new Error("Process exited before ready: " + child.exitCode);
    try {
      const log = fs.readFileSync(logPath, "utf8");
      if (log.includes(marker)) {
        const response = await fetch(url);
        if (response.ok && child.exitCode === null) return;
      }
    } catch { /* wait for startup */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error("Startup timed out: " + url);
}

async function heading(text) {
  await page.getByRole("heading", { name: text, exact: true }).waitFor();
}
async function nav(name) {
  await page.locator('[view_id="menu"]').getByText(name, { exact: true }).click();
  await heading(name);
}
async function shot(name, description) {
  await page.screenshot({ path: path.join(evidence, name + ".png"), fullPage: true, animations: "disabled" });
  checks.push({ name, description });
  console.log("OK " + name + " " + description);
}
async function widthCheck() {
  const box = await page.locator(".webix_dtable:visible").last().boundingBox();
  assert.ok(box && box.width >= 800, "表示領域が狭すぎます: " + JSON.stringify(box));
}
function report(error) {
  const lines = ["# 画面確認結果", "", "結果 " + (error ? "失敗" : "成功") + "、画像 " + checks.length + " 枚",
    "", "実行日時 " + new Date().toISOString(),
    "", "データは実行ごとに作成したテスト専用SQLiteを使用。", "", "ブラウザー画面は 1280×900 で取得。",
    "", "## 実施した画面", ""];
  for (const item of checks) lines.push("- [" + item.description + "](" + item.name + ".png)");
  if (error) lines.push("", "## 失敗", "", String(error.stack ?? error), "", "失敗時の画像は failure.png。取得できない場合もある。");
  if (pageErrors.length) lines.push("", "## ブラウザーの未処理エラー", "", ...pageErrors.map(e => "- " + e));
  lines.push("", "## この実行で判断できないこと", "",
    "- 画像と画面名の確認は、見た目の正しさ全体を自動で保証しない。",
    "- 全入力パターン、期限通知の発生、管理データの編集・削除、複数ユーザーの同時操作は対象外。",
    "- テスト専用DBは削除せず保持。サーバーのログは api.log と vite.log。", "");
  fs.writeFileSync(path.join(evidence, "README.md"), lines.join("\n"), { flag: "wx" });
}

let failure;
try {
  const apiPort = await freePort();
  const uiPort = await freePort();
  assert.notEqual(apiPort, uiPort);
  const apiUrl = "http://127.0.0.1:" + apiPort;
  const uiUrl = "http://127.0.0.1:" + uiPort;
  const env = { ...process.env, ASPNETCORE_ENVIRONMENT: "Development",
    ConnectionStrings__Library: "Data Source=" + db, DOTNET_CLI_TELEMETRY_OPTOUT: "1" };
  const isolatedServer = path.join(scratch, "server");
  fs.mkdirSync(isolatedServer);
  for (const file of ["server.csproj", "Program.cs", "appsettings.json", "appsettings.Development.json"])
    fs.copyFileSync(path.join(root, "server", file), path.join(isolatedServer, file), fs.constants.COPYFILE_EXCL);
  for (const dir of ["Api", "Application", "Domain", "Infrastructure"])
    fs.cpSync(path.join(root, "server", dir), path.join(isolatedServer, dir), {
      recursive: true, errorOnExist: true,
      filter: source => fs.statSync(source).isDirectory() || source.endsWith(".cs")
    });
  const restoreLog = command("dotnet", ["restore", path.join(isolatedServer, "server.csproj")], root, env);
  fs.writeFileSync(path.join(evidence, "restore.log"), restoreLog, { flag: "wx" });
  const migrationLog = command("dotnet", ["tool", "run", "dotnet-ef", "database", "update", "--project", isolatedServer], root, env);
  fs.writeFileSync(path.join(evidence, "migration.log"), migrationLog, { flag: "wx" });
  const api = start("dotnet", [path.join(isolatedServer, "bin/Debug/net10.0/server.dll"), "--urls", apiUrl], isolatedServer, env, "api");
  await ready(apiUrl + "/api/health", api, path.join(evidence, "api.log"), "Now listening on: " + apiUrl);
  const vite = start(process.execPath, [path.join(client, "node_modules/vite/bin/vite.js"), "--host", "127.0.0.1",
    "--port", String(uiPort), "--strictPort"], client, { ...env, VITE_LIBRARY_API_TARGET: apiUrl }, "vite");
  await ready(uiUrl, vite, path.join(evidence, "vite.log"), uiUrl);

  browser = await chromium.launch(process.platform === "win32" ? { channel: "chrome", headless: true } : { headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "ja-JP" });
  page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", error => pageErrors.push(String(error)));
  await page.goto(uiUrl, { waitUntil: "domcontentloaded" });
  await heading("ログイン");
  await shot("01-login", "ログイン");
  await page.getByRole("textbox", { name: "ログイン名" }).fill("user");
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await heading("ダッシュボード");
  await page.getByText("利用者（一般）", { exact: true }).waitFor();
  assert.equal(await page.getByText("ユーザー管理", { exact: true }).count(), 0);
  await widthCheck();
  await shot("02-user-dashboard", "一般ユーザーのダッシュボード");

  await nav("蔵書検索");
  await page.getByText("B0001", { exact: true }).waitFor();
  await widthCheck();
  await shot("03-user-books", "一般ユーザーの蔵書検索");
  await page.getByText("B0001", { exact: true }).click();
  await Promise.all([
    page.waitForResponse(r => r.url().endsWith("/api/loans") && r.request().method() === "POST" && r.status() === 204),
    page.getByRole("button", { name: "選択した本を借りる" }).click()
  ]);
  await page.getByText("貸出中", { exact: true }).first().waitFor();
  await shot("04-user-borrowed", "貸出後の蔵書検索");
  await nav("ダッシュボード");
  await page.getByText("図書館の本", { exact: true }).waitFor();
  await shot("05-user-loan", "貸出中のダッシュボード");
  await page.getByText("図書館の本", { exact: true }).click();
  await Promise.all([
    page.waitForResponse(r => /\/api\/loans\/\d+\/return$/.test(r.url()) && r.status() === 204),
    page.getByRole("button", { name: "選択した本を返却" }).click()
  ]);
  await page.getByText("図書館の本", { exact: true }).waitFor({ state: "detached" });
  await shot("06-user-returned", "返却後のダッシュボード");
  await nav("メッセージ履歴");
  await widthCheck();
  await shot("07-user-messages", "一般ユーザーのメッセージ履歴");

  await page.getByRole("button", { name: "ログアウト" }).click();
  await heading("ログイン");
  await page.getByRole("textbox", { name: "ログイン名" }).fill("admin");
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await heading("ダッシュボード");
  await page.getByText("図書館担当者（管理者）", { exact: true }).waitFor();
  await shot("08-admin-dashboard", "管理者のダッシュボード");
  await nav("蔵書マスター管理");
  await page.getByText("B0001", { exact: true }).waitFor();
  await shot("09-admin-books", "蔵書マスター管理");
  await page.getByRole("button", { name: "本を登録" }).click();
  await page.getByText("本の登録", { exact: true }).waitFor();
  await shot("10-book-create", "本の登録ダイアログ");
  await page.getByRole("button", { name: "閉じる" }).click();
  await page.getByText("B0001", { exact: true }).click();
  await page.getByRole("button", { name: "本を編集" }).click();
  await page.getByText("本の編集", { exact: true }).waitFor();
  await shot("11-book-edit", "本の編集ダイアログ");
  await page.getByRole("button", { name: "閉じる" }).click();
  await page.getByRole("button", { name: "蔵書を追加" }).click();
  await page.getByRole("textbox", { name: "管理番号", exact: true }).waitFor();
  await shot("12-copy-create", "蔵書追加ダイアログ");
  await page.getByRole("button", { name: "閉じる" }).click();
  await page.getByRole("button", { name: "貸出履歴" }).click();
  await page.getByRole("button", { name: "閉じる" }).waitFor();
  await page.locator(".webix_window:visible").getByText("B0001", { exact: true }).waitFor();
  await shot("13-loan-history", "貸出履歴ダイアログ");
  await page.getByRole("button", { name: "閉じる" }).click();
  await nav("ユーザー管理");
  await page.getByText("user2", { exact: true }).waitFor();
  await shot("14-admin-users", "ユーザー管理");
  await page.getByRole("button", { name: "登録", exact: true }).click();
  await page.getByText("ユーザーの登録", { exact: true }).waitFor();
  await shot("15-user-create", "ユーザー登録ダイアログ");
  await page.getByRole("button", { name: "閉じる" }).click();
  await page.getByText("user2", { exact: true }).click();
  await page.getByRole("button", { name: "編集", exact: true }).click();
  await page.getByText("ユーザーの編集", { exact: true }).waitFor();
  await shot("16-user-edit", "ユーザー編集ダイアログ");
  await page.getByRole("button", { name: "閉じる" }).click();
  await nav("メッセージ履歴");
  await widthCheck();
  await shot("17-admin-messages", "管理者のメッセージ履歴");
  assert.equal(pageErrors.length, 0, "ブラウザーの未処理エラー: " + pageErrors.join("; "));
} catch (error) {
  failure = error;
  console.error(error);
  if (page) {
    try { await page.screenshot({ path: path.join(evidence, "failure.png"), fullPage: true }); } catch { /* page unavailable */ }
  }
} finally {
  if (browser) await browser.close();
  for (const child of children.reverse()) if (child.exitCode === null) child.kill();
  report(failure);
  console.log("Evidence: " + evidence);
  console.log("Isolated DB: " + db);
}
if (failure) process.exitCode = 1;
