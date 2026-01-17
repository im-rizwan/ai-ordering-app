# Backend Architecture & Coding Manual (COMPLETE EDITION)

**Version:** 1.1.0 | **Architecture:** Feature-Based Modular Monolith | **Stack:** Node.js 20 + Express + TypeScript + Prisma + PostgreSQL

***

## Document Purpose

This is the **single source of truth** for architectural decisions and development practices. All code must conform to these rules. No exceptions without documented approval.

***

# 1. System Overview

**What it is:** Production-grade REST API backend organized as a feature-based modular monolith. Single codebase, single deployment, clear module boundaries.

**Why this architecture:**
- Developer velocity over premature complexity
- Simple debugging (no distributed systems)
- Clear code organization (easy to navigate)
- Can scale to 500K+ users before needing microservices

**Current capacity:** 10M+ API requests/month, 5-15 person team

***

# 2. Core Architectural Principles

## 2.1 The Golden Rules

1. **Separation of Concerns** - Each file has one job
2. **Module Isolation** - Features are independent, communicate through types only
3. **Explicit Dependencies** - No magic, no hidden behavior
4. **Fail Fast** - Validate at entry (environment vars at startup, requests at route)
5. **Type Safety** - No `any`, no `@ts-ignore`
6. **Production-First** - Every line written for production
7. **Documentation-First** - Every API endpoint has Swagger docs

## 2.2 Dependency Rules (CRITICAL)

```
✅ ALLOWED:
modules/auth → core/*
modules/users → core/*
modules/users → modules/auth/types/* (types only)

❌ FORBIDDEN:
core/* → modules/*
modules/auth → modules/users (any layer)
```

**Core Rule:** Core depends on nothing. Modules depend on core and types from other modules.

## 2.3 Non-Negotiable Invariants

1. Database access only through Prisma
2. Authentication only via JWT middleware
3. Errors via `AppError` subclasses only
4. Validation at route entry (Zod schemas)
5. Secrets in environment variables
6. Logging to stdout/stderr (no files)
7. Non-root Docker user
8. Health checks < 3s response
9. API versioning via URL (`/api/v1/`)
10. Module isolation enforced via ESLint
11. **Every endpoint documented with Swagger**
12. **All responses follow standard format**

***

# 3. Folder Structure

```
src/
├── core/              # Shared infrastructure (no business logic)
│   ├── config/        # Environment validation, Swagger config
│   ├── database/      # Prisma client, connection management
│   ├── middleware/    # Auth, validation, error handling
│   ├── errors/        # Error classes
│   ├── types/         # TypeScript augmentations
│   └── utils/         # Logger, response helpers, common schemas
├── modules/           # Feature modules (business logic)
│   ├── auth/          # Authentication
│   ├── users/         # User management
│   └── health/        # Health checks
├── api/               # API versioning
│   ├── v1/            # Version 1 routes
│   └── router.ts      # Main router
├── app.ts             # Express setup
└── server.ts          # HTTP server lifecycle
```

## 3.1 What Goes Where

| Folder | Contains | Does NOT Contain |
|--------|----------|------------------|
| `core/config/` | Environment validation, config objects | Business logic, queries |
| `core/database/` | Prisma client, connection logic | Actual queries |
| `core/middleware/` | Cross-cutting middleware | Business logic, module-specific logic |
| `core/errors/` | Error classes, status mappings | Business logic |
| `core/utils/` | Pure functions, logging, validation | Business logic, database access |
| `modules/*/` | Feature-specific logic | Shared utilities, other module imports |

***

# 4. Feature Module Anatomy

```
modules/feature/
├── types/
│   └── feature.types.ts    # TypeScript types (no runtime code)
├── dto/
│   └── *.dto.ts            # Zod validation schemas
├── feature.repository.ts   # Database queries (Prisma only)
├── feature.service.ts      # Business logic
├── feature.controller.ts   # HTTP request/response
└── feature.routes.ts       # Route definitions + middleware + SWAGGER DOCS
```

## 4.1 Layer Responsibilities

| Layer | Responsibility | Can Import | Cannot Import |
|-------|---------------|------------|---------------|
| **Types** | Type definitions | Nothing | Anything |
| **DTOs** | Input validation (Zod) | Types, common schemas | Services, repositories |
| **Repository** | Database queries | Prisma, types | Services, controllers |
| **Service** | Business logic | Repository, errors, types | Controllers, req/res |
| **Controller** | HTTP handling | Service, DTOs, utils | Repository, Prisma |
| **Routes** | Route definitions + **Swagger docs** | Controller, middleware | Services, repositories |

