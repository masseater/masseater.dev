import { Schema } from "effect";

/** @hime5 portfolio.figure.figure-name-schema */
export const FigureNameSchema = Schema.Literals(["cascade-failure"]);

export type FigureName = typeof FigureNameSchema.Type;
