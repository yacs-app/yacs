import type { IMessage, IParentMessage } from "../message/message.interface";
import type { IUser } from "../user/types";

export interface IConversation {
  _id: string;
  isGroup: boolean;
  isPublic: boolean;
  name?: string;
  code?: string;
  userId?: string;
  isFetched?: boolean;
  isFetching?: boolean;
  messages: IMessage[];
  user?: IUser;
  typing: string | false;
  createdAt: Date;
  updatedAt: Date;
  reply?: IParentMessage;
  unreads: string[];
}

export interface IConversationState {
  isLoading: boolean;
  isFetched: boolean;
  active?: string;
  data: IConversation[];
}
