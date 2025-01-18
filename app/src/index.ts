import { App } from "./app/components/app";
import { renderApp } from "./main";

document.getElementById("page-loader")!.remove();

const root = document.createElement("div");
document.body.appendChild(root);
root.id = "app";

renderApp(App as any, root);
