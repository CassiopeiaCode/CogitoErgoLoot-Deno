/**
 * Centralized dependency management for the ARC Puzzle Game server.
 * All external dependencies should be imported and re-exported from here.
 */

// Oak framework - Koa-like middleware framework for Deno
export { Application, Router, Context, send } from "@oak/oak";
export type { RouterContext, Middleware, State } from "@oak/oak";

// Standard library assertions for testing
export { assertEquals, assertExists, assertNotEquals } from "@std/assert";

// Property-based testing
export { default as fc } from "fast-check";
