# AI-Powered Restaurant Ordering System - API Documentation

## Base URL
```
https://api.yourrestaurant.com/v1
```

## Authentication
Most endpoints require authentication using JWT Bearer tokens.

### Header Format
```
Authorization: Bearer <access_token>
```

---

## Table of Contents
1. [Authentication](#authentication-endpoints)
2. [Restaurant Management](#restaurant-management)
3. [Menu Management](#menu-management)
4. [Delivery Zones](#delivery-zones)
5. [Customer Management](#customer-management)
6. [Order Management](#order-management)
7. [Conversation Tracking](#conversation-tracking)

---

# Authentication Endpoints

## POST /auth/register
Register a new restaurant owner/manager account.

### Request Body
```json
{
  "email": "owner@restaurant.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe"
}
```

### Response - 201 Created
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "clx123abc",
      "email": "owner@restaurant.com",
      "firstName": "John",
      "lastName": "Doe",
      "isActive": true,
      "emailVerified": false,
      "createdAt": "2026-01-17T10:30:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "refresh_token_here"
  }
}
```

### Error Responses
- **400 Bad Request**: Invalid input or email already exists
- **500 Internal Server Error**: Server error

---

## POST /auth/login
Authenticate and receive access tokens.

### Request Body
```json
{
  "email": "owner@restaurant.com",
  "password": "SecurePass123!"
}
```

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "clx123abc",
      "email": "owner@restaurant.com",
      "firstName": "John",
      "lastName": "Doe",
      "lastLoginAt": "2026-01-17T10:35:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "refresh_token_here"
  }
}
```

### Error Responses
- **401 Unauthorized**: Invalid credentials
- **403 Forbidden**: Account is inactive

---

## POST /auth/refresh
Refresh access token using refresh token.

### Request Body
```json
{
  "refreshToken": "refresh_token_here"
}
```

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "accessToken": "new_access_token",
    "refreshToken": "new_refresh_token"
  }
}
```

### Error Responses
- **401 Unauthorized**: Invalid or expired refresh token

---

## POST /auth/logout
Invalidate refresh token and logout.

### Headers
```
Authorization: Bearer <access_token>
```

### Request Body
```json
{
  "refreshToken": "refresh_token_here"
}
```

### Response - 200 OK
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

## GET /auth/me
Get current authenticated user information.

**Auth Required**: Yes

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "id": "clx123abc",
    "email": "owner@restaurant.com",
    "firstName": "John",
    "lastName": "Doe",
    "isActive": true,
    "emailVerified": true,
    "lastLoginAt": "2026-01-17T10:35:00.000Z",
    "createdAt": "2026-01-15T08:00:00.000Z"
  }
}
```

---

# Restaurant Management

## POST /restaurants
Create a new restaurant.

**Auth Required**: Yes

### Request Body
```json
{
  "name": "Delicious Bites",
  "slug": "delicious-bites",
  "description": "Modern American cuisine with a twist",
  "phone": "+1-555-0123",
  "email": "contact@deliciousbites.com",
  "address": "123 Main Street",
  "city": "San Francisco",
  "state": "CA",
  "zipCode": "94102",
  "defaultPickupTimeMin": 25,
  "defaultDeliveryTimeMin": 45,
  "aiGreetingMessage": "Welcome to Delicious Bites! How can I help you today?",
  "aiVoiceId": "elevenlabs_voice_id_here"
}
```

### Response - 201 Created
```json
{
  "success": true,
  "data": {
    "id": "clx456def",
    "ownerId": "clx123abc",
    "name": "Delicious Bites",
    "slug": "delicious-bites",
    "description": "Modern American cuisine with a twist",
    "phone": "+1-555-0123",
    "email": "contact@deliciousbites.com",
    "address": "123 Main Street",
    "city": "San Francisco",
    "state": "CA",
    "zipCode": "94102",
    "isActive": true,
    "defaultPickupTimeMin": 25,
    "defaultDeliveryTimeMin": 45,
    "aiGreetingMessage": "Welcome to Delicious Bites! How can I help you today?",
    "aiVoiceId": "elevenlabs_voice_id_here",
    "createdAt": "2026-01-17T10:40:00.000Z",
    "updatedAt": "2026-01-17T10:40:00.000Z"
  }
}
```

### Error Responses
- **400 Bad Request**: Invalid input or slug already exists
- **401 Unauthorized**: Not authenticated
- **500 Internal Server Error**: Server error

---

## GET /restaurants
Get all restaurants owned by authenticated user.

**Auth Required**: Yes

### Query Parameters
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `isActive` (optional): Filter by active status (true/false)

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "restaurants": [
      {
        "id": "clx456def",
        "name": "Delicious Bites",
        "slug": "delicious-bites",
        "phone": "+1-555-0123",
        "city": "San Francisco",
        "state": "CA",
        "isActive": true,
        "createdAt": "2026-01-17T10:40:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1
    }
  }
}
```

---

## GET /restaurants/:restaurantId
Get restaurant details by ID.

**Auth Required**: Yes (must be owner)

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "id": "clx456def",
    "ownerId": "clx123abc",
    "name": "Delicious Bites",
    "slug": "delicious-bites",
    "description": "Modern American cuisine with a twist",
    "phone": "+1-555-0123",
    "email": "contact@deliciousbites.com",
    "address": "123 Main Street",
    "city": "San Francisco",
    "state": "CA",
    "zipCode": "94102",
    "isActive": true,
    "defaultPickupTimeMin": 25,
    "defaultDeliveryTimeMin": 45,
    "aiGreetingMessage": "Welcome to Delicious Bites!",
    "aiVoiceId": "elevenlabs_voice_id_here",
    "createdAt": "2026-01-17T10:40:00.000Z",
    "updatedAt": "2026-01-17T10:40:00.000Z"
  }
}
```

### Error Responses
- **404 Not Found**: Restaurant not found
- **403 Forbidden**: Not authorized to access this restaurant

---

## PATCH /restaurants/:restaurantId
Update restaurant details.

**Auth Required**: Yes (must be owner)

### Request Body (all fields optional)
```json
{
  "name": "Delicious Bites & More",
  "phone": "+1-555-0124",
  "isActive": true,
  "defaultPickupTimeMin": 30,
  "aiGreetingMessage": "Updated greeting message"
}
```

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "id": "clx456def",
    "name": "Delicious Bites & More",
    "phone": "+1-555-0124",
    "isActive": true,
    "defaultPickupTimeMin": 30,
    "updatedAt": "2026-01-17T11:00:00.000Z"
  }
}
```

---

## DELETE /restaurants/:restaurantId
Delete a restaurant (soft delete by setting isActive to false).

**Auth Required**: Yes (must be owner)

### Response - 200 OK
```json
{
  "success": true,
  "message": "Restaurant deleted successfully"
}
```

---

# Menu Management

## POST /restaurants/:restaurantId/categories
Create a menu category.

**Auth Required**: Yes (must be restaurant owner)

### Request Body
```json
{
  "name": "Appetizers",
  "description": "Start your meal right",
  "displayOrder": 1,
  "isActive": true
}
```

### Response - 201 Created
```json
{
  "success": true,
  "data": {
    "id": "clx789ghi",
    "restaurantId": "clx456def",
    "name": "Appetizers",
    "description": "Start your meal right",
    "displayOrder": 1,
    "isActive": true,
    "createdAt": "2026-01-17T11:05:00.000Z",
    "updatedAt": "2026-01-17T11:05:00.000Z"
  }
}
```

---

## GET /restaurants/:restaurantId/categories
Get all menu categories for a restaurant.

**Auth Required**: No (public endpoint)

### Query Parameters
- `includeInactive` (optional): Include inactive categories (default: false)

### Response - 200 OK
```json
{
  "success": true,
  "data": [
    {
      "id": "clx789ghi",
      "name": "Appetizers",
      "description": "Start your meal right",
      "displayOrder": 1,
      "isActive": true,
      "menuItems": []
    },
    {
      "id": "clx789ghj",
      "name": "Main Courses",
      "description": "Hearty entrees",
      "displayOrder": 2,
      "isActive": true,
      "menuItems": []
    }
  ]
}
```

---

## PATCH /restaurants/:restaurantId/categories/:categoryId
Update a menu category.

**Auth Required**: Yes (must be restaurant owner)

### Request Body
```json
{
  "name": "Starters & Appetizers",
  "displayOrder": 0
}
```

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "id": "clx789ghi",
    "name": "Starters & Appetizers",
    "displayOrder": 0,
    "updatedAt": "2026-01-17T11:10:00.000Z"
  }
}
```

