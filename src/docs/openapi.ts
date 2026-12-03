
export const openapiDocument = {
  openapi: "3.0.3",

  info: {
    title: "DevOpsLab API",
    version: "1.0.0",
    description: "API REST de gestion des tâches du projet DevOpsLab",
  },

  servers: [{ url: "/" }],

  tags: [
    { name: "Monitoring" },
    { name: "Tâches" },
  ],

  paths: {
    "/health": {
      get: {
        tags: ["Monitoring"],
        summary: "Vérifier la disponibilité de l'API",
        responses: {
          "200": { description: "API opérationnelle" },
        },
      },
    },

    "/api/tasks": {
      get: {
        tags: ["Tâches"],
        summary: "Consulter toutes les tâches",
        responses: {
          "200": {
            description: "Liste des tâches",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Task" },
                },
              },
            },
          },
        },
      },

      post: {
        tags: ["Tâches"],
        summary: "Créer une nouvelle tâche",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["title", "scheduledAt"],
                properties: {
                  title: {
                    type: "string",
                    example: "Apprendre Prometheus",
                  },
                  scheduledAt: {
                    type: "string",
                    format: "date-time",
                    example: "2026-12-05T15:00:00Z",
                  },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Tâche créée",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Task" },
              },
            },
          },
          "400": { description: "Données invalides" },
        },
      },
    },

    "/api/tasks/{id}": {
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: {
            type: "integer",
            minimum: 1,
          },
          description: "Identifiant de la tâche",
        },
      ],

      get: {
        tags: ["Tâches"],
        summary: "Consulter une tâche par son identifiant",
        responses: {
          "200": {
            description: "Tâche trouvée",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Task" },
              },
            },
          },
          "400": { description: "Identifiant invalide" },
          "404": { description: "Tâche introuvable" },
        },
      },

      patch: {
        tags: ["Tâches"],
        summary: "Modifier le statut d'une tâche",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["completed"],
                properties: {
                  completed: {
                    type: "boolean",
                    example: true,
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Tâche modifiée",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Task" },
              },
            },
          },
          "400": { description: "Données invalides" },
          "404": { description: "Tâche introuvable" },
        },
      },

      delete: {
        tags: ["Tâches"],
        summary: "Supprimer une tâche",
        responses: {
          "200": {
            description: "Tâche supprimée",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Task" },
              },
            },
          },
          "400": { description: "Identifiant invalide" },
          "404": { description: "Tâche introuvable" },
        },
      },
    },
  },

  components: {
    schemas: {
      Task: {
        type: "object",
        required: [
          "id",
          "title",
          "scheduledAt",
          "createdAt",
          "completed",
        ],
        properties: {
          id: { type: "integer", example: 1 },
          title: { type: "string", example: "Apprendre DevOps" },
          scheduledAt: {
            type: "string",
            format: "date-time",
          },
          createdAt: {
            type: "string",
            format: "date-time",
          },
          completed: {
            type: "boolean",
            example: false,
          },
        },
      },
    },
  },
};
