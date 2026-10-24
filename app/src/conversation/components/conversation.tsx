import React, { useState, useMemo } from "react";
import { type IConversation } from "../types";
import { toThumb, getUserColor } from "../../helpers/name";
import { useDispatch } from "src/store/hooks";
import { useScreen } from "src/hooks";
import componentLoader from "../../components/component-loader";
import { Wait, Menu, MenuItem, IconButton, Avatar, Time, LongPress } from "src/ui";
import { MoreHoriz as MoreIcon } from "src/ui/icons";
import Launcher from "./launcher";
import { List as VirtualList, type RowComponentProps } from "react-window";
import { useConfirm } from "../../components/dialog";
import { useActiveConversationId } from "../conversation-hooks";
import { useNavigate } from "react-router";
import classnames from "classnames";
import { conversationActions } from "../redux/conversation-slice";

const HomePage = componentLoader(() => import("./home"));

const ROW_HEIGHT = 76;

interface IConversationUser {
  _id: string;
  name?: string;
  avatar?: string;
  isOnline?: boolean;
}

function getUser(conversation: IConversation): IConversationUser {
  if (conversation.isGroup) {
    return { _id: conversation._id, name: conversation.name, avatar: undefined };
  }
  if (conversation.user) {
    return conversation.user;
  }
  return {
    _id: "0000",
    name: "Not connected yet",
    isOnline: false,
  };
}

interface IConversationMenuProps {
  conversation: IConversation;
  anchor: HTMLElement | null;
  onClose: () => void;
}

function ConversationMenu({ conversation, anchor, onClose }: IConversationMenuProps) {
  const dispatch = useDispatch();
  const confirm = useConfirm();
  async function handleDelete() {
    onClose();
    const message = conversation.isGroup
      ? "Are you sure to leave the conversation?"
      : "Conversation will be deleted along with messages from both ends, are you sure ?";
    confirm(message, async () => {
      dispatch(conversationActions.remove(conversation));
    });
  }

  return (
    <Menu open={Boolean(anchor)} anchorEl={anchor} onClose={onClose}>
      <MenuItem onClick={handleDelete} className="!text-danger">
        {conversation.isGroup ? "Leave group" : "Delete conversation"}
      </MenuItem>
    </Menu>
  );
}

interface IConversationProps {
  style?: React.CSSProperties;
  index: number;
  conversation: IConversation;
}

function Conversation({ conversation, style }: IConversationProps) {
  const user = getUser(conversation);
  const color = getUserColor(user._id);
  const activeId = useActiveConversationId();
  const navigate = useNavigate();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const thumb = useMemo(() => toThumb(user), [user.name]);
  const lastMessage = conversation.messages[0];
  const unreads = conversation.unreads?.length ?? 0;
  const isActive = activeId === conversation._id;

  function openMenu(e: React.MouseEvent<HTMLElement>) {
    e.preventDefault();
    setMenuAnchor(e.currentTarget);
  }

  return (
    <div style={style} className="group relative px-2 py-0.5">
      <LongPress onLongPress={setMenuAnchor}>
        <div
          onClick={() => navigate(`/${conversation._id}`)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && navigate(`/${conversation._id}`)}
          aria-current={isActive ? "true" : undefined}
          className={classnames(
            "flex h-full cursor-pointer select-none items-center gap-3 rounded-2xl px-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary",
            isActive ? "bg-primary-soft/70" : "hover:bg-canvas",
          )}
        >
          <div className="relative shrink-0">
            <Avatar src={user.avatar} style={{ backgroundColor: color }} className="!size-12">
              {thumb}
            </Avatar>
            {user.isOnline && (
              <span
                className="absolute bottom-0 right-0 size-3.5 rounded-full border-2 border-surface bg-online"
                aria-label="online"
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-[15px] font-semibold text-ink">{user.name}</span>
              {lastMessage && (
                <Time
                  value={lastMessage.createdAt}
                  style={{
                    flexShrink: 0,
                    fontSize: 12,
                    fontWeight: unreads ? 700 : 500,
                    color: unreads ? "var(--color-primary)" : "var(--color-muted)",
                  }}
                />
              )}
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-2">
              {conversation.typing ? (
                <Wait style={{ color: "var(--color-primary)", fontSize: 13, fontWeight: 500 }}>{conversation.typing}</Wait>
              ) : (
                <span className={classnames("truncate text-[13px]", unreads ? "font-medium text-ink" : "text-muted")}>
                  {lastMessage?.text ?? "No messages yet"}
                </span>
              )}
              {unreads > 0 && (
                <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white">
                  {unreads > 99 ? "99+" : unreads}
                </span>
              )}
            </div>
          </div>
        </div>
      </LongPress>
      <IconButton
        size="small"
        aria-label="Conversation options"
        onClick={openMenu}
        className="!absolute right-4 top-1/2 -translate-y-1/2 !bg-surface opacity-0 shadow-sm transition-opacity group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:hidden"
      >
        <MoreIcon fontSize="small" />
      </IconButton>
      <ConversationMenu conversation={conversation} anchor={menuAnchor} onClose={() => setMenuAnchor(null)} />
    </div>
  );
}

interface IProps {
  conversations: IConversation[];
  onAdd: () => any;
  length: number;
}

interface IConversationRowProps {
  conversations: IConversation[];
}

function ConversationRow({ index, style, conversations }: RowComponentProps<IConversationRowProps>) {
  return <Conversation index={index} conversation={conversations[index]} style={style} />;
}

export function ConversationList({ conversations, length, onAdd }: IProps) {
  const isPhone = useScreen("mobile");
  if (length === 0) {
    if (!isPhone) {
      return <p className="px-6 py-10 text-center text-sm text-muted">No conversations yet.</p>;
    }
    return (
      <>
        <HomePage />
        <Launcher onNewChat={onAdd} />
      </>
    );
  }

  if (!conversations.length) {
    return <p className="px-6 py-10 text-center text-sm text-muted">No matches.</p>;
  }

  return (
    <div className="relative h-full">
      <VirtualList
        className="pb-24"
        style={{ height: "100%" }}
        rowCount={conversations.length}
        rowHeight={ROW_HEIGHT}
        rowProps={{ conversations }}
        rowComponent={ConversationRow}
      />
      {isPhone && <Launcher onNewChat={onAdd} />}
    </div>
  );
}
