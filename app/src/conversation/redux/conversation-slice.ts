import { createSlice, type Draft, type PayloadAction } from "@reduxjs/toolkit";
import { conversations } from "src/app/app.service";
import type { IConversation, IConversationState } from "../types";
import { messageActions } from "src/message/redux/message-slice";
import { fetchConversationThunk } from "./thunk";
import type { IMessage } from "src/message/message-types";
import { truncate } from "src/helpers/string";

interface IndexedConversation extends IConversation {
  index: number;
}

interface ConversationActivity {
  messages: Pick<IMessage, "createdAt">[];
  updatedAt: Date;
}

function activityTime(conversation: ConversationActivity) {
  return new Date(conversation.messages[0]?.createdAt ?? conversation.updatedAt).getTime();
}

// Performance optimization: Create lookup objects for O(1) operations
interface OptimizedConversationState extends IConversationState {
  // Object for O(1) conversation lookups by ID
  conversationMap: Record<string, number>; // id -> array index
  // Object for O(1) user lookups
  userMap: Record<string, string[]>; // userId -> conversationIds[]
}

const initialState: OptimizedConversationState = {
  isLoading: true,
  isFetched: false,
  data: conversations,
  conversationMap: Object.fromEntries(conversations.map((conv, index) => [conv._id, index])),
  userMap: {},
};

// Helper functions for object map maintenance (compatible with WritableDraft)
type ConversationDraft = Draft<OptimizedConversationState>;

function rebuildConversationMap(state: ConversationDraft) {
  state.conversationMap = {};
  state.data.forEach((conv, index) => {
    state.conversationMap[conv._id] = index;
  });
}

function updateConversationMap(state: ConversationDraft, id: string, index: number) {
  state.conversationMap[id] = index;
}

function removeFromConversationMap(state: ConversationDraft, id: string) {
  delete state.conversationMap[id];
}

// Fast conversation lookup by ID (O(1) instead of O(n))
function findConversationIndex(state: ConversationDraft, id: string): number {
  return state.conversationMap[id] ?? -1;
}

function moveConversationToTop(state: ConversationDraft, index: number) {
  if (index === 0) return; // Already at top

  const conversation = state.data[index];
  // Use efficient array manipulation
  state.data.splice(index, 1);
  state.data.unshift(conversation);

  // Update all affected indices in map
  rebuildConversationMap(state);
}

function withDefaults(conversation: AtLeast<IConversation, "_id">): IConversation {
  return { ...conversation, messages: conversation.messages ?? [], unreads: conversation.unreads ?? [] } as IConversation;
}

