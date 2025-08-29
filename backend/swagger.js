import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'My API Documentation',
    version: '1.0.0',
    description: 'REST API documentation with Swagger & Express',
  },
  servers: [
    {
      url: 'http://localhost:4000',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [
    { bearerAuth: [] } // Default security applied to all routes (can override per-route)
  ],
};

const options = {
  definition: swaggerDefinition,
  apis: ['./src/routes/*.js'], // your route files
};

const swaggerSpec = swaggerJSDoc(options);

export { swaggerSpec, swaggerUi };