---

## DELETE /restaurants/:restaurantId/categories/:categoryId
Delete a menu category.

**Auth Required**: Yes (must be restaurant owner)

### Response - 200 OK
```json
{
  "success": true,
  "message": "Category deleted successfully"
}
```

---

## POST /restaurants/:restaurantId/categories/:categoryId/items
Create a menu item.

**Auth Required**: Yes (must be restaurant owner)

### Request Body
```json
{
  "name": "Caesar Salad",
  "description": "Fresh romaine lettuce with parmesan and croutons",
  "basePrice": 12.99,
  "isAvailable": true,
  "isPopular": true,
  "displayOrder": 1,
  "aliases": ["caesar", "salad"]
}
```

### Response - 201 Created
```json
{
  "success": true,
  "data": {
    "id": "clx101jkl",
    "categoryId": "clx789ghi",
    "name": "Caesar Salad",
    "description": "Fresh romaine lettuce with parmesan and croutons",
    "basePrice": 12.99,
    "isAvailable": true,
    "isPopular": true,
    "displayOrder": 1,
    "aliases": ["caesar", "salad"],
    "createdAt": "2026-01-17T11:15:00.000Z",
    "updatedAt": "2026-01-17T11:15:00.000Z"
  }
}
```

---

## GET /restaurants/:restaurantId/items
Get all menu items for a restaurant.

