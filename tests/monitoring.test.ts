
import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Monitoring HTTP", () => {
  it("expose les métriques des requêtes HTTP", async () => {

    vi.stubEnv("METRICS_ENABLED", "true");

    try {
            // effectuer une requête normale
            const health = await request(app).get("/health");
            expect(health.status).toBe(200);

            // Provoquer volontairement une réponse 404
            const missing = await request(app).get("/api/tasks/99999");
            expect(missing.status).toBe(404);

            // recupérer les metriques produits
            const response = await request(app).get("/metrics");
            expect(response.status).toBe(200);

            // Verifier la presence des metriques HTTP
            expect(response.text).toContain(
              "devopslab_http_requests_total"
            );

            expect(response.text).toContain(
              "devopslab_http_request_duration_seconds"
            );

            // Verifier que notre 404 est bien comptabilise
            expect(response.text).toMatch(
              /devopslab_http_requests_total\{method="GET",route="\/api\/tasks\/:id",status_code="404"\} [1-9]\d*/);

        } finally {
            vi.unstubAllEnvs();
    }
});  
});
