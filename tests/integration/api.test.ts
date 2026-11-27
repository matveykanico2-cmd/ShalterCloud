import { describe, expect, it } from "vitest";
import { GET as openApi } from "../../src/app/api/openapi/route";

describe("REST API integration contract", () => {
  it("serves the OpenAPI contract as JSON with authenticated paths", async () => {
    const response = await openApi(new Request("http://localhost/api/openapi"), {});
    expect(response.status).toBe(200);
    const document = await response.json();
    expect(document.openapi).toBe("3.0.3");
    expect(document.security[0].cookieAuth).toBeDefined();
    expect(document.paths["/api/me"].get).toBeDefined();
    expect(document.paths["/api/conversations/{id}/messages"].post).toBeDefined();
  });
});