**Auth Required**: No (public endpoint)

### Query Parameters
- `categoryId` (optional): Filter by category
- `isAvailable` (optional): Filter by availability
- `isPopular` (optional): Filter popular items

### Response - 200 OK
```json
{
  "success": true,
  "data": [
    {
      "id": "clx101jkl",
      "categoryId": "clx789ghi",
      "category": {
        "id": "clx789ghi",
        "name": "Appetizers"
      },
      "name": "Caesar Salad",
      "description": "Fresh romaine lettuce with parmesan and croutons",
      "basePrice": 12.99,
      "isAvailable": true,
      "isPopular": true,
      "displayOrder": 1,
      "aliases": ["caesar", "salad"],
      "modifierGroups": []
    }
  ]
}
```

---

## PATCH /restaurants/:restaurantId/items/:itemId
Update a menu item.

**Auth Required**: Yes (must be restaurant owner)

### Request Body
```json
{
  "basePrice": 13.99,
  "isAvailable": false
}
```

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "id": "clx101jkl",
    "basePrice": 13.99,
    "isAvailable": false,
    "updatedAt": "2026-01-17T11:20:00.000Z"
  }
}
```

---

## DELETE /restaurants/:restaurantId/items/:itemId
Delete a menu item.

**Auth Required**: Yes (must be restaurant owner)

### Response - 200 OK
```json
{
  "success": true,
  "message": "Menu item deleted successfully"
}
```

---

## POST /restaurants/:restaurantId/items/:itemId/modifier-groups
Create a modifier group for a menu item.

**Auth Required**: Yes (must be restaurant owner)

### Request Body
```json
{
  "name": "Size",
  "type": "SINGLE_SELECT",
  "isRequired": true,
  "displayOrder": 1,
  "modifiers": [
    {
      "name": "Small",
      "priceModifier": 0.00,
      "isDefault": true,
      "displayOrder": 1
    },
    {
      "name": "Large",
      "priceModifier": 3.00,
      "isDefault": false,
      "displayOrder": 2
    }
  ]
}
```

### Response - 201 Created
```json
{
  "success": true,
  "data": {
    "id": "clx202mno",
    "menuItemId": "clx101jkl",
    "name": "Size",
    "type": "SINGLE_SELECT",
    "isRequired": true,
    "displayOrder": 1,
    "modifiers": [
      {
        "id": "clx303pqr",
        "name": "Small",
        "priceModifier": 0.00,
        "isDefault": true,
        "displayOrder": 1
      },
      {
        "id": "clx303pqs",
        "name": "Large",
        "priceModifier": 3.00,
        "isDefault": false,
        "displayOrder": 2
      }
    ],
    "createdAt": "2026-01-17T11:25:00.000Z"
  }
}
```

---

## GET /restaurants/:restaurantId/items/:itemId/modifier-groups
Get all modifier groups for a menu item.

**Auth Required**: No (public endpoint)

### Response - 200 OK
```json
{
  "success": true,
  "data": [
    {
      "id": "clx202mno",
      "name": "Size",
      "type": "SINGLE_SELECT",
      "isRequired": true,
      "displayOrder": 1,
      "modifiers": [
        {
          "id": "clx303pqr",
          "name": "Small",
          "priceModifier": 0.00,
          "isDefault": true,
          "displayOrder": 1
        },
        {
          "id": "clx303pqs",
          "name": "Large",
          "priceModifier": 3.00,
          "isDefault": false,
          "displayOrder": 2
        }
      ]
    }
  ]
}
```

---

# Delivery Zones

## POST /restaurants/:restaurantId/delivery-zones
Add a delivery zone.

**Auth Required**: Yes (must be restaurant owner)

### Request Body
```json
{
  "zipCode": "94102",
  "isActive": true,
  "deliveryFee": 5.99,
  "minOrderAmount": 15.00
}
```

### Response - 201 Created
```json
{
  "success": true,
  "data": {
    "id": "clx404stu",
    "restaurantId": "clx456def",
    "zipCode": "94102",
    "isActive": true,
    "deliveryFee": 5.99,
    "minOrderAmount": 15.00,
    "createdAt": "2026-01-17T11:30:00.000Z",
    "updatedAt": "2026-01-17T11:30:00.000Z"
  }
}
```

---

## GET /restaurants/:restaurantId/delivery-zones
Get all delivery zones for a restaurant.

**Auth Required**: Yes (must be restaurant owner)

### Response - 200 OK
```json
{
  "success": true,
  "data": [
    {
      "id": "clx404stu",
      "zipCode": "94102",
      "isActive": true,
      "deliveryFee": 5.99,
      "minOrderAmount": 15.00,
      "createdAt": "2026-01-17T11:30:00.000Z"
    }
  ]
}
```

---

## POST /restaurants/:restaurantId/delivery-zones/check
Check if delivery is available for a ZIP code (public endpoint).

**Auth Required**: No

### Request Body
```json
{
  "zipCode": "94102"
}
```

### Response - 200 OK (Available)
```json
{
  "success": true,
  "data": {
    "available": true,
    "zipCode": "94102",
    "deliveryFee": 5.99,
    "minOrderAmount": 15.00
  }
}
```

### Response - 200 OK (Not Available)
```json
{
  "success": true,
  "data": {
    "available": false,
    "zipCode": "99999"
  }
}
```

---

## DELETE /restaurants/:restaurantId/delivery-zones/:zoneId
Delete a delivery zone.

**Auth Required**: Yes (must be restaurant owner)

### Response - 200 OK
```json
{
  "success": true,
  "message": "Delivery zone deleted successfully"
}
```

---

# Customer Management

## POST /customers
Create or find a customer (used during order placement).

**Auth Required**: No (public endpoint)

### Request Body
```json
{
  "phone": "+1-555-9876",
  "email": "customer@example.com",
  "name": "Jane Smith"
}
```

### Response - 201 Created or 200 OK
```json
{
  "success": true,
  "data": {
    "id": "clx505vwx",
    "phone": "+1-555-9876",
    "email": "customer@example.com",
    "name": "Jane Smith",
    "isGuest": true,
    "totalOrders": 0,
    "createdAt": "2026-01-17T11:35:00.000Z"
  }
}
```

---

## GET /customers/:customerId
Get customer details.

**Auth Required**: Yes (restaurant owner can view their customers)

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "id": "clx505vwx",
    "phone": "+1-555-9876",
    "email": "customer@example.com",
    "name": "Jane Smith",
    "isGuest": true,
    "lastOrderAt": "2026-01-17T12:00:00.000Z",
    "totalOrders": 3,
    "addresses": [
      {
        "id": "clx606yza",
        "label": "Home",
        "addressLine1": "456 Oak Avenue",
        "city": "San Francisco",
        "state": "CA",
        "zipCode": "94102",
        "isDefault": true
      }
    ],
    "createdAt": "2026-01-17T11:35:00.000Z"
  }
}
```

