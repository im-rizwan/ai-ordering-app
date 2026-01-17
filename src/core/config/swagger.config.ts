import swaggerJsdoc from 'swagger-jsdoc';
import { config } from './env.config';

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'AI-Powered Restaurant Ordering System API',
    version: '1.0.0',
    description:
      'Backend API for an AI-powered restaurant ordering system with voice-based ordering support. Built with Node.js, Express, TypeScript, Prisma, and PostgreSQL.',
    contact: {
      name: 'API Support',
      email: 'support@ai-ordering.com',
    },
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT',
    },
  },
  servers: [
    {
      url: config.isDevelopment
        ? `http://localhost:${config.port}/api`
        : 'https://your-production-domain.com/api',
      description: config.isDevelopment ? 'Development server' : 'Production server',
    },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT token in the format: Bearer <token>',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: false,
          },
          error: {
            type: 'object',
            properties: {
              code: {
                type: 'string',
                example: 'VALIDATION_ERROR',
              },
              message: {
                type: 'string',
                example: 'Validation failed',
              },
            },
          },
        },
      },
      SuccessResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: true,
          },
          data: {
            type: 'object',
          },
          message: {
            type: 'string',
          },
        },
      },
      Pagination: {
        type: 'object',
        properties: {
          page: {
            type: 'integer',
            example: 1,
          },
          limit: {
            type: 'integer',
            example: 10,
          },
          total: {
            type: 'integer',
            example: 100,
          },
          totalPages: {
            type: 'integer',
            example: 10,
          },
        },
      },
      UserRole: {
        type: 'string',
        enum: ['SUPER_ADMIN', 'RESTAURANT_OWNER'],
        description: 'User role for access control',
      },
      User: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            example: 'clxxx123456789',
          },
          email: {
            type: 'string',
            format: 'email',
            example: 'user@example.com',
          },
          firstName: {
            type: 'string',
            nullable: true,
            example: 'John',
          },
          lastName: {
            type: 'string',
            nullable: true,
            example: 'Doe',
          },
          role: {
            $ref: '#/components/schemas/UserRole',
          },
          isActive: {
            type: 'boolean',
            example: true,
          },
          emailVerified: {
            type: 'boolean',
            example: false,
          },
          emailVerifiedAt: {
            type: 'string',
            format: 'date-time',
            nullable: true,
          },
          lastLoginAt: {
            type: 'string',
            format: 'date-time',
            nullable: true,
          },
          passwordChangedAt: {
            type: 'string',
            format: 'date-time',
            nullable: true,
          },
          createdAt: {
            type: 'string',
            format: 'date-time',
          },
          updatedAt: {
            type: 'string',
            format: 'date-time',
          },
        },
      },
      Tokens: {
        type: 'object',
        properties: {
          accessToken: {
            type: 'string',
            example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          },
          refreshToken: {
            type: 'string',
            example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          user: {
            $ref: '#/components/schemas/User',
          },
          tokens: {
            $ref: '#/components/schemas/Tokens',
          },
        },
      },
      Restaurant: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          slug: { type: 'string' },
          description: { type: 'string', nullable: true },
          phone: { type: 'string' },
          email: { type: 'string', nullable: true },
          address: { type: 'string' },
          city: { type: 'string' },
          state: { type: 'string' },
          zipCode: { type: 'string' },
          isActive: { type: 'boolean' },
          defaultPickupTimeMin: { type: 'integer' },
          defaultDeliveryTimeMin: { type: 'integer' },
          aiGreetingMessage: { type: 'string', nullable: true },
          aiVoiceId: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      MenuCategory: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          restaurantId: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string', nullable: true },
          displayOrder: { type: 'integer' },
          isActive: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      MenuItem: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          categoryId: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string', nullable: true },
          basePrice: { type: 'number' },
          isAvailable: { type: 'boolean' },
          isPopular: { type: 'boolean' },
          displayOrder: { type: 'integer' },
          aliases: { type: 'array', items: { type: 'string' } },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      DeliveryZone: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          restaurantId: { type: 'string' },
          zipCode: { type: 'string' },
          isActive: { type: 'boolean' },
          deliveryFee: { type: 'number' },
          minOrderAmount: { type: 'number', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Customer: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          phone: { type: 'string', nullable: true },
          email: { type: 'string', nullable: true },
          name: { type: 'string', nullable: true },
          isGuest: { type: 'boolean' },
          lastOrderAt: { type: 'string', format: 'date-time', nullable: true },
          totalOrders: { type: 'integer' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      CustomerAddress: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          customerId: { type: 'string' },
          label: { type: 'string', nullable: true },
          addressLine1: { type: 'string' },
          addressLine2: { type: 'string', nullable: true },
          city: { type: 'string' },
          state: { type: 'string' },
          zipCode: { type: 'string' },
          isDefault: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Order: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          restaurantId: { type: 'string' },
          customerId: { type: 'string', nullable: true },
          orderNumber: { type: 'string' },
          orderType: { type: 'string', enum: ['PICKUP', 'DELIVERY'] },
          status: {
            type: 'string',
            enum: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'COMPLETED', 'CANCELLED'],
          },
          subtotal: { type: 'number' },
          deliveryFee: { type: 'number' },
          tax: { type: 'number' },
          total: { type: 'number' },
          estimatedPickupTime: { type: 'string', format: 'date-time', nullable: true },
          estimatedDeliveryTime: { type: 'string', format: 'date-time', nullable: true },
          specialInstructions: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Conversation: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          orderId: { type: 'string' },
          conversationId: { type: 'string', nullable: true },
          duration: { type: 'integer', nullable: true },
          userAgent: { type: 'string', nullable: true },
          ipAddress: { type: 'string', nullable: true },
          startedAt: { type: 'string', format: 'date-time' },
          endedAt: { type: 'string', format: 'date-time', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      ConversationMessage: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          conversationId: { type: 'string' },
          role: { type: 'string', enum: ['AI', 'USER', 'SYSTEM'] },
          content: { type: 'string' },
          timestamp: { type: 'string', format: 'date-time' },
          audioUrl: { type: 'string', nullable: true },
          audioDuration: { type: 'integer', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      VoiceSessionInit: {
        type: 'object',
        properties: {
          sessionToken: {
            type: 'string',
            description: 'Token to use when connecting to WebSocket',
          },
          websocketUrl: {
            type: 'string',
            description: 'Full WebSocket URL to connect to',
          },
          orderId: {
            type: 'string',
            description: 'ID of the created order',
          },
          conversationId: {
            type: 'string',
            description: 'ID of the created conversation',
          },
          orderNumber: {
            type: 'string',
            description: 'Human-readable order number',
          },
          expiresAt: {
            type: 'string',
            format: 'date-time',
            description: 'When the session token expires',
          },
        },
      },
    },
  },
  tags: [
    {
      name: 'Authentication',
      description: 'User authentication and authorization endpoints',
    },
    {
      name: 'Users',
      description: 'User management endpoints (protected)',
    },
    {
      name: 'Restaurants',
      description: 'Restaurant management endpoints',
    },
    {
      name: 'Menu',
      description: 'Menu categories, items, and modifiers',
    },
    {
      name: 'Delivery Zones',
      description: 'Delivery zone management',
    },
    {
      name: 'Customers',
      description: 'Customer management endpoints',
    },
    {
      name: 'Orders',
      description: 'Order management endpoints',
    },
    {
      name: 'Conversations',
      description: 'AI conversation tracking',
    },
    {
      name: 'Health',
      description: 'Health check endpoints',
    },
    {
      name: 'Voice',
      description: 'Voice ordering WebSocket session management',
    },
  ],
};

const options = {
  definition: swaggerDefinition,
  apis: ['./src/modules/**/*.routes.ts', './src/modules/**/*.routes.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
