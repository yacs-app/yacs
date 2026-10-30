import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { messageActions } from "./message-slice";
import { removeMessages } from "./message-thunk";

export interface SelectionState {
  conversationId?: string;
  ids: Record<string, true>;
}

interface ToggleSelectionPayload {
  conversationId: string;
  id: string;
}

interface SelectAllPayload {
  conversationId: string;
  ids: string[];
}

interface SelectionRoot {
  selection: SelectionState;
}

const initialState: SelectionState = { ids: {} };

function forget(state: SelectionState, conversationId: string, ids: Iterable<string>) {
  if (state.conversationId !== conversationId) {
    return;
  }
  for (const id of ids) {
    delete state.ids[id];
  }
}

export const selectionSlice = createSlice({
  name: "selection",
  initialState,
  reducers: {
    toggle(state, action: PayloadAction<ToggleSelectionPayload>) {
      const { conversationId, id } = action.payload;
      if (state.conversationId !== conversationId) {
        state.conversationId = conversationId;
        state.ids = {};
      }
      if (state.ids[id]) {
        delete state.ids[id];
      } else {
        state.ids[id] = true;
      }
    },
    selectAll(state, action: PayloadAction<SelectAllPayload>) {
      state.conversationId = action.payload.conversationId;
      state.ids = Object.fromEntries(action.payload.ids.map((id) => [id, true] as const));
    },
    clear(state) {
      state.conversationId = undefined;
      state.ids = {};
    },
  },
  extraReducers(builder) {
    builder.addCase(messageActions.remove, (state, action) => {
      forget(state, action.payload.conversationId, action.payload.messages);
    });
    builder.addCase(removeMessages.fulfilled, (state, action) => {
      forget(state, action.meta.arg.conversationId, action.meta.arg.ids);
    });
  },
});

export const selectionActions = selectionSlice.actions;

const selectSelectionIds = (state: SelectionRoot) => state.selection.ids;

export const selectSelectedIds = createSelector([selectSelectionIds], (ids) => Object.keys(ids));

export const selectSelectionCount = (state: SelectionRoot) => selectSelectedIds(state).length;

export const selectHasSelection = (state: SelectionRoot) => selectSelectedIds(state).length > 0;

export const selectIsSelected = (state: SelectionRoot, id?: string) => Boolean(id && state.selection.ids[id]);
