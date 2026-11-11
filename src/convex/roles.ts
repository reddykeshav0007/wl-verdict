export const ROLES = {
  ADMIN: "admin",
} as const;

export type Role = (typeof ROLES)["ADMIN"] extends string ? (typeof ROLES)["ADMIN"] : never;