---

## POST /customers/:customerId/addresses
Add a customer address.

**Auth Required**: No (can be called during order for returning customers)

### Request Body
```json
{
  "label": "Home",
  "addressLine1": "456 Oak Avenue",
  "addressLine2": "Apt 5B",
  "city": "San Francisco",
  "state": "CA",
  "zipCode": "94102",
  "isDefault": true
}
```

### Response - 201 Created
```json
{
  "success": true,
  "data": {
    "id": "clx606yza",
    "customerId": "clx505vwx",
    "label": "Home",
    "addressLine1": "456 Oak Avenue",
    "addressLine2": "Apt 5B",
    "city": "San Francisco",
    "state": "CA",
    "zipCode": "94102",
    "isDefault": true,
    "createdAt": "2026-01-17T11:40:00.000Z"
  }
}
```

---

# Order Management

## POST /restaurants/:restaurantId/orders
Create a new order (called by AI voice system).

**Auth Required**: No (public endpoint)

### Request Body
```json
{
  "customerId": "clx505vwx",
  "orderType": "DELIVERY",
  "deliveryZipCode": "94102",
  "deliveryAddress": "456 Oak Avenue, Apt 5B",
  "items": [
    {
      "menuItemId": "clx101jkl",
      "quantity": 2,
      "specialInstructions": "No croutons",
      "modifiers": [
        {
          "modifierId": "clx303pqs"
        }
      ]
    }
  ],
  "specialInstructions": "Please ring doorbell twice"
}
```

