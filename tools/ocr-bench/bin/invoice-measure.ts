import { enableCompileCache } from "node:module";

enableCompileCache();

const { runInvoiceMeasure } = await import("#/invoice-measure-command.ts");

runInvoiceMeasure();
