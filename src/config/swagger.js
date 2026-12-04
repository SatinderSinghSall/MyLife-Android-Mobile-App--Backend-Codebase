import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.1.0",

    info: {
      title: "MyLife API",
      version: "1.0.0",
      description:
        "API documentation for the MyLife personal assistant application.",
    },

    servers: [
      {
        url: "http://localhost:5000/api/v1",
        description: "Local development server",
      },
    ],

    tags: [
      { name: "Health", description: "API health checks" },
      { name: "Authentication", description: "Registration, login and OTP" },
      { name: "Dashboard", description: "Dashboard summaries" },
      { name: "Tasks", description: "Task management" },
      { name: "Reminders", description: "Reminder management" },
      { name: "Notifications", description: "In-app notifications" },
      { name: "Transactions", description: "Income and expense management" },
      { name: "Analytics", description: "Financial analytics" },
      { name: "Habits", description: "Habit tracking" },
      { name: "Events", description: "Calendar events" },
      { name: "Notes", description: "Notes management" },
      { name: "Journal", description: "Journal entries" },
      { name: "Goals", description: "Goal tracking" },
      { name: "Categories", description: "Transaction categories" },
      { name: "Documents", description: "Private document management" },
      { name: "Devices", description: "Registered device management" },
      {
        name: "Users",
        description: "Profile, settings and account management",
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your access token.",
        },
      },

      schemas: {
        ApiSuccess: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            message: { type: "string" },
            data: {},
          },
        },

        ApiError: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string" },
          },
        },
      },
    },
  },

  // We will add JSDoc endpoint annotations in these files.
  apis: [
    "./src/app.js",
    "./src/modules/**/*.routes.js",
    "./src/modules/crud.routes.js",
  ],
};

export const swaggerSpec = swaggerJsdoc(options);