### Response - 201 Created
```json
{
  "success": true,
  "data": {
    "id": "clx707bcd",
    "restaurantId": "clx456def",
    "customerId": "clx505vwx",
    "orderNumber": "ORD-1001",
    "orderType": "DELIVERY",
    "status": "PENDING",
    "deliveryZipCode": "94102",
    "deliveryAddress": "456 Oak Avenue, Apt 5B",
    "subtotal": 31.98,
    "deliveryFee": 5.99,
    "tax": 3.04,
    "total": 41.01,
    "estimatedDeliveryTime": "2026-01-17T12:45:00.000Z",
    "specialInstructions": "Please ring doorbell twice",
    "items": [
      {
        "id": "clx808efg",
        "menuItemId": "clx101jkl",
        "menuItem": {
          "name": "Caesar Salad",
          "description": "Fresh romaine lettuce"
        },
        "quantity": 2,
        "unitPrice": 15.99,
        "totalPrice": 31.98,
        "specialInstructions": "No croutons",
        "modifiers": [
          {
            "modifier": {
              "name": "Large"
            },
            "priceModifier": 3.00
          }
        ]
      }
    ],
    "createdAt": "2026-01-17T12:00:00.000Z"
  }
}
```

---

## GET /restaurants/:restaurantId/orders
Get all orders for a restaurant.

**Auth Required**: Yes (must be restaurant owner)

### Query Parameters
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)
- `status` (optional): Filter by order status
- `orderType` (optional): Filter by PICKUP or DELIVERY
- `startDate` (optional): Filter orders from date (ISO 8601)
- `endDate` (optional): Filter orders to date (ISO 8601)

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "orders": [
      {
        "id": "clx707bcd",
        "orderNumber": "ORD-1001",
        "orderType": "DELIVERY",
        "status": "PENDING",
        "customer": {
          "name": "Jane Smith",
          "phone": "+1-555-9876"
        },
        "total": 41.01,
        "createdAt": "2026-01-17T12:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 1,
      "totalPages": 1
    }
  }
}
```

---

## GET /orders/:orderId
Get order details by ID (public endpoint for customer to check their order).

**Auth Required**: No

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "id": "clx707bcd",
    "orderNumber": "ORD-1001",
    "orderType": "DELIVERY",
    "status": "PENDING",
    "deliveryZipCode": "94102",
    "deliveryAddress": "456 Oak Avenue, Apt 5B",
    "subtotal": 31.98,
    "deliveryFee": 5.99,
    "tax": 3.04,
    "total": 41.01,
    "estimatedDeliveryTime": "2026-01-17T12:45:00.000Z",
    "specialInstructions": "Please ring doorbell twice",
    "restaurant": {
      "name": "Delicious Bites",
      "phone": "+1-555-0123",
      "address": "123 Main Street, San Francisco, CA 94102"
    },
    "items": [
      {
        "menuItem": {
          "name": "Caesar Salad"
        },
        "quantity": 2,
        "unitPrice": 15.99,
        "totalPrice": 31.98,
        "specialInstructions": "No croutons",
        "modifiers": [
          {
            "modifier": {
              "name": "Large"
            },
            "priceModifier": 3.00
          }
        ]
      }
    ],
    "createdAt": "2026-01-17T12:00:00.000Z"
  }
}
```

