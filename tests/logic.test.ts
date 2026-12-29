import {describe,it,expect} from "vitest";
import {normalizeResults} from "../convex/lib/researchUtils";
import {priority,verdict} from "../src/ranking";
describe("priority",()=>{it("favors value and lower effort",()=>{expect(priority(5,5,1)).toBe(100);expect(priority(1,1,5)).toBe(20);expect(verdict(5,4,2)).toBe("Build a small test")})});
describe("Firecrawl normalization",()=>{it("rejects unsafe links/deduplicates search results",()=>{expect(normalizeResults({data:{web:[{title:"A",url:"https://example.com",description:"Details"},{url:"javascript:alert(1)"},{url:"https://example.com/"},{url:"invalid"}]}})).toEqual([{title:"A",url:"https://example.com/",description:"Details"}])});it("handles empty results",()=>expect(normalizeResults({data:{web:[]}})).toEqual([]))});