## 4.2 Data Flow

```
HTTP Request → Route → Middleware (validation, auth) → Controller 
→ Service (business logic) → Repository (database) 
→ Response back up the chain
```

**Rule:** Each layer calls only the layer below. No skipping.

***

# 5. API Documentation Standards (Swagger/OpenAPI)

## 5.1 Swagger Configuration

**Location:** `src/core/config/swagger.config.ts`

```typescript
import swaggerJsdoc from 'swagger-jsdoc';
import { config } from './env.config';

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Track-Yr-Life Backend API',
    version: '1.0.0',
    description: 'Production-grade REST API with JWT authentication',
    contact: {
      name: 'API Support',
      email: 'support@trackyrlife.com',
    },
  },
  servers: [
    {
      url: config.isDevelopment 
        ? `http://localhost:${config.port}/api`
        : 'https://api.trackyrlife.com/api',
      description: config.isDevelopment ? 'Development server' : 'Production server',
    },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT token',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'NOT_FOUND' },
              message: { type: 'string', example: 'Resource not found' },
            },
          },
        },
      },
      ValidationError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string', example: 'Validation failed' },
              details: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    field: { type: 'string' },
                    message: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
    responses: {
      Unauthorized: {
        description: 'Unauthorized - Invalid or missing token',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
            example: {
              success: false,
              error: {
                code: 'UNAUTHORIZED',
                message: 'Invalid or expired token',
              },
            },
          },
        },
      },
      Forbidden: {
        description: 'Forbidden - Insufficient permissions',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
          },
        },
      },
      NotFound: {
        description: 'Not Found - Resource does not exist',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
          },
        },
      },
      ValidationError: {
        description: 'Validation Error - Invalid input',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ValidationError' },
          },
        },
      },
      InternalServerError: {
        description: 'Internal Server Error',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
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
      description: 'User management endpoints',
    },
    {
      name: 'Health',
      description: 'System health check endpoints',
    },
  ],
};

const options = {
  definition: swaggerDefinition,
  apis: ['./src/modules/*/**.routes.ts'], // Path to route files with JSDoc
};

