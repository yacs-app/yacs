import React, { useMemo, useState, useEffect } from "react";
import IconButton from "@material-ui/core/IconButton";
import CloseIcon from "@material-ui/icons/Close";
import Avatar from "@material-ui/core/Avatar";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListItemAvatar from "@material-ui/core/ListItemAvatar";
import ListItemSecondaryAction from "@material-ui/core/ListItemSecondaryAction";
import ListItemText from "@material-ui/core/ListItemText";
import Dialog from "@material-ui/core/Dialog";
import DialogContent from "@material-ui/core/DialogContent";
import DialogTitle from "@material-ui/core/DialogTitle";
import DialogActions from "@material-ui/core/DialogActions";
import CircularProgress from "@material-ui/core/CircularProgress";
import Checkbox from "@material-ui/core/Checkbox";
import { toThumb, colors, getUserColor } from "../name";
import Button from "@material-ui/core/Button";
import TextField from "@material-ui/core/TextField";
import Loading from "../Loading";
import type { IConversation, IMessage } from "../../store/conversation/types";
import type { IUser } from "../../store/user/types";
import { useDispatch } from "react-redux";
import AddIcon from "@material-ui/icons/Add";
import { Dispatch } from "../../store";
import Divider from "@material-ui/core/Divider";
import Axios from "axios";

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
    const handleSearch = (e: any) => {
        setUsers(
            originalUsers.filter((user) => (new RegExp(`${e.target.value}`, 'i').test(user.name)))
        );
    };

    const handleSelect = (id: string) => {
        if (selected.includes(id)) {
            setSelected(selected.filter((u) => u !== id));
        } else {
            setSelected([id, ...selected]);
        }
    };

    const handleAdd = async () => {
        if (!selected.length) {
            return;
        }
        setLoading(true);
        await props.onAdd(selected);
        setLoading(false);
        props.onClose();
    };

    return (
        <>
            <div className="MuiDialogTitle-root" style={{ padding: "0 20px", paddingTop: 15 }}>
                <TextField onChange={handleSearch} placeholder="type name here" label="Search" fullWidth margin="dense" />
                { selected.length > 0 && (
                    <div style={{ marginTop: 10 }}>
                        {selected.length}
                        {' '}
                        users selected
                    </div>
                ) }
            </div>
            <DialogContent>
                <List style={{ margin: "0 -20px" }}>
                    {users.map((user) => (
                        <ListItem key={user._id} button onClick={() => handleSelect(user._id)}>
                            <ListItemAvatar>
                                <Avatar style={{ backgroundColor: getUserColor(user._id) }}>{toThumb(user)}</Avatar>
                            </ListItemAvatar>
                            <ListItemText primary={user.name} />
                            <ListItemSecondaryAction>
                                <Checkbox
                                    onClick={() => handleSelect(user._id)}
                                    checked={selected.includes(user._id)}
                                    edge="end"
                                    inputProps={{ 'aria-labelledby': user._id }}
                                />
                            </ListItemSecondaryAction>
                        </ListItem>
                    ))}
                </List>
            </DialogContent>
            <DialogActions>
                <Button color="secondary" onClick={props.onClose}>
                    Cancel
                </Button>
                <Button disabled={isLoading} color="primary" onClick={handleAdd}>
                    Add
                    {' '}
                    { isLoading && <CircularProgress style={{ marginLeft: 4 }} size={12} thickness={4} /> }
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
export default function GroupUsers(props: IProps) {
    const [users, setUsers] = useState<IUser[]>([]);
    const [isOpen, setOpen] = useState(false);
    const [isLoading, setLoading] = useState(true);
    const dispatch = useDispatch<Dispatch>();

    const isAdmin = props.conversation.userId === props.user._id;
    const handleRemove = async (user: IUser) => {
        if (!confirm("Are you sure to remove")) {
            return null;
        }
        Axios.delete<IMessage>(`/api/conversations/${props.conversation._id}/users/${user._id}`).then(({ data }) => {
            dispatch({
                type: "@@conversation/message/add",
                payload: data
            });
        });
        setUsers(users.filter((u) => user._id !== u._id));
    };
    const fetchUsers = async () => {
        setLoading(true);
        const { data } = await Axios.get(`/api/conversations/${props.conversation._id}/users`);
        setUsers(data);
        setLoading(false);
    };
    useEffect(() => {
        fetchUsers();
    }, []);

    const handleAdd = async (allUsers: string[]) => {
        const { data } = await Axios.post<IMessage[]>(`/api/conversations/${props.conversation._id}/users`, allUsers);
        data.forEach((message) => {
            dispatch({
                type: "@@conversation/message/add",
                payload: message
            });
        });
        fetchUsers();
    };
    return (
        <div style={{ flex: 1 }}>
            <div className="row space-between middle">
                <span style={{ padding: "5px 0" }}>
                    Total users
                    {users.length}
                </span>
                { isAdmin && (
                    <Button color="primary" onClick={() => setOpen(true)}>
                        Add
                        <AddIcon />
                    </Button>
                ) }
            </div>
            <Divider />
            <Loading loading={isLoading} containerStyle={{ minHeight: 150 }}>
                <List style={{ margin: "0 -15px" }}>
                    { users.map((user) => (
                        <ListItem button key={user._id}>
                            <ListItemAvatar>
                                <Avatar style={{ backgroundColor: getUserColor(user._id) }}>{toThumb(user)}</Avatar>
                            </ListItemAvatar>
                            <ListItemText
                                primary={user.name}
                                secondary={
                                    user._id === props.conversation.userId && (
                                        <span style={{ color: "green", fontSize: "0.9em" }}>Admin</span>
                                    )
                                }
                            />
                            {isAdmin && user._id !== props.user._id && (
                                <ListItemSecondaryAction>
                                    <IconButton onClick={() => handleRemove(user)}>
                                        <CloseIcon />
                                    </IconButton>
                                </ListItemSecondaryAction>
                            ) }
                        </ListItem>
                    ))}
                </List>
            </Loading>
            <Dialog open={isOpen} fullWidth onClose={() => setOpen(false)}>
                <UserSelection
                    users={users}
                    onAdd={handleAdd}
                    onClose={() => setOpen(false)}
                    conversations={props.conversations}
                />
            </Dialog>
        </div>
    );
}
