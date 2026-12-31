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
  if (await page.locator('[view_id="menu"] .webix_selected').textContent() === name) {
    await heading(name);
    return;
  }
  const endpoint = { "ダッシュボード": "/api/loans/mine", "蔵書検索": "/api/books?", "蔵書マスター管理": "/api/books?", "ユーザー管理": "/api/users", "メッセージ履歴": "/api/notifications" }[name];
  const response = page.waitForResponse(r => r.request().method() === "GET" && r.url().includes(endpoint));
  await page.locator('[view_id="menu"]').getByText(name, { exact: true }).click();
  await heading(name);
  await (await response).finished();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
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
let failure;
try {
  const apiPort = await freePort();
  const uiPort = await freePort();
  assert.notEqual(apiPort, uiPort);
  const apiUrl = "http://127.0.0.1:" + apiPort;
  const uiUrl = "http://127.0.0.1:" + uiPort;
  const env = { ...process.env, ASPNETCORE_ENVIRONMENT: "Development",
    ConnectionStrings__Library: "Data Source=" + db, DOTNET_CLI_TELEMETRY_OPTOUT: "1",
    LIBRARY_TEST_KEY_DIR: path.join(scratch, "data-protection-keys") };
  fs.mkdirSync(env.LIBRARY_TEST_KEY_DIR);
  const isolatedServer = path.join(scratch, "server");
  fs.mkdirSync(isolatedServer);
  for (const file of ["server.csproj", "appsettings.json", "appsettings.Development.json"])
    fs.copyFileSync(path.join(root, "server", file), path.join(isolatedServer, file), fs.constants.COPYFILE_EXCL);
  const program = fs.readFileSync(path.join(root, "server", "Program.cs"), "utf8");
  const builder = "var builder = WebApplication.CreateBuilder(args);";
  assert.ok(program.includes(builder), "サーバーの初期化コードを確認できません");
  const isolatedProgram = 'using Microsoft.AspNetCore.DataProtection;\n' + program.replace(builder,
    builder + '\nbuilder.Services.AddDataProtection().PersistKeysToFileSystem(new DirectoryInfo(Environment.GetEnvironmentVariable("LIBRARY_TEST_KEY_DIR")!));');
  fs.writeFileSync(path.join(isolatedServer, "Program.cs"), isolatedProgram, { flag: "wx" });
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
  const scenario = process.argv[2];
  if (!["S-01", "S-02", "S-03"].includes(scenario)) throw new Error("Specify S-01, S-02 or S-03");
  const tableRows = async id => page.evaluate(id => window.webix.$$(id).serialize(), id);
  const waitRow = async (id, code) => {
    await page.waitForFunction(({id,code}) => window.webix.$$(id)?.serialize().some(x => x.code === code), {id,code});
    return (await tableRows(id)).find(x => x.code === code);
  };
  const login = async user => {
    await heading("ログイン");
    await page.getByRole("textbox", {name:"ログイン名"}).fill(user);
    await page.getByRole("textbox", {name:"パスワード"}).fill("library");
    const loaded = page.waitForResponse(r => r.request().method()==="GET" && r.url().endsWith("/api/loans/mine"));
    await page.getByRole("button", {name:"ログイン",exact:true}).click();
    await heading("ダッシュボード");
    await (await loaded).finished();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  const logout = async () => {
    await page.getByRole("button", {name:"ログアウト"}).click();
    await heading("ログイン");
  };
  const borrow = async code => {
    await nav("蔵書検索");
    await waitRow("books-table",code);
    await page.getByText(code,{exact:true}).click();
    await Promise.all([
      page.waitForResponse(r => r.url().endsWith("/api/loans") && r.request().method()==="POST" && r.status()===204),
      page.getByRole("button",{name:"選択した本を借りる"}).click()
    ]);
    await page.waitForFunction(({code}) => window.webix.$$("books-table").serialize().some(x=>x.code===code && x.borrower),{code});
  };
  const loan = async code => { await nav("ダッシュボード"); return waitRow("my-loans",code); };
  const history = async () => {
    await page.getByRole("button",{name:"貸出履歴"}).click();
    await page.locator(".webix_window:visible .webix_dtable").waitFor();
    return await page.evaluate(() => {
      const element = [...document.querySelectorAll(".webix_window .webix_dtable")].find(x=>x.getBoundingClientRect().width);
      const id = element.closest("[view_id]").getAttribute("view_id");
      return window.webix.$$(id).serialize();
    });
  };
  if (scenario === "S-01") {
    await login("user");
    assert.equal(await page.getByText("ユーザー管理",{exact:true}).count(),0);
    await borrow("B0001");
    let row = await loan("B0001");
    assert.ok(row.borrowedOn && row.dueOn);
    await shot("s01-01-user-loan","S-01 利用者の貸出一覧");
    await logout(); await login("user2"); await nav("蔵書検索");
    row = await waitRow("books-table","B0001"); assert.equal(row.borrower,"利用者");
    await page.getByText("B0001",{exact:true}).click();
    await page.getByRole("button",{name:"選択した本を借りる"}).click();
    await page.getByText("エラー",{exact:true}).first().waitFor();
    await shot("s01-02-rejected","S-01 別の利用者の貸出失敗");
    await page.getByRole("button",{name:"OK"}).click();
    await nav("ダッシュボード");
    assert.ok(!(await tableRows("my-loans")).some(x=>x.code==="B0001"));
    await logout(); await login("admin"); await nav("蔵書マスター管理");
    await waitRow("books-table","B0001"); await page.getByText("B0001",{exact:true}).click();
    let rows = await history();
    assert.ok(rows.some(x=>x.code==="B0001" && x.borrower==="利用者" && x.borrowedOn && x.dueOn && !x.returnedAt));
    await shot("s01-03-admin-history","S-01 返却前の貸出履歴");
    await page.getByRole("button",{name:"閉じる"}).click();
    await logout(); await login("user"); await loan("B0001");
    await page.getByText("B0001",{exact:true}).click();
    await Promise.all([page.waitForResponse(r=>/\/api\/loans\/\d+\/return$/.test(r.url()) && r.status()===204),page.getByRole("button",{name:"選択した本を返却"}).click()]);
    await page.waitForFunction(()=>!window.webix.$$("my-loans").serialize().some(x=>x.code==="B0001"));
    await nav("蔵書検索");
    await page.waitForFunction(()=>window.webix.$$("books-table").serialize().some(x=>x.code==="B0001" && !x.borrower));
    await logout(); await login("user2"); await borrow("B0001"); await loan("B0001");
    await logout(); await login("admin"); await nav("蔵書マスター管理");
    await waitRow("books-table","B0001"); await page.getByText("B0001",{exact:true}).click();
    rows = await history();
    assert.ok(rows.some(x=>x.code==="B0001" && x.borrower==="利用者" && x.returnedAt));
    assert.ok(rows.some(x=>x.code==="B0001" && x.borrower==="別の利用者" && !x.returnedAt));
    await shot("s01-04-returned-history","S-01 返却と再貸出の履歴");
  } else if (scenario === "S-02") {
    await login("admin"); await nav("蔵書マスター管理");
    await page.getByRole("button",{name:"本を登録"}).click();
    for (const [name,value] of [["タイトル","図書館の地図"],["著者","山田花子"],["ISBN","9780000000001"],["管理番号","T1001"]])
      await page.getByRole("textbox",{name,exact:true}).fill(value);
    await page.getByRole("button",{name:"保存"}).click();
    let row=await waitRow("books-table","T1001"); assert.equal(row.title,"図書館の地図"); assert.equal(row.author,"山田花子"); assert.equal(row.isbn,"9780000000001");
    await shot("s02-01-book","S-02 登録した蔵書");
    await nav("ユーザー管理"); await page.getByRole("button",{name:"登録",exact:true}).click();
    await page.getByRole("textbox",{name:"ログイン名",exact:true}).fill("reader1");
    await page.getByRole("textbox",{name:"表示名",exact:true}).fill("田中読者");
    await page.getByRole("button",{name:"保存"}).click();
    await page.waitForFunction(()=>window.webix.$$("users-table").serialize().some(x=>x.login==="reader1"));
    row=(await tableRows("users-table")).find(x=>x.login==="reader1");
    assert.equal(row.name,"田中読者"); assert.equal(row.role,"User"); assert.equal(row.active,true);
    await shot("s02-02-user","S-02 登録した利用者");
    await logout(); await login("reader1");
    await page.getByText("田中読者（一般）",{exact:true}).waitFor();
    assert.equal(await page.getByText("ユーザー管理",{exact:true}).count(),0);
    assert.equal(await page.getByText("蔵書マスター管理",{exact:true}).count(),0);
    await borrow("T1001"); row=await loan("T1001"); assert.equal(row.title,"図書館の地図");
    await shot("s02-03-loan","S-02 新しい利用者の貸出");
  } else {
    await login("user"); await borrow("B0001"); const row=await loan("B0001");
    const due=String(row.dueOn); assert.match(due,/^\d{4}-\d{2}-\d{2}$/);
    const next=new Date(due+"T00:00:00Z"); next.setUTCDate(next.getUTCDate()+1);
    const dayAfter=next.toISOString().slice(0,10);
    await logout(); await login("admin");
    const runBatch=async (date,count) => {
      await page.getByRole("textbox",{name:"基準日"}).fill(date);
      await page.getByRole("button",{name:"期限通知を手動作成"}).click();
      await page.getByText(`期限通知を ${count} 件作成しました。`,{exact:true}).waitFor();
    };
    await runBatch(due,0); await shot("s03-01-due","S-03 期限当日の確認");
    await runBatch(dayAfter,1); await shot("s03-02-created","S-03 期限超過通知を作成");
    await runBatch(dayAfter,0); await shot("s03-03-repeat","S-03 再実行時の重複防止");
    await logout(); await login("user");
    await page.locator('[view_id="message"]').getByText("通知：",{exact:false}).waitFor();
    await shot("s03-04-notice","S-03 利用者への通知");
    await nav("メッセージ履歴");
    await page.waitForFunction(()=>window.webix.$$("notices-table").serialize().length===1);
    let notices=await tableRows("notices-table"); assert.ok(notices[0].message); assert.ok(!notices[0].clearedAt);
    await page.getByRole("button",{name:"クリア",exact:true}).click();
    await page.getByText("メッセージはありません。",{exact:true}).waitFor();
    await nav("ダッシュボード"); await nav("メッセージ履歴");
    await page.waitForFunction(()=>window.webix.$$("notices-table").serialize().some(x=>x.clearedAt));
    notices=await tableRows("notices-table"); assert.equal(notices.length,1); assert.ok(notices[0].clearedAt);
    await shot("s03-05-cleared","S-03 クリア後の通知履歴");
  }
  assert.equal(pageErrors.length,0,"ブラウザー未処理エラー: "+pageErrors.join("; "));

} catch (error) {
  failure=error; console.error(error);
  if(page) try { await page.screenshot({path:path.join(evidence,"failure.png"),fullPage:true}); } catch {}
} finally {
  if(browser) await browser.close();
  for(const child of children.reverse()) if(child.exitCode===null) child.kill();
  const lines=["# シナリオ自動確認結果", "", "シナリオ: "+(process.argv[2]||"未指定"), "結果: "+(failure?"失敗":"成功"), "実行日時: "+new Date().toISOString(), "テスト用DB: "+db, "", "## 画面画像", "", ...checks.map(x=>`- [${x.description}](${x.name}.png)`), "", "APIとViteのログ、テスト用DBは削除しません。画面全体の見た目は自動判定していません。"];
  if(failure) lines.push("", "## 失敗", "", "```",String(failure.stack??failure),"```");
  fs.writeFileSync(path.join(evidence,"README.md"),lines.join("\n"),{flag:"wx"});
  console.log("Evidence: "+evidence); console.log("Isolated DB: "+db);
}
if(failure) process.exitCode=1;
