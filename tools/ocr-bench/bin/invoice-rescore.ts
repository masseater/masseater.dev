import { enableCompileCache } from "node:module";

enableCompileCache();

const { runInvoiceRescore } = await import("#/invoice-rescore-command.ts");

runInvoiceRescore();
