import { describe, expect, it } from "vitest";
import { friendlyAIError } from "./model";

describe("friendlyAIError", () => {
  it("explains credential errors without exposing provider details", () => {
    expect(friendlyAIError(new Error("API key not valid"))).toContain("GEMINI_API_KEY");
  });

  it("explains quota, model, network, and empty-response failures", () => {
    expect(friendlyAIError({ status: 429, message: "RESOURCE_EXHAUSTED" })).toContain("usage limit");
    expect(friendlyAIError({ status: 404, message: "model not found" })).toContain("GEMINI_MODEL");
    expect(friendlyAIError(new Error("fetch failed: ECONNRESET"))).toContain("couldn’t reach Gemini");
    expect(friendlyAIError(new Error("Gemini returned an empty response"))).toContain("empty response");
  });
});
