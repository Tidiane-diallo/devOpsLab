import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Documentation Swagger", () => {
  it("rend la documentation accessible sur /docs/", async () => {
    const response = await request(app).get("/docs/");

    expect(response.status).toBe(200);
    expect(response.text).toContain("swagger-ui");
  });
});