export const swaggerSpec = swaggerJsdoc(options);
```

## 5.2 Swagger Documentation Rules

### MUST Document

1. **Every endpoint** - No undocumented routes
2. **Request body schema** - For POST, PATCH, PUT
3. **Path parameters** - For routes with `:id`, `:slug`, etc.
4. **Query parameters** - For filtering, pagination, search
5. **Response schema** - For 200, 201 responses
6. **Error responses** - At minimum: 400, 401, 404, 500
7. **Authentication** - If endpoint requires auth
8. **Examples** - Request and response examples

### Documentation Template (COPY EXACTLY)

```typescript
/**
 * @openapi
 * /v1/resource:
 *   post:
 *     tags:
 *       - ResourceName
 *     summary: Brief description of what this endpoint does
 *     description: Detailed explanation if needed (optional)
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - field1
 *               - field2
 *             properties:
 *               field1:
 *                 type: string
 *                 description: Description of field1
 *                 example: "example value"
 *               field2:
 *                 type: number
 *                 description: Description of field2
 *                 example: 42
 *               optionalField:
 *                 type: boolean
 *                 description: Description of optional field
 *                 example: true
 *     responses:
 *       201:
 *         description: Resource created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       example: "clxxx123"
 *                     field1:
 *                       type: string
 *                       example: "value"
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                 message:
 *                   type: string
 *                   example: "Resource created successfully"
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post('/', authenticate, validate(createSchema), controller.create);
```

## 5.3 Complete Route File Example with Swagger

```typescript
// src/modules/posts/posts.routes.ts

import { Router } from 'express';
import { PostsController } from './posts.controller';
import { validate } from '../../core/middleware/validator';
import { authenticate } from '../../core/middleware/auth.middleware';
import { createPostSchema, updatePostSchema } from './dto/create-post.dto';

const router = Router();
const controller = new PostsController();

/**
 * @openapi
 * /v1/posts:
 *   post:
 *     tags:
 *       - Posts
 *     summary: Create a new blog post
 *     description: Creates a new post for the authenticated user
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - content
 *             properties:
 *               title:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 200
 *                 description: Post title
 *                 example: "My First Blog Post"
 *               content:
 *                 type: string
 *                 minLength: 1
 *                 description: Post content in markdown
 *                 example: "This is my first blog post content..."
 *               published:
 *                 type: boolean
 *                 description: Whether the post is published
 *                 default: false
 *                 example: false
 *     responses:
 *       201:
 *         description: Post created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       example: "clxxx123"
 *                     title:
 *                       type: string
 *                       example: "My First Blog Post"
 *                     content:
 *                       type: string
 *                     published:
 *                       type: boolean
 *                       example: false
 *                     authorId:
 *                       type: string
 *                       example: "clyyy456"
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *                 message:
 *                   type: string
 *                   example: "Post created successfully"
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.post('/', authenticate, validate(createPostSchema), controller.createPost);

/**
 * @openapi
 * /v1/posts:
 *   get:
 *     tags:
 *       - Posts
 *     summary: Get all published posts
 *     description: Returns a paginated list of all published blog posts
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for title/content
 *     responses:
 *       200:
 *         description: Posts retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     posts:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           title:
 *                             type: string
 *                           content:
 *                             type: string
 *                           published:
 *                             type: boolean
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                     total:
 *                       type: integer
 *                       example: 50
 *                     page:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 10
 *                     totalPages:
 *                       type: integer
 *                       example: 5
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/', controller.getAllPosts);

/**
 * @openapi
 * /v1/posts/{id}:
 *   get:
 *     tags:
 *       - Posts
 *     summary: Get a post by ID
 *     description: Returns a single post by its ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID
 *         example: "clxxx123"
 *     responses:
 *       200:
 *         description: Post retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     title:
 *                       type: string
 *                     content:
 *                       type: string
 *                     published:
 *                       type: boolean
 *                     author:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         email:
 *                           type: string
 *                         firstName:
 *                           type: string
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/:id', controller.getPost);

/**
 * @openapi
 * /v1/posts/{id}:
 *   patch:
 *     tags:
 *       - Posts
 *     summary: Update a post
 *     description: Updates an existing post (author only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 maxLength: 200
 *               content:
 *                 type: string
 *               published:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Post updated successfully
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.patch('/:id', authenticate, validate(updatePostSchema), controller.updatePost);

/**
 * @openapi
 * /v1/posts/{id}:
 *   delete:
 *     tags:
 *       - Posts
 *     summary: Delete a post
 *     description: Deletes a post (author only)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID
 *     responses:
 *       200:
 *         description: Post deleted successfully
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.delete('/:id', authenticate, controller.deletePost);

export default router;
```

## 5.4 Adding New Tags

When creating a new module, add its tag to `swagger.config.ts`:

```typescript
tags: [
  // ... existing tags
  {
    name: 'Posts',
    description: 'Blog post management endpoints',
  },
]
```

***

# 6. API Response Format Standards

## 6.1 Success Responses

**ALL success responses MUST follow this format:**

```typescript
{
  "success": true,
  "data": { /* entity or array or null */ },
  "message": "Optional success message"
}
```

### Single Resource (200 OK)

```json
{
  "success": true,
  "data": {
    "id": "clxxx123",
    "email": "user@example.com",
    "firstName": "John",
    "createdAt": "2026-01-17T10:00:00.000Z"
  }
}
```

### Resource Created (201 Created)

```json
{
  "success": true,
  "data": {
    "id": "clxxx123",
    "title": "New Post"
  },
  "message": "Post created successfully"
}
```

### List/Collection (200 OK)

```json
{
  "success": true,
  "data": {
    "items": [...],
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10
  }
}
```

### Deletion (200 OK)

```json
{
  "success": true,
  "data": null,
  "message": "Resource deleted successfully"
}
```

## 6.2 Error Responses

**ALL error responses MUST follow this format:**

```typescript
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message"
  }
}
```

### Examples

**400 Bad Request:**
```json
{
  "success": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "Invalid request parameters"
  }
}
```

**401 Unauthorized:**
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid or expired token"
  }
}
```

**404 Not Found:**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "User not found"
  }
}
```

**422 Validation Error (with details):**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      },
      {
        "field": "password",
        "message": "Password must be at least 8 characters"
      }
    ]
  }
}
```

## 6.3 Response Helper Functions

**Location:** `src/core/utils/response.ts`

```typescript
import { Response } from 'express';

export const sendSuccess = (
  res: Response,
  data: any,
  message?: string
): void => {
  res.status(200).json({
    success: true,
    data,
    ...(message && { message }),
  });
};

export const sendCreated = (
  res: Response,
  data: any,
  message?: string
): void => {
  res.status(201).json({
    success: true,
    data,
    message: message || 'Resource created successfully',
  });
};

export const sendNoContent = (res: Response): void => {
  res.status(204).send();
};
```

