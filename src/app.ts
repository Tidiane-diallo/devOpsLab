import express from "express";
import swaggerUi from "swagger-ui-express";
import { openapiDocument } from "./docs/openapi.js";
import { isTaskTitleValid } from "./tasks/task.validation.js";
import { metricsRegistry } from "./monitoring/metrics.js";
import {
    createTask,
    getTasks,
    getTaskById,
    updateTaskCompleted,
    deleteTask,
} from "./tasks/task.store.js";

import {
  httpRequestsTotal,
  httpRequestDuration,
} from "./monitoring/metrics.js";

const app = express(); 


app.use((req, res, next) => {
  // Ne pas compter les consultations des metriques
  // ni les ressources de Swagger UI.
  if (req.path === "/metrics" || req.path.startsWith("/docs")) {
    next();
    return;
  }

  const start = process.hrtime.bigint();

  res.once("finish", () => {
    const elapsedSeconds =
      Number(process.hrtime.bigint() - start) / 1_000_000_000;

    const route =
      typeof req.route?.path === "string"
        ? req.route.path
        : "unmatched";

    const labels = {
      method: req.method,
      route,
      status_code: String(res.statusCode),
    };

    httpRequestsTotal.inc(labels);
    httpRequestDuration.observe(labels, elapsedSeconds);
  });

  next();
});


app.use(express.json());
app.use("/docs", swaggerUi.serve);
app.get("/docs", swaggerUi.setup(openapiDocument));

app.get("/metrics", async (_req, res) => {

  if (process.env.METRICS_ENABLED !== "true") {
    res.sendStatus(404);
    return;
  }

  res.setHeader("Content-Type", metricsRegistry.contentType);
  const metrics = await metricsRegistry.metrics();
  res.end(metrics);
});


app.get ("/", (req, res) => {
    res.send("DevOpsLab API fonctionne correctement ! — Déploiement automatique CI/CD réussi");
})

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "ok",
    })
});

app.get("/api/tasks", (req, res) => {
    const tasks = getTasks();

    return res.status(200).json(tasks);
});


app.get("/api/tasks/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            error: "Identifiant invalide",
        });
    }

    const task = getTaskById(id);

    if (!task) {
        return res.status(404).json({
            error: "Tâche introuvable",
        });
    }

    return res.status(200).json(task);
});

app.post("/api/tasks", (req, res) => {
   
    const title = req.body?.title;
    const scheduledAtInput = req.body?.scheduledAt;

    if(typeof title !=="string" || !isTaskTitleValid(title)){
        return res.status(400).json({
            error: "Le titre est obligatoire",
        });
    }

    if(typeof scheduledAtInput !== "string"){
        return res.status(400).json({
            error: "La date est obligatoire",
        });
    }

    const scheduledAt = new Date(scheduledAtInput);

    if(Number.isNaN(scheduledAt.getTime())){
        return res.status(400).json({
            error: "La date est invalide",
        });
    }

    const task = createTask(title, scheduledAt);

    return res.status(201).json(task);
});

//Modification partielle d'une tache
app.patch("/api/tasks/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            error: "Identifiant invalide",
        });
    }

    const completed = req.body?.completed;

    if (typeof completed !== "boolean") {
        return res.status(400).json({
            error: "Le statut completed doit être un booléen",
        });
    }

    const task = updateTaskCompleted(id, completed);

    if (!task) {
        return res.status(404).json({
            error: "Tâche introuvable",
        });
    }

    return res.status(200).json(task);
});

app.delete("/api/tasks/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            error: "Identifiant invalide",
        });
    }

    const deletedTask = deleteTask(id);

    if (!deletedTask) {
        return res.status(404).json({
            error: "Tache introuvable",
        });
    }

    return res.status(200).json(deletedTask);
});

export default app;