---

## PATCH /orders/:orderId/status
Update order status.

**Auth Required**: Yes (must be restaurant owner)

### Request Body
```json
{
  "status": "CONFIRMED"
}
```

### Valid Status Transitions
- PENDING → CONFIRMED
- CONFIRMED → PREPARING
- PREPARING → READY (for pickup)
- PREPARING → OUT_FOR_DELIVERY (for delivery)
- OUT_FOR_DELIVERY → COMPLETED
- READY → COMPLETED
- Any status → CANCELLED

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "id": "clx707bcd",
    "orderNumber": "ORD-1001",
    "status": "CONFIRMED",
    "updatedAt": "2026-01-17T12:05:00.000Z"
  }
}
```

---

# Conversation Tracking

## POST /conversations
Create a conversation log (called when AI conversation starts).

**Auth Required**: No (public endpoint)

### Request Body
```json
{
  "orderId": "clx707bcd",
  "conversationId": "elevenlabs_conv_id",
  "userAgent": "Mozilla/5.0...",
  "ipAddress": "192.168.1.1"
}
```

### Response - 201 Created
```json
{
  "success": true,
  "data": {
    "id": "clx909hij",
    "orderId": "clx707bcd",
    "conversationId": "elevenlabs_conv_id",
    "startedAt": "2026-01-17T12:00:00.000Z",
    "createdAt": "2026-01-17T12:00:00.000Z"
  }
}
```

---

## POST /conversations/:conversationId/messages
Add a message to the conversation transcript.

**Auth Required**: No (public endpoint)

### Request Body
```json
{
  "role": "USER",
  "content": "I'd like to order a large Caesar salad",
  "timestamp": "2026-01-17T12:00:05.000Z",
  "audioUrl": "https://audio-storage.com/abc123.mp3",
  "audioDuration": 2500
}
```

### Response - 201 Created
```json
{
  "success": true,
  "data": {
    "id": "clx010klm",
    "conversationId": "clx909hij",
    "role": "USER",
    "content": "I'd like to order a large Caesar salad",
    "timestamp": "2026-01-17T12:00:05.000Z",
    "audioUrl": "https://audio-storage.com/abc123.mp3",
    "audioDuration": 2500,
    "createdAt": "2026-01-17T12:00:05.000Z"
  }
}
```

---

## PATCH /conversations/:conversationId/end
End a conversation and record duration.

**Auth Required**: No (public endpoint)

### Request Body
```json
{
  "endedAt": "2026-01-17T12:03:00.000Z",
  "duration": 180
}
```

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "id": "clx909hij",
    "orderId": "clx707bcd",
    "startedAt": "2026-01-17T12:00:00.000Z",
    "endedAt": "2026-01-17T12:03:00.000Z",
    "duration": 180,
    "updatedAt": "2026-01-17T12:03:00.000Z"
  }
}
```

---

## GET /conversations/:conversationId
Get conversation details with full transcript.

**Auth Required**: Yes (restaurant owner can view conversations for their orders)

