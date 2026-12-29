/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as config from "../config.js";
import type * as diagnostics from "../diagnostics.js";
import type * as hostedBundle from "../hostedBundle.js";
import type * as http from "../http.js";
import type * as ideas from "../ideas.js";
import type * as lib_researchUtils from "../lib/researchUtils.js";
import type * as lib_sentry from "../lib/sentry.js";
import type * as lib_verdict from "../lib/verdict.js";
import type * as research from "../research.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  config: typeof config;
  diagnostics: typeof diagnostics;
  hostedBundle: typeof hostedBundle;
  http: typeof http;
  ideas: typeof ideas;
  "lib/researchUtils": typeof lib_researchUtils;
  "lib/sentry": typeof lib_sentry;
  "lib/verdict": typeof lib_verdict;
  research: typeof research;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
