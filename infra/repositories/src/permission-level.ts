/** @hime5 github-permission-level */
export const PERMISSION_LEVEL = { read: "read", write: "write" } as const;

export const PERMISSION_LEVELS = [PERMISSION_LEVEL.read, PERMISSION_LEVEL.write] as const;

export type PermissionLevel = (typeof PERMISSION_LEVELS)[number];
