import { describe, expect, it, vi } from "vitest";
import { handleLocalTalk } from "./local-talk";

function post() {
  return new Request("https://twin.local/api/talk", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: "What is ElysHub?", visitor: "browser-chosen" }),
  });
}

describe("local talk handler", () => {
  it("stays unavailable and does not fetch when the flag is off", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const response = await handleLocalTalk(post(), {});
    expect(response.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("stays unavailable when AI mode has no credentials", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const response = await handleLocalTalk(post(), { TWIN_AI: "1" });
    expect(response.status).toBe(503);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
