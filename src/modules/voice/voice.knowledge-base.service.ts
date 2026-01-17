import { config } from '../../core/config/env.config';
import { logger } from '../../core/utils/logger';
import { prisma } from '../../core/database/prisma.client';

const ELEVENLABS_API_BASE = 'https://api.elevenlabs.io/v1/convai/knowledge-base';

interface KnowledgeBaseDocument {
  id: string;
  name: string;
  type?: string;
}

interface MenuItemForKB {
  id: string;
  name: string;
  description: string | null;
  basePrice: number;
  aliases: string[];
  isPopular: boolean;
  modifierGroups: Array<{
    name: string;
    type: string;
    isRequired: boolean;
    modifiers: Array<{
      name: string;
      priceModifier: number;
      isDefault: boolean;
    }>;
  }>;
}

interface MenuCategoryForKB {
  name: string;
  description: string | null;
  items: MenuItemForKB[];
}

interface RestaurantMenuData {
  restaurantName: string;
  description: string | null;
  address: string;
  city: string;
  state: string;
  phone: string;
  pickupTimeMin: number;
  deliveryTimeMin: number;
  deliveryZones: Array<{
    zipCode: string;
    deliveryFee: number;
    minOrderAmount: number | null;
  }>;
  categories: MenuCategoryForKB[];
}

export class VoiceKnowledgeBaseService {
  /**
   * Creates or updates the knowledge base document for a restaurant
   */
  async syncRestaurantKnowledgeBase(restaurantId: string): Promise<string> {
    const restaurant = await this.getRestaurantMenuData(restaurantId);
    if (!restaurant) {
      throw new Error(`Restaurant ${restaurantId} not found`);
    }

    // Generate the knowledge base text document
    const kbText = this.generateKnowledgeBaseText(restaurant);

    // Get the existing knowledge base ID
    const existingKbId = await this.getRestaurantKnowledgeBaseId(restaurantId);

    let documentId: string;

    if (existingKbId) {
      // Update existing document - ElevenLabs doesn't support updating text content
      // So we need to delete and recreate
      await this.deleteKnowledgeBaseDocument(existingKbId);
      documentId = await this.createKnowledgeBaseDocument(
        kbText,
        `${restaurant.restaurantName} - Menu`
      );
    } else {
      // Create new document
      documentId = await this.createKnowledgeBaseDocument(
        kbText,
        `${restaurant.restaurantName} - Menu`
      );
    }

    // Update restaurant with new KB ID
    await prisma.restaurant.update({
      where: { id: restaurantId },
      data: {
        aiKnowledgeBaseId: documentId,
        aiKnowledgeBaseUpdatedAt: new Date(),
      },
    });

    logger.info('Knowledge base synced for restaurant', {
      restaurantId,
      documentId,
      restaurantName: restaurant.restaurantName,
    });

    return documentId;
  }

  /**
   * Deletes the knowledge base document for a restaurant
   */
  async deleteRestaurantKnowledgeBase(restaurantId: string): Promise<void> {
    const kbId = await this.getRestaurantKnowledgeBaseId(restaurantId);
    if (kbId) {
      await this.deleteKnowledgeBaseDocument(kbId);
      await prisma.restaurant.update({
        where: { id: restaurantId },
        data: {
          aiKnowledgeBaseId: null,
          aiKnowledgeBaseUpdatedAt: null,
        },
      });
      logger.info('Knowledge base deleted for restaurant', { restaurantId });
    }
  }

  /**
   * Gets the knowledge base document content for use in conversation context
   */
  async getKnowledgeBaseContent(restaurantId: string): Promise<string | null> {
    const restaurant = await this.getRestaurantMenuData(restaurantId);
    if (!restaurant) return null;
    return this.generateKnowledgeBaseText(restaurant);
  }

