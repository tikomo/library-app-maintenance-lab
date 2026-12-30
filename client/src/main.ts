import "webix/webix.css";
import * as webix from "webix";
import "./styles/app.css";

(window as any).webix = webix;
webix.ready(async () => {
  const { JetApp } = await import("webix-jet");
  const { default: ShellView } = await import("./views/shell");
  const app = new JetApp({ id: "library", start: "/shell", views: { shell: ShellView }, webix });
  app.render(document.getElementById("app")!);
});
