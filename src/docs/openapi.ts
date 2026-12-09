
export const openapiDocument = {
  openapi: "3.0.3",

  info: {
    title: "DevOpsLab API",
    version: "1.0.0",
    description: "api rest de gestion des taches du projet DevOpsLab",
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
        summary: "Verifier la disponibilite de l'api",
        responses: {
          "200": { description: "Api operationnelle" },
        },
      },
    },

    "/api/tasks": {
      get: {
        tags: ["Taches"],
        summary: "Consulter toutes les taches",
        responses: {
          "200": {
            description: "Liste des taches",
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
        summary: "Creer une nouvelle tache",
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
                    example: "Apprendre prometheus",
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
            description: "Tache cree",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Task" },
              },
            },
          },
          "400": { description: "Donnaes invalides" },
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
          description: "Identifiant de la tache",
        },
      ],

      get: {
        tags: ["Taches"],
        summary: "consulter une tache par son identifiant",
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
        tags: ["Taches"],
        summary: "Modifier le statut d'une tache",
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
            description: "Tache modifiee",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Task" },
              },
            },
          },
          "400": { description: "Donnees invalides" },
          "404": { description: "Tache introuvable" },
        },
      },

      delete: {
        tags: ["Taches"],
        summary: "Supprimer une tache",
        responses: {
          "200": {
            description: "Tache supprimee",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Task" },
              },
            },
          },
          "400": { description: "Identifiant invalide" },
          "404": { description: "Tache introuvable" },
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
