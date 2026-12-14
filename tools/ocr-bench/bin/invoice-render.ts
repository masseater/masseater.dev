import { enableCompileCache } from "node:module";

enableCompileCache();

const { runInvoiceRender } = await import("#/invoice-render-command.ts");

runInvoiceRender();
