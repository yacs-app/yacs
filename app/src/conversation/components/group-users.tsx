import { useMemo, useState, useEffect } from "react";

import { toThumb, getUserColor } from "../../helpers/name";
import { ListItemButton, Loading } from "src/components/ui";
import type { IConversation } from "../types";
import type { IUser } from "../../user/types";
import { useDispatch } from "src/store/hooks";
import {
  Avatar,
  List,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  Button,
  TextField,
  Checkbox,
  CircularProgress,
  DialogContent,
  DialogActions,
  Dialog,
  IconButton,
  ListItemAvatar,
} from "src/components/ui";
import { Add as AddIcon, Close as CloseIcon } from "src/components/icons";
import { MessageSchema, MessagesSchema } from "@yacs/dto/proto/message";
import { UsersSchema } from "@yacs/dto/proto/user";
import { request } from "src/helpers/request";
import { messageSchemaToMessage } from "src/conversation/schema-converter";
import { userSchemaToUser } from "src/user/schema-converter";
import { messageActions } from "src/message/redux/message-slice";

interface IUserSelectionProps {
  conversations: IConversation[];
  users: IUser[];
  onClose(): void;
  onAdd(users: string[]): Promise<void>;
}

function UserSelection(props: IUserSelectionProps) {
  const originalUsers = useMemo(() => {
    const users = new Map<string, IUser>();
    props.conversations.forEach((c) => {
      if (!c.isGroup && c.user && !props.users.find((u) => u._id === c.user!._id)) {
        users.set(c.user._id, c.user);
      }
    });
    return [...users.values()];
  }, [props.conversations.length]);

  const [isLoading, setLoading] = useState(false);
  const [users, setUsers] = useState(originalUsers);
  const [selected, setSelected] = useState<string[]>([]);
  function handleSearch(e: any) {
    setUsers(originalUsers.filter((user) => new RegExp(`${e.target.value}`, "i").test(user.name)));
  }

  function handleSelect(id: string) {
    if (selected.includes(id)) {
      setSelected(selected.filter((u) => u !== id));
    } else {
      setSelected([id, ...selected]);
    }
  }

  async function handleAdd() {
    if (!selected.length) {
      return;
    }
    setLoading(true);
    await props.onAdd(selected);
    setLoading(false);
    props.onClose();
  }

  return (
    <>
      <div className="MuiDialogTitle-root" style={{ padding: "0 20px", paddingTop: 15 }}>
        <TextField onChange={handleSearch} placeholder="type name here" label="Search" fullWidth margin="dense" />
        {selected.length > 0 && <div style={{ marginTop: 10 }}>{selected.length} users selected</div>}
      </div>
      <DialogContent>
        <List style={{ margin: "0 -20px" }}>
          {users.map((user) => (
            <ListItemButton key={user._id} onClick={() => handleSelect(user._id)}>
              <ListItemAvatar>
                <Avatar style={{ backgroundColor: getUserColor(user._id) }}>{toThumb(user)}</Avatar>
              </ListItemAvatar>
              <ListItemText primary={user.name} />
              <ListItemSecondaryAction>
                <Checkbox
                  onClick={() => handleSelect(user._id)}
                  checked={selected.includes(user._id)}
                  edge="end"
                  slotProps={{ input: { "aria-labelledby": user._id } }}
                />
              </ListItemSecondaryAction>
            </ListItemButton>
          ))}
        </List>
      </DialogContent>
      <DialogActions>
        <Button color="secondary" onClick={props.onClose}>
          Cancel
        </Button>
        <Button disabled={isLoading} color="primary" onClick={handleAdd}>
          Add {isLoading && <CircularProgress style={{ marginLeft: 4 }} size={12} thickness={4} />}
        </Button>
      </DialogActions>
    </>
  );
}

interface IProps {
  conversation: IConversation;
  conversations: IConversation[];
  user: IUser;
}
export function GroupUsers(props: IProps) {
  const [users, setUsers] = useState<IUser[]>([]);
  const [isOpen, setOpen] = useState(false);
  const [isLoading, setLoading] = useState(true);
  const dispatch = useDispatch();

  const isAdmin = props.conversation.userId === props.user._id;
  async function handleRemove(user: IUser) {
    if (!confirm("Are you sure to remove")) {
      return;
    }
    request(MessageSchema, { url: `/api/conversations/${props.conversation._id}/users/${user._id}`, method: "DELETE" }).then(
      ([info]) => {
        dispatch(messageActions.add(messageSchemaToMessage(info)));
      },
    );
    setUsers(users.filter((u) => user._id !== u._id));
  }
  async function fetchUsers() {
    setLoading(true);
    const [members] = await request.get(`/api/conversations/${props.conversation._id}/users`, UsersSchema);
    setUsers(members.data.map(userSchemaToUser));
    setLoading(false);
  }
  useEffect(() => {
    fetchUsers();
  }, []);

  async function handleAdd(allUsers: string[]) {
    const [added] = await request(MessagesSchema, {
      url: `/api/conversations/${props.conversation._id}/users`,
      method: "POST",
      data: allUsers,
    });
    added.data.forEach((message) => {
      dispatch(messageActions.add(messageSchemaToMessage(message)));
    });
    fetchUsers();
  }
  return (
    <div style={{ flex: 1 }}>
      <div className="flex justify-between items-center">
        <span style={{ padding: "5px 0" }}>
          Total users
          {users.length}
        </span>
        {isAdmin && (
          <Button color="primary" onClick={() => setOpen(true)}>
            Add
            <AddIcon />
          </Button>
        )}
      </div>
      <Divider />
      <Loading loading={isLoading} containerStyle={{ minHeight: 150 }}>
        <List style={{ margin: "0 -15px" }}>
          {users.map((user) => (
            <ListItemButton key={user._id}>
              <ListItemAvatar>
                <Avatar style={{ backgroundColor: getUserColor(user._id) }}>{toThumb(user)}</Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={user.name}
                secondary={
                  user._id === props.conversation.userId && <span style={{ color: "green", fontSize: "0.9em" }}>Admin</span>
                }
              />
              {isAdmin && user._id !== props.user._id && (
                <ListItemSecondaryAction>
                  <IconButton onClick={() => handleRemove(user)}>
                    <CloseIcon />
                  </IconButton>
                </ListItemSecondaryAction>
              )}
            </ListItemButton>
          ))}
        </List>
      </Loading>
      <Dialog open={isOpen} fullWidth onClose={() => setOpen(false)}>
        <UserSelection users={users} onAdd={handleAdd} onClose={() => setOpen(false)} conversations={props.conversations} />
      </Dialog>
    </div>
  );
}
