import { describe, expect, it } from "vitest";
import { strideFoot } from "./runner";

describe("continuous runner stride", () => {
  it("keeps the supporting shoe on the ground while it moves backwards", () => {
    expect(strideFoot(0)).toEqual({ x: 26, y: -5 });
    expect(strideFoot(0.25)).toEqual({ x: 0, y: -5 });
    expect(strideFoot(0.49).y).toBe(-5);
    expect(strideFoot(0.49).x).toBeLessThan(strideFoot(0.25).x);
  });

  it("lifts the returning foot instead of sliding it through the road", () => {
    expect(strideFoot(0.75)).toEqual({ x: 0, y: -33 });
    expect(strideFoot(0.5).y).toBe(-5);
    expect(strideFoot(1)).toEqual(strideFoot(0));
  });

  it("gives opposing legs different positions and keeps the cycle continuous", () => {
    expect(strideFoot(0.125).x).toBe(13);
    expect(strideFoot(0.625).x).toBe(-13);
    expect(strideFoot(0.625).y).toBeLessThan(strideFoot(0.125).y);
    expect(strideFoot(0.999999).x).toBeCloseTo(strideFoot(0).x, 3);
    expect(strideFoot(0.999999).y).toBeCloseTo(strideFoot(0).y, 3);
  });
});