  /**
   * Fetches complete menu data for a restaurant
   */
  private async getRestaurantMenuData(restaurantId: string): Promise<RestaurantMenuData | null> {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: {
        menuCategories: {
          where: { isActive: true },
          orderBy: { displayOrder: 'asc' },
          include: {
            menuItems: {
              where: { isAvailable: true },
              orderBy: { displayOrder: 'asc' },
              include: {
                modifierGroups: {
                  orderBy: { displayOrder: 'asc' },
                  include: {
                    modifiers: {
                      orderBy: { displayOrder: 'asc' },
                    },
                  },
                },
              },
            },
          },
        },
        deliveryZones: {
          where: { isActive: true },
        },
      },
    });

    if (!restaurant) return null;

    return {
      restaurantName: restaurant.name,
      description: restaurant.description,
      address: restaurant.address,
      city: restaurant.city,
      state: restaurant.state,
      phone: restaurant.phone,
      pickupTimeMin: restaurant.defaultPickupTimeMin,
      deliveryTimeMin: restaurant.defaultDeliveryTimeMin,
      deliveryZones: restaurant.deliveryZones.map((z) => ({
        zipCode: z.zipCode,
        deliveryFee: Number(z.deliveryFee),
        minOrderAmount: z.minOrderAmount ? Number(z.minOrderAmount) : null,
      })),
      categories: restaurant.menuCategories.map((cat) => ({
        name: cat.name,
        description: cat.description,
        items: cat.menuItems.map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          basePrice: Number(item.basePrice),
          aliases: item.aliases,
          isPopular: item.isPopular,
          modifierGroups: item.modifierGroups.map((group) => ({
            name: group.name,
            type: group.type,
            isRequired: group.isRequired,
            modifiers: group.modifiers.map((mod) => ({
              name: mod.name,
              priceModifier: Number(mod.priceModifier),
              isDefault: mod.isDefault,
            })),
          })),
        })),
      })),
    };
  }

  /**
   * Generates a well-structured text document for the knowledge base
   * This format is optimized for RAG retrieval and natural language understanding
   */
  private generateKnowledgeBaseText(data: RestaurantMenuData): string {
    const sections: string[] = [];

    // Restaurant Overview
    sections.push(`# ${data.restaurantName} - Complete Menu Guide\n`);

    if (data.description) {
      sections.push(`## About Us\n${data.description}\n`);
    }

    sections.push(`## Restaurant Information
- Location: ${data.address}, ${data.city}, ${data.state}
- Phone: ${data.phone}
- Pickup Time: Orders are typically ready in ${data.pickupTimeMin} minutes
- Delivery Time: Delivery orders typically take ${data.deliveryTimeMin} minutes\n`);

    // Delivery Information
    if (data.deliveryZones.length > 0) {
      sections.push(`## Delivery Information
We deliver to the following ZIP codes:\n`);

      for (const zone of data.deliveryZones) {
        let zoneInfo = `- ZIP Code ${zone.zipCode}: $${zone.deliveryFee.toFixed(2)} delivery fee`;
        if (zone.minOrderAmount) {
          zoneInfo += ` (minimum order: $${zone.minOrderAmount.toFixed(2)})`;
        }
        sections.push(zoneInfo);
      }
      sections.push('');
    } else {
      sections.push(`## Delivery Information
Currently, we only offer pickup orders.\n`);
    }

    // Menu Categories and Items
    sections.push(`## Our Menu\n`);

    for (const category of data.categories) {
      sections.push(`### ${category.name}`);
      if (category.description) {
        sections.push(`${category.description}`);
      }
      sections.push('');

      for (const item of category.items) {
        // Item name with popularity badge
        const popularBadge = item.isPopular ? ' ⭐ (Popular!)' : '';
        sections.push(`#### ${item.name}${popularBadge}`);
        sections.push(`**Price:** $${item.basePrice.toFixed(2)}`);

        if (item.description) {
          sections.push(`**Description:** ${item.description}`);
        }

        // Alternative names/aliases for voice recognition
        if (item.aliases.length > 0) {
          sections.push(`**Also known as:** ${item.aliases.join(', ')}`);
          sections.push(`*Customers may order this as: "${item.name}", ${item.aliases.map(a => `"${a}"`).join(', ')}*`);
        }

        // Modifiers/Customizations
        if (item.modifierGroups.length > 0) {
          sections.push(`**Customization Options:**`);

          for (const group of item.modifierGroups) {
            const required = group.isRequired ? ' (Required)' : ' (Optional)';
            const selectType = group.type === 'SINGLE_SELECT' ? 'Choose one' : 'Choose any';
            sections.push(`- *${group.name}*${required} - ${selectType}:`);

            for (const mod of group.modifiers) {
              const defaultMark = mod.isDefault ? ' [Default]' : '';
              const priceStr = mod.priceModifier > 0
                ? ` (+$${mod.priceModifier.toFixed(2)})`
                : mod.priceModifier < 0
                  ? ` (-$${Math.abs(mod.priceModifier).toFixed(2)})`
                  : '';
              sections.push(`  - ${mod.name}${priceStr}${defaultMark}`);
            }
          }
        }
        sections.push('');
      }
    }

    // Common Ordering Phrases Section
    sections.push(`## Common Ordering Phrases and Synonyms

This section helps understand common ways customers might refer to menu items:

### Size Variations
- "Large", "Big", "Grande" = Large size
- "Medium", "Regular", "Normal" = Medium size
- "Small", "Little", "Kid's" = Small size

### Common Food Abbreviations
- "BBQ", "Barbecue", "Bar-B-Q" = Barbecue
- "BLT" = Bacon, Lettuce, and Tomato
- "PB&J" = Peanut Butter and Jelly
- "Mac and Cheese", "Mac & Cheese", "Mac n Cheese" = Macaroni and Cheese
- "Fries" = French Fries
- "Soda", "Pop", "Soft Drink", "Coke" = Carbonated beverages
- "OJ" = Orange Juice
- "Veggies" = Vegetables
- "Avo" = Avocado
- "Parm", "Parmesan" = Parmesan cheese
- "Mozz" = Mozzarella

### Modifier Phrases
- "Extra", "More", "Double" = Add more of an ingredient
- "No", "Without", "Hold the", "Remove" = Remove an ingredient
- "On the side", "Separate" = Serve separately
- "Light", "Easy", "Little" = Less of an ingredient
- "Well done", "Crispy" = Cooked longer
- "Rare", "Medium", "Medium-well" = Cooking temperatures for meat

### Order Type Phrases
- "For here", "Dine in", "Eating here" = Dine-in order
- "To go", "Takeout", "Take away", "Carry out" = Pickup order
- "Delivery", "Deliver", "Bring it" = Delivery order
\n`);

    // Item ID Reference (for accurate tool calls)
    sections.push(`## Menu Item Reference (Internal Use)

This section provides exact item identifiers for accurate order processing:\n`);

    for (const category of data.categories) {
      for (const item of category.items) {
        sections.push(`- "${item.name}" → Item ID: ${item.id}`);
      }
    }
    sections.push('');

    return sections.join('\n');
  }

  /**
   * Gets the knowledge base ID for a restaurant
   */
  private async getRestaurantKnowledgeBaseId(restaurantId: string): Promise<string | null> {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: { aiKnowledgeBaseId: true },
    });
    return restaurant?.aiKnowledgeBaseId ?? null;
  }

  /**
   * Creates a knowledge base document via ElevenLabs API
   */
  private async createKnowledgeBaseDocument(text: string, name: string): Promise<string> {
    const response = await fetch(`${ELEVENLABS_API_BASE}/text`, {
      method: 'POST',
      headers: {
        'xi-api-key': config.elevenlabs.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text, name }),
    });

    if (!response.ok) {
      const error = await response.text();
      logger.error('Failed to create knowledge base document', { error, status: response.status });
      throw new Error(`Failed to create knowledge base document: ${error}`);
    }

    const data = (await response.json()) as KnowledgeBaseDocument;
    logger.info('Knowledge base document created', { id: data.id, name: data.name });
    return data.id;
  }

  /**
   * Deletes a knowledge base document via ElevenLabs API
   */
  private async deleteKnowledgeBaseDocument(documentId: string): Promise<void> {
    const response = await fetch(`${ELEVENLABS_API_BASE}/${documentId}?force=true`, {
      method: 'DELETE',
      headers: {
        'xi-api-key': config.elevenlabs.apiKey,
      },
    });

    if (!response.ok && response.status !== 404) {
      const error = await response.text();
      logger.error('Failed to delete knowledge base document', { documentId, error });
      throw new Error(`Failed to delete knowledge base document: ${error}`);
    }

    logger.info('Knowledge base document deleted', { documentId });
  }

  /**
   * Lists all knowledge base documents
   */
  async listKnowledgeBaseDocuments(): Promise<KnowledgeBaseDocument[]> {
    const response = await fetch(`${ELEVENLABS_API_BASE}?page_size=100&types=text`, {
      method: 'GET',
      headers: {
        'xi-api-key': config.elevenlabs.apiKey,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to list knowledge base documents: ${error}`);
    }

    const data = (await response.json()) as { documents: KnowledgeBaseDocument[] };
    return data.documents;
  }
}
