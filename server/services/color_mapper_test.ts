/**
 * ColorMapper Property-Based Tests
 * 
 * Feature: arc-puzzle-game
 * Property 1: Permutation Validity - 置换包含 0-9 各一次
 * Validates: Requirements 2.2, 2.4
 */

import { assertEquals } from "@std/assert";
import fc from "fast-check";
import { generatePermutation } from "./color_mapper.ts";

/**
 * Property 1: Permutation Validity (Bijective)
 * 
 * For any generated color permutation, it SHALL contain exactly the integers 
 * 0 through 9, each appearing exactly once, ensuring a bijective (one-to-one) mapping.
 * 
 * Validates: Requirements 2.2, 2.4
 */
Deno.test("Property 1: Permutation contains 0-9 exactly once", () => {
  fc.assert(
    fc.property(fc.constant(null), () => {
      const perm = generatePermutation();
      
      // Check length is exactly 10
      assertEquals(perm.length, 10, "Permutation should have exactly 10 elements");
      
      // Check that sorted permutation equals [0,1,2,3,4,5,6,7,8,9]
      const sorted = [...perm].sort((a, b) => a - b);
      assertEquals(sorted, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 
        "Permutation should contain exactly 0-9 each once");
    }),
    { numRuns: 100 }
  );
});