### Response - 200 OK
```json
{
  "success": true,
  "data": {
    "id": "clx909hij",
    "orderId": "clx707bcd",
    "conversationId": "elevenlabs_conv_id",
    "duration": 180,
    "startedAt": "2026-01-17T12:00:00.000Z",
    "endedAt": "2026-01-17T12:03:00.000Z",
    "transcript": [
      {
        "id": "clx010klm",
        "role": "AI",
        "content": "Hi! Welcome to Delicious Bites. Will this be for pickup or delivery?",
        "timestamp": "2026-01-17T12:00:00.000Z"
      },
      {
        "id": "clx010kln",
        "role": "USER",
        "content": "Delivery please",
        "timestamp": "2026-01-17T12:00:03.000Z"
      },
      {
        "id": "clx010klo",
        "role": "AI",
        "content": "Great! What's your ZIP code?",
        "timestamp": "2026-01-17T12:00:04.000Z"
      }
    ],
    "order": {
      "orderNumber": "ORD-1001",
      "status": "PENDING",
      "total": 41.01
    }
  }
}
```

---

# Common Error Responses

## 400 Bad Request
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  }
}
```

## 401 Unauthorized
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Authentication required"
  }
}
```

## 403 Forbidden
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "You don't have permission to access this resource"
  }
}
```

## 404 Not Found
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Resource not found"
  }
}
```

## 500 Internal Server Error
```json
{
  "success": false,
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred",
    "requestId": "req_xyz789"
  }
}
```

---

# Rate Limiting

All endpoints are rate-limited to prevent abuse:

- **Authenticated endpoints**: 1000 requests per hour per user
- **Public endpoints**: 100 requests per hour per IP address

### Rate Limit Headers
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 995
X-RateLimit-Reset: 1705492800
```

### Rate Limit Exceeded Response
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please try again later.",
    "retryAfter": 3600
  }
}
```

---

# Webhook Events (Optional Future Enhancement)

Restaurants can register webhook URLs to receive real-time updates:

### Available Events
- `order.created`
- `order.confirmed`
- `order.preparing`
- `order.ready`
- `order.out_for_delivery`
- `order.completed`
- `order.cancelled`
- `conversation.started`
- `conversation.ended`

### Webhook Payload Example
```json
{
  "event": "order.created",
  "timestamp": "2026-01-17T12:00:00.000Z",
  "data": {
    "orderId": "clx707bcd",
    "orderNumber": "ORD-1001",
    "restaurantId": "clx456def",
    "orderType": "DELIVERY",
    "total": 41.01
  }
}
```

---

# WebSocket Events (Real-Time Updates)

Connect to WebSocket for real-time order and conversation updates.

### Connection
```javascript
const ws = new WebSocket('wss://api.yourrestaurant.com/v1/ws');

// Authenticate after connection
ws.send(JSON.stringify({
  type: 'auth',
  token: 'your_access_token'
}));
```

### Subscribe to Order Updates
```javascript
ws.send(JSON.stringify({
  type: 'subscribe',
  channel: 'orders',
  restaurantId: 'clx456def'
}));
```

### Receive Real-Time Updates
```javascript
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);

  // Example: Order status update
  {
    "type": "order.status_changed",
    "orderId": "clx707bcd",
    "status": "CONFIRMED",
    "timestamp": "2026-01-17T12:05:00.000Z"
  }

  // Example: New order received
  {
    "type": "order.created",
    "order": { /* full order object */ }
  }

  // Example: Conversation message (for live transcript)
  {
    "type": "conversation.message",
    "conversationId": "clx909hij",
    "message": {
      "role": "USER",
      "content": "I'd like a large pizza"
    }
  }
};
```

---

# Appendix: Enum Values

## OrderType
- `PICKUP`
- `DELIVERY`

## OrderStatus
- `PENDING`
- `CONFIRMED`
- `PREPARING`
- `READY`
- `OUT_FOR_DELIVERY`
- `COMPLETED`
- `CANCELLED`

## ModifierType
- `SINGLE_SELECT` - Only one option can be selected (e.g., size)
- `MULTI_SELECT` - Multiple options can be selected (e.g., toppings)

## MessageRole
- `AI` - Message from the AI assistant
- `USER` - Message from the customer
- `SYSTEM` - System-generated message

---

**Version**: 1.0.0  
**Last Updated**: January 17, 2026  
**Support**: api-support@yourrestaurant.com
