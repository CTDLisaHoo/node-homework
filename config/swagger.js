
const swaggerJsdoc = require("swagger-jsdoc");

const options = {
    definition: {
        openapi: "3.0.0",

        info: {
            title: "Node Homework API",
            version: "1.0.0",
            description:
                "REST API documentation for user authentication, Google login, role-based access control, task management, analytics, and time utilities.",
        },

        servers: [
            {
                url: process.env.NODE_ENV === "production"
                    ? "https://node-homework-je7v.onrender.com"
                    : "http://localhost:3000",

                description: process.env.NODE_ENV === "production"
                    ? "Production Server"
                    : "Local Development Server",
            },
        ],

        components: {
            securitySchemes: {
                cookieAuth: {
                    type: "apiKey",
                    in: "cookie",
                    name: "jwt",
                },
                csrfAuth: {
                    type: "apiKey",
                    in: "header",
                    name: "X-CSRF-TOKEN",
                },
            },

            schemas: {
                Error: {
                    type: "object",
                    properties: {
                        message: {
                            type: "string",
                            example: "Something went wrong",
                        },
                    },
                },
            },
        },
    },

    apis: ["./routes/*.js", "./app.js"],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