**ALWAYS use these helpers in controllers. NEVER manually construct responses.**

***

# 7. Prisma Schema Conventions

## 7.1 Required Conventions

```prisma
model Entity {
  // 1. Primary key (ALWAYS first field)
  id String @id @default(cuid())
  
  // 2. Business fields (alphabetical order)
  email     String   @unique
  firstName String?  @map("first_name")
  isActive  Boolean  @default(true) @map("is_active")
  lastName  String?  @map("last_name")
  
  // 3. Foreign keys
  authorId String @map("author_id")
  
  // 4. Relations
  author Author @relation(fields: [authorId], references: [id], onDelete: Cascade)
  posts  Post[]
  
  // 5. Timestamps (ALWAYS last)
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")
  
  // 6. Table mapping (snake_case)
  @@map("entities")
  
  // 7. Indexes (after mapping)
  @@index([email])
  @@index([authorId])
  @@index([isActive])
}
```

## 7.2 Naming Rules

| Item | Convention | Example |
|------|-----------|---------|
| Model name | PascalCase (singular) | `User`, `Post`, `OrderItem` |
| Field name | camelCase | `firstName`, `isActive` |
| Database column | snake_case (via `@map`) | `first_name`, `is_active` |
| Database table | snake_case plural (via `@@map`) | `users`, `posts`, `order_items` |
| Enum | PascalCase | `OrderStatus`, `UserRole` |
| Enum values | SCREAMING_SNAKE_CASE | `PENDING`, `CONFIRMED` |

## 7.3 Field Type Guidelines

```prisma
// IDs - ALWAYS cuid()
id String @id @default(cuid())

// Booleans - ALWAYS have default
isActive Boolean @default(true)

// Timestamps - ALWAYS include both
createdAt DateTime @default(now()) @map("created_at")
updatedAt DateTime @updatedAt @map("updated_at")

// Optional timestamps
deletedAt DateTime? @map("deleted_at")
lastLoginAt DateTime? @map("last_login_at")

// Decimals for money
price Decimal @db.Decimal(10, 2)

// Text for long content
content String @db.Text

// JSON for flexible data
metadata Json?
```

## 7.4 Relation Best Practices

```prisma
// One-to-Many
model User {
  id    String @id @default(cuid())
  posts Post[]
  @@map("users")
}

model Post {
  id       String @id @default(cuid())
  authorId String @map("author_id")
  author   User   @relation(fields: [authorId], references: [id], onDelete: Cascade)
  
  @@map("posts")
  @@index([authorId])
}

// Many-to-Many (explicit join table)
model Post {
  id   String @id @default(cuid())
  tags PostTag[]
  @@map("posts")
}

model Tag {
  id    String @id @default(cuid())
  posts PostTag[]
  @@map("tags")
}

model PostTag {
  postId String @map("post_id")
  tagId  String @map("tag_id")
  
  post Post @relation(fields: [postId], references: [id], onDelete: Cascade)
  tag  Tag  @relation(fields: [tagId], references: [id], onDelete: Cascade)
  
  @@id([postId, tagId])
  @@map("post_tags")
}
```

***

# 8. Pagination Standards

## 8.1 Query Parameters

**ALWAYS accept these parameters:**
- `page` (integer, min: 1, default: 1)
- `limit` (integer, min: 1, max: 100, default: 10)

## 8.2 Repository Implementation

```typescript
// In repository
async findAll(skip = 0, take = 10, filters?: Filters): Promise<Entity[]> {
  return prisma.entity.findMany({
    where: filters,
    skip,
    take,
    orderBy: { createdAt: 'desc' },
  });
}

async count(filters?: Filters): Promise<number> {
  return prisma.entity.count({ where: filters });
}
```

## 8.3 Service Implementation

```typescript
// In service
async getAllEntities(
  page = 1,
  limit = 10,
  filters?: Filters
): Promise<PaginatedResponse<Entity>> {
  const skip = (page - 1) * limit;
  
  const [items, total] = await Promise.all([
    this.repository.findAll(skip, limit, filters),
    this.repository.count(filters),
  ]);
  
  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}
```

## 8.4 Controller Implementation

```typescript
// In controller
getAllEntities = asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 100);
  
  const result = await this.service.getAllEntities(page, limit);
  sendSuccess(res, result);
});
```

