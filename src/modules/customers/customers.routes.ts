import { Router } from 'express';
import { CustomersController } from './customers.controller';
import { validate } from '../../core/middleware/validator';
import { authenticate } from '../../core/middleware/auth.middleware';
import { createCustomerSchema } from './dto/create-customer.dto';
import {
  createCustomerAddressSchema,
  customerIdParamSchema,
} from './dto/create-customer-address.dto';

const router = Router();
const controller = new CustomersController();

/**
 * @openapi
 * /v1/customers:
 *   post:
 *     tags:
 *       - Customers
 *     summary: Find or create customer
 *     description: Find an existing customer by phone/email or create a new one (public)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               phone:
 *                 type: string
 *                 example: "555-123-4567"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: customer@example.com
 *               name:
 *                 type: string
 *                 example: John Doe
 *             description: Either phone or email is required
 *     responses:
 *       200:
 *         description: Customer found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Customer'
 *                 message:
 *                   type: string
 *                   example: Customer found
 *       201:
 *         description: Customer created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Customer'
 *                 message:
 *                   type: string
 *                   example: Customer created successfully
 *       422:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/', validate(createCustomerSchema), controller.findOrCreate);

/**
 * @openapi
 * /v1/customers/{customerId}:
 *   get:
 *     tags:
 *       - Customers
 *     summary: Get customer by ID
 *     description: Get customer details including addresses (auth required)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: customerId
 *         required: true
 *         schema:
 *           type: string
 *         description: Customer ID
 *     responses:
 *       200:
 *         description: Customer retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/CustomerWithAddresses'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Customer not found
 */
router.get('/:customerId', authenticate, validate(customerIdParamSchema), controller.getById);

/**
 * @openapi
 * /v1/customers/{customerId}/addresses:
 *   post:
 *     tags:
 *       - Customers
 *     summary: Add customer address
 *     description: Add a new address for a customer (public)
 *     parameters:
 *       - in: path
 *         name: customerId
 *         required: true
 *         schema:
 *           type: string
 *         description: Customer ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - addressLine1
 *               - city
 *               - state
 *               - zipCode
 *             properties:
 *               label:
 *                 type: string
 *                 example: Home
 *               addressLine1:
 *                 type: string
 *                 example: 123 Main Street
 *               addressLine2:
 *                 type: string
 *                 example: Apt 4B
 *               city:
 *                 type: string
 *                 example: New York
 *               state:
 *                 type: string
 *                 example: NY
 *               zipCode:
 *                 type: string
 *                 example: "10001"
 *               isDefault:
 *                 type: boolean
 *                 default: false
 *     responses:
 *       201:
 *         description: Address added successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/CustomerAddress'
 *       404:
 *         description: Customer not found
 *       422:
 *         description: Validation error
 */
router.post(
  '/:customerId/addresses',
  validate(createCustomerAddressSchema),
  controller.addAddress
);

export default router;
