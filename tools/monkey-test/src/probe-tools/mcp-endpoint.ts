import { String as Str } from "effect";

/** @hime5 monkey-test.mcp-endpoint.unauthorized */
const UNAUTHORIZED = 401;

/** @hime5 monkey-test.mcp-endpoint.resource-metadata */
const RESOURCE_METADATA = "resource_metadata";

/** @hime5 monkey-test.mcp-endpoint.endpoint-answer */
export type EndpointAnswer = Readonly<{ status: number; challenge: string }>;

export const isMcpEndpoint = (answer: EndpointAnswer): boolean =>
  answer.status === UNAUTHORIZED && Str.includes(RESOURCE_METADATA)(answer.challenge);