***

# 9. Coding Standards

## 9.1 Naming Conventions

- **Files:** `kebab-case.ts` (e.g., `users.service.ts`)
- **Classes:** `PascalCase` with suffix (e.g., `UsersService`)
- **Functions:** `camelCase`, verb-first (e.g., `createUser`)
- **Constants:** `SCREAMING_SNAKE_CASE` (e.g., `MAX_RETRIES`)

## 9.2 TypeScript Rules

**MUST:**
- Explicit return types on all functions
- Explicit parameter types
- Strict mode enabled
- No `any` (ESLint error)
- No `@ts-ignore`

**Example:**
```typescript
// ✅ GOOD
async function getUser(id: string): Promise<User | null> { ... }

// ❌ BAD
async function getUser(id) { ... }  // No types, no return type
```

## 9.3 Error Handling

**Always throw `AppError` subclasses:**
```typescript
// ✅ GOOD
if (!user) throw new NotFoundError('User not found');

// ❌ BAD
if (!user) throw new Error('User not found');
if (!user) return null;  // Silent failure
```

**Available errors:** `BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `ValidationError`, `InternalServerError`

## 9.4 Logging

**Use structured logging:**
```typescript
// ✅ GOOD
logger.info('User created', { userId, email });

// ❌ BAD
console.log('User created: ' + email);
```

**Never log:** Passwords, JWT tokens, credit cards, API keys

***

# 10. Cross-Cutting Concerns

## 10.1 Authentication (JWT)

- **Token generation:** `auth.service.ts`
- **Token verification:** `auth.middleware.ts`
- **Usage:** `router.get('/protected', authenticate, controller.method)`

**Security:**
- Access tokens: 15min expiration
- Refresh tokens: 7d, stored in database
- bcrypt for passwords (cost factor 12)
- JWT_SECRET 32+ characters

## 10.2 Validation

- **Location:** DTOs (`dto/*.dto.ts`)
- **Tool:** Zod schemas
- **Pattern:** `validate(schema)` middleware on routes
- **Never skip validation**

## 10.3 Error Handling

- **Global handler:** `core/middleware/error-handler.ts`
- **Format:** `{ success: false, error: { code, message } }`
- **Stack traces:** Development only

## 10.4 Database (Prisma)

- **All queries through repositories**
- **Connection pooling:** Use Neon's pooled connection
- **Keep-alive:** 4-minute ping for serverless databases
- **Migrations:** `npx prisma migrate dev` (local), `npx prisma migrate deploy` (production)

***

# 11. Testing Standards

## 11.1 Manual Testing Checklist

For each new endpoint:

1. **Success case** - Valid input, expected output
2. **Validation errors** - Invalid input fields
3. **Authentication** - Missing/invalid/expired token (if protected)
4. **Authorization** - Wrong user trying to access resource
5. **Not found** - Non-existent ID
6. **Edge cases** - Empty strings, nulls, extreme values

## 11.2 Testing with curl

```bash
# Save token
TOKEN="your_jwt_token"

# Test success (POST)
curl -X POST http://localhost:3000/api/v1/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Test","content":"Content"}'

# Test validation error
curl -X POST http://localhost:3000/api/v1/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":""}' # Empty title

# Test unauthorized
curl -X POST http://localhost:3000/api/v1/posts \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","content":"Content"}' # No token

# Test not found
curl http://localhost:3000/api/v1/posts/invalid_id \
  -H "Authorization: Bearer $TOKEN"
```

## 11.3 Using Swagger UI for Testing

1. Navigate to `http://localhost:3000/api-docs`
2. Click "Authorize" button
3. Enter JWT token (without "Bearer " prefix)
4. Click "Authorize"
5. Try endpoints directly from UI
6. Verify request/response match documentation

***

# 12. Production Readiness

## 12.1 Security Checklist

- [x] Helmet security headers
- [x] Rate limiting (100/15min global, 5/15min auth)
- [x] CORS configured
- [x] Input validation (Zod)
- [x] Password hashing (bcrypt)
- [x] JWT security
- [x] SQL injection prevention (Prisma)
- [x] Non-root Docker user
- [x] Trust proxy enabled (for Render/AWS)

## 12.2 Docker Best Practices

- Multi-stage build (builder + production)
- Alpine Linux base
- Non-root user (`nodejs:nodejs`)
- Health checks configured
- .dockerignore optimized
- Image size: ~150-200MB

## 12.3 Environment Variables

**Required:** `NODE_ENV`, `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`

**Optional:** `DIRECT_URL`, `CORS_ORIGIN`, `LOG_LEVEL`, `ENABLE_SWAGGER`

**Validation:** All validated at startup via Zod (fails fast if invalid)

***

# 13. Adding a New Feature (Step-by-Step)

## 13.1 Complete Checklist

1. **Update schema:** `prisma/schema.prisma`
2. **Create migration:** `npx prisma migrate dev --name add_feature`
3. **Create module folder:** `mkdir -p src/modules/feature/{types,dto}`
4. **Create files:**
   - `types/feature.types.ts` (TypeScript types)
   - `dto/*.dto.ts` (Zod schemas)
   - `feature.repository.ts` (database queries)
   - `feature.service.ts` (business logic)
   - `feature.controller.ts` (HTTP handlers)
   - `feature.routes.ts` (route definitions + **Swagger docs**)
5. **Wire routes:** Add to `api/v1/index.ts`
6. **Add Swagger tag:** Update `core/config/swagger.config.ts`
7. **Test manually:** curl + Swagger UI
8. **Verify:** `npm run lint && npm run build`
9. **Document:** Update README if needed
10. **Commit:** `git commit -m "feat: Add feature module"`

***

# 14. AI Development Rules

When using AI coding assistants (Claude Code, Copilot, etc.):

## 14.1 MUST Follow

1. **Respect module boundaries** - No cross-module service imports
2. **Use existing patterns** - Match established file structure exactly
3. **Validate all inputs** - Every endpoint needs Zod schema
4. **Type everything** - No `any`, explicit return types
5. **Follow naming conventions** - kebab-case files, PascalCase classes
6. **Use error classes** - Only `AppError` subclasses
7. **Wrap async handlers** - Always use `asyncHandler`
8. **Keep layers pure** - Business logic only in services
9. **Document with Swagger** - Every endpoint has OpenAPI comments
10. **Use response helpers** - `sendSuccess`, `sendCreated`

## 14.2 MUST NOT Do

1. Put business logic in controllers
2. Access Prisma outside repositories
3. Import services from other modules
4. Hardcode secrets or config
5. Use `console.log` (use `logger`)
6. Skip validation middleware
7. Create new architectural patterns
8. Violate dependency rules
9. Skip Swagger documentation
10. Manually construct responses (use helpers)

## 14.3 Decision Tree: Where Does This Code Go?

```
Is it database access? → Repository
Is it business logic? → Service
Is it HTTP handling? → Controller
Is it request validation? → DTO
Is it API documentation? → Routes (JSDoc)
Is it shared utility? → core/utils
Is it cross-module? → Extract to core
Is it types only? → types/ folder
```

***

# 15. Final Rules Summary

## 15.1 Non-Negotiables

1. All database access through Prisma repositories
2. All errors are `AppError` subclasses
3. All inputs validated with Zod at route entry
4. All secrets in environment variables
5. All async handlers wrapped in `asyncHandler`
6. Module isolation maintained (no cross-service imports)
7. TypeScript strict mode, no `any`
8. Logging to stdout/stderr only
9. Docker runs as non-root user
10. Production mindset always
11. **Every endpoint has Swagger documentation**
12. **All responses use standard format**
13. **All database fields use snake_case via @map**
14. **All endpoints use response helpers**

## 15.2 Common Anti-Patterns to Avoid

❌ Business logic in controllers  
❌ Prisma queries in services  
❌ Silent failures (returning `null` on errors)  
❌ Skipping validation  
❌ Cross-module service dependencies  
❌ Hardcoded configuration  
❌ Using `console.log`  
❌ Throwing generic `Error`  
❌ Accessing `process.env` directly  
❌ File logging in containers  
❌ **Undocumented endpoints (no Swagger)**  
❌ **Non-standard response formats**  
❌ **Missing pagination on list endpoints**  

***

## Appendix: Quick Reference

**Start development:** `npm run dev`  
**Build:** `npm run build`  
**Lint:** `npm run lint`  
**Migrate:** `npx prisma migrate dev --name description`  
**Deploy migration:** `npx prisma migrate deploy`  
**Generate client:** `npx prisma generate`  
**Docker build:** `docker build -t app .`  
**Docker run:** `docker run -p 3000:3000 --env-file .env app`

**Health check:** `GET /health`  
**API docs:** `GET /api-docs`  
**Metrics:** `GET /metrics`

***

**This manual is the law. Follow it religiously. Every line of code must conform to these standards.**