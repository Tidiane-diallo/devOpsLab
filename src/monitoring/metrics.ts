import {
  Registry,
  Counter,
  Histogram,
  collectDefaultMetrics,
} from "@prometheus-io/client";

export const metricsRegistry = new Registry();

collectDefaultMetrics({
  register: metricsRegistry,
});

export const httpRequestsTotal = new Counter({
  name: "devopslab_http_requests_total",
  help: "Nombre total de requetes HTTP terminees",
  labelNames: ["method", "route", "status_code"] as const,
  registers: [metricsRegistry],
});

export const httpRequestDuration = new Histogram({
  name: "devopslab_http_request_duration_seconds",
  help: "Duree des requetes HTTP en secondes",
  labelNames: ["method", "route", "status_code"] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [metricsRegistry],
});