export const conversationSlice = createSlice({
  name: "conversation",
  initialState,
  reducers: {
    set(state, action: PayloadAction<Partial<IConversationState>>) {
      Object.assign(state, action.payload);
    },

    prepend(state, action: PayloadAction<IConversation[]>) {
      // Optimized: Use object for O(1) lookup instead of O(n) some()
      const newConversations = action.payload.filter((newConv) => !(newConv._id in state.conversationMap));

      if (newConversations.length > 0) {
        state.data = [...newConversations, ...state.data];
        rebuildConversationMap(state);
      }
    },

    add(state, action: PayloadAction<IConversation>) {
      // Optimized: Use Map for O(1) lookup
      const existingIndex = findConversationIndex(state, action.payload._id);
      if (existingIndex === -1) {
        state.data.unshift(withDefaults(action.payload));
        updateConversationMap(state, action.payload._id, 0);
        // Shift all other indices in map
        rebuildConversationMap(state);
      }
    },

    addOrUpdate(state, action: PayloadAction<AtLeast<IConversation, "_id">>) {
      // Optimized: Use Map for O(1) lookup
      const existingIndex = findConversationIndex(state, action.payload._id);
      if (existingIndex !== -1) {
        Object.assign(state.data[existingIndex], action.payload);
      } else {
        state.data.unshift(withDefaults(action.payload));
        rebuildConversationMap(state);
      }
    },

    remove(state, action: PayloadAction<AtLeast<IConversation, "_id">>) {
      // Optimized: Direct index removal instead of filter
      const index = findConversationIndex(state, action.payload._id);
      if (index !== -1) {
        state.data.splice(index, 1);
        removeFromConversationMap(state, action.payload._id);
        rebuildConversationMap(state); // Rebuild to fix indices
      }
    },

    update(state, action: PayloadAction<Partial<IndexedConversation>>) {
      const { payload } = action;
      // Optimized: Use provided index or fast lookup
      const index = payload.index ?? findConversationIndex(state, payload._id!);
      if (index === -1) {
        console.warn("Invalid Conversation ID for update:", payload._id);
        return; // Graceful degradation instead of throwing
      }
      Object.assign(state.data[index], action.payload);
    },

    updateUser(state, action: PayloadAction<Partial<IConversation["user"]>>) {
      // Optimized: Could use userMap here, but forEach is acceptable for this operation
      // since it's not frequently called and user updates are rare
      state.data.forEach((conversation) => {
        if (conversation.user && conversation.user._id === action.payload!._id) {
          Object.assign(conversation.user, action.payload);
        }
      });
    },

    refreshAll(state, action: PayloadAction<IConversation[]>) {
      const existing = new Map(state.data.map((conversation) => [conversation._id, conversation]));
      state.data = action.payload.map((server) => {
        const local = existing.get(server._id);
        if (!local) {
          return server;
        }
        const localMessages = server.isGroup ? {} : { messages: local.messages, unreads: local.unreads };
        return {
          ...server,
          ...localMessages,
          typing: local.typing,
          reply: local.reply,
          isFetched: local.isFetched,
          isFetching: local.isFetching,
        };
      });
      state.data.sort((a, b) => activityTime(b) - activityTime(a));
      rebuildConversationMap(state);
    },

    sortByActivity(state) {
      state.data.sort((a, b) => activityTime(b) - activityTime(a));
      rebuildConversationMap(state);
    },

    addReply(state, action: PayloadAction<IMessage>) {
      const message = action.payload;
      // Optimized: Use fast lookup and add safety check
      const index = findConversationIndex(state, message.conversationId!);
      if (index !== -1) {
        const conversation = state.data[index];
        conversation.reply = {
          _id: message._id!,
          text: truncate(message.text, 180),
        };
      }
    },
  },

  extraReducers(builder) {
    builder.addCase(messageActions.add, (state, action) => {
      const isUnread = action.payload.isRead === false;
      const { conversationId } = action.payload;
      // Optimized: Use fast lookup
      const index = findConversationIndex(state, conversationId);
      if (index === -1) {
        return;
      }
      const conversation = state.data[index];
      if (isUnread) {
        conversation.unreads.push(action.payload._id!);
      }
      conversation.messages = [action.payload];
      conversation.typing = false;
      // Optimized: Use helper function for moving to top
      moveConversationToTop(state, index);
    });

    builder.addCase(fetchConversationThunk.pending, (state, action) => {
      // Optimized: Use fast lookup with safety check
      const index = findConversationIndex(state, action.meta.arg);
      if (index !== -1) {
        state.data[index].isFetching = true;
      }
    });

    builder.addCase(fetchConversationThunk.fulfilled, (state, action) => {
      // Optimized: Use fast lookup with safety check
      const index = findConversationIndex(state, action.meta.arg);
      if (index === -1) {
        return;
      }
      const { messages, unreads, ...details } = action.payload;
      const local = action.payload.isGroup ? { messages, unreads } : {};
      Object.assign(state.data[index], { ...details, ...local, isFetching: false, isFetched: true });
    });

    builder.addCase(fetchConversationThunk.rejected, (state, action) => {
      const index = findConversationIndex(state, action.meta.arg);
      if (index !== -1) {
        state.data[index].isFetching = false;
      }
    });
  },
});

export const { reducer: conversationReducer } = conversationSlice;
export const conversationActions = conversationSlice.actions;
