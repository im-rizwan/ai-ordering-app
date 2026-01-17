// ElevenLabs Conversational AI WebSocket Message Types

export interface ElevenLabsConfig {
  agentId: string;
  apiKey: string;
  overrideConfig?: {
    agent?: {
      prompt?: {
        prompt: string;
      };
      firstMessage?: string;
    };
    tts?: {
      voiceId?: string;
    };
  };
}

// Messages FROM ElevenLabs
export type ElevenLabsServerMessage =
  | ConversationInitiatedMessage
  | AudioMessage
  | TranscriptMessage
  | InterruptionMessage
  | ToolCallMessage
  | ToolCallResultConfirmation
  | PongMessage
  | ErrorMessage
  | ConversationEndedMessage;

export interface ConversationInitiatedMessage {
  type: 'conversation_initiation_metadata';
  conversation_initiation_metadata_event: {
    conversation_id: string;
    agent_output_audio_format: string;
  };
}

export interface AudioMessage {
  type: 'audio';
  audio_event: {
    audio_base_64: string;
    sample_rate?: number;
  };
}

export interface TranscriptMessage {
  type: 'agent_response' | 'user_transcript';
  agent_response_event?: {
    agent_response: string;
  };
  user_transcription_event?: {
    user_transcript: string;
  };
}

export interface InterruptionMessage {
  type: 'interruption';
  interruption_event: {
    event_id: string;
  };
}

export interface ToolCallMessage {
  type: 'client_tool_call';
  client_tool_call: {
    tool_call_id: string;
    tool_name: string;
    parameters: Record<string, unknown>;
  };
}

export interface ToolCallResultConfirmation {
  type: 'tool_call_result_confirmation';
  tool_call_result_confirmation_event: {
    tool_call_id: string;
    result: string;
  };
}

export interface PongMessage {
  type: 'pong';
  pong_event: {
    event_id: number;
  };
}

export interface ErrorMessage {
  type: 'error';
  error: {
    message: string;
    code?: string;
  };
}

export interface ConversationEndedMessage {
  type: 'conversation_ended';
  conversation_ended_event: {
    reason: string;
  };
}

// Messages TO ElevenLabs
export interface AudioInputMessage {
  user_audio_chunk: string; // base64 encoded audio
}

export interface PingMessage {
  type: 'ping';
  ping_event: {
    event_id: number;
  };
}

export interface InterruptSignal {
  type: 'user_interruption';
}

export interface ToolCallResultMessage {
  type: 'client_tool_result';
  tool_call_id: string;
  result: string;
  is_error: boolean;
}

export interface ConversationInitMessage {
  type: 'conversation_initiation_client_data';
  conversation_initiation_client_data: {
    conversation_config_override?: {
      agent?: {
        prompt?: {
          prompt: string;
          knowledge_base?: Array<{
            type: 'file';
            id: string;
            name?: string;
          }>;
        };
        first_message?: string;
      };
      tts?: {
        voice_id?: string;
      };
    };
    custom_llm_extra_body?: Record<string, unknown>;
  };
}

// Tool definitions for ElevenLabs agent
export interface ToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, {
      type: string;
      description: string;
      enum?: string[];
    }>;
    required?: string[];
  };
}

export const VOICE_ORDER_TOOLS: ToolDefinition[] = [
  {
    name: 'add_item',
    description: 'Add an item to the order',
    parameters: {
      type: 'object',
      properties: {
        item_name: {
          type: 'string',
          description: 'Name of the menu item to add',
        },
        quantity: {
          type: 'number',
          description: 'Number of items to add',
        },
        modifiers: {
          type: 'string',
          description: 'Comma-separated list of modifiers (e.g., "large, extra cheese")',
        },
        special_instructions: {
          type: 'string',
          description: 'Special instructions for the item',
        },
      },
      required: ['item_name', 'quantity'],
    },
  },
  {
    name: 'remove_item',
    description: 'Remove an item from the order',
    parameters: {
      type: 'object',
      properties: {
        item_name: {
          type: 'string',
          description: 'Name of the menu item to remove',
        },
        quantity: {
          type: 'number',
          description: 'Number of items to remove (default: all)',
        },
      },
      required: ['item_name'],
    },
  },
  {
    name: 'modify_item',
    description: 'Modify an existing item in the order',
    parameters: {
      type: 'object',
      properties: {
        item_name: {
          type: 'string',
          description: 'Name of the menu item to modify',
        },
        new_quantity: {
          type: 'number',
          description: 'New quantity for the item',
        },
        special_instructions: {
          type: 'string',
          description: 'Updated special instructions',
        },
      },
      required: ['item_name'],
    },
  },
  {
    name: 'set_order_type',
    description: 'Set whether the order is for pickup or delivery',
    parameters: {
      type: 'object',
      properties: {
        order_type: {
          type: 'string',
          description: 'Type of order',
          enum: ['PICKUP', 'DELIVERY'],
        },
      },
      required: ['order_type'],
    },
  },
  {
    name: 'check_delivery',
    description: 'Check if delivery is available for a ZIP code',
    parameters: {
      type: 'object',
      properties: {
        zip_code: {
          type: 'string',
          description: 'ZIP code to check for delivery availability',
        },
      },
      required: ['zip_code'],
    },
  },
  {
    name: 'set_delivery_address',
    description: 'Set the delivery address for the order',
    parameters: {
      type: 'object',
      properties: {
        address: {
          type: 'string',
          description: 'Full delivery address',
        },
        zip_code: {
          type: 'string',
          description: 'ZIP code for delivery',
        },
      },
      required: ['address', 'zip_code'],
    },
  },
  {
    name: 'get_order_summary',
    description: 'Get the current order summary including items and total',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'confirm_order',
    description: 'Confirm and finalize the order',
    parameters: {
      type: 'object',
      properties: {
        customer_name: {
          type: 'string',
          description: 'Name for the order',
        },
        customer_phone: {
          type: 'string',
          description: 'Phone number for order updates',
        },
      },
    },
  },
];
