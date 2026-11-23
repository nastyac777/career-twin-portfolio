import { describe, expect, it } from "vitest";
import { readTwinMode } from "./mode";

describe("twin mode", () => {
  it("stays scripted unless TWIN_AI is exactly 1", () => {
    expect(readTwinMode({})).toBe("scripted");
    expect(readTwinMode({ TWIN_AI: "true" })).toBe("scripted");
    expect(readTwinMode({ TWIN_AI: "0" })).toBe("scripted");
    expect(readTwinMode({ TWIN_AI: "1" })).toBe("ai");
  });
});
