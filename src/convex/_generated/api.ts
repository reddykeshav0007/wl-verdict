/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import { anyApi } from "convex/server";

import type * as admin from "../admin";
import type * as auth_emailOtp from "../auth/emailOtp";
import type * as auth from "../auth";
import type * as auth_config from "../auth.config";
import type * as comments from "../comments";
import type * as helpers from "../helpers";
import type * as http from "../http";
import type * as ideas from "../ideas";
import type * as profiles from "../profiles";
import type * as ranking from "../ranking";
import type * as reports from "../reports";
import type * as roles from "../roles";
import type * as schema from "../schema";
import type * as seo from "../seo";
import type * as users from "../users";
import type * as validation from "../validation";
import type * as votes from "../votes";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  "auth/emailOtp": typeof auth_emailOtp;
  auth: typeof auth;
  "auth.config": typeof auth_config;
  comments: typeof comments;
  helpers: typeof helpers;
  http: typeof http;
  ideas: typeof ideas;
  profiles: typeof profiles;
  ranking: typeof ranking;
  reports: typeof reports;
  roles: typeof roles;
  schema: typeof schema;
  seo: typeof seo;
  users: typeof users;
  validation: typeof validation;
  votes: typeof votes;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 */
export const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
> = anyApi as any;

/**
 * A utility for referencing Convex functions in your app's internal API.
 */
export const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
> = anyApi as any;
