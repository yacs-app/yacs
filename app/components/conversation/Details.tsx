import React, { useEffect, useState, useMemo } from "react";
import { RouteComponentProps } from "react-router-dom";
import App from "../layouts/App";
import { connect, useDispatch } from "react-redux";
import type { AppState, Dispatch } from "../../store";
import type { IConversation, IMessage } from "../../store/conversation/types";
import Alert from "@material-ui/lab/Alert";
import TextField from "@material-ui/core/TextField";
import Card from "@material-ui/core/Card";
import CardContent from "@material-ui/core/CardContent";
import CardHeader from "@material-ui/core/CardHeader";
import IconButton from "@material-ui/core/IconButton";
import CloseIcon from "@material-ui/icons/Close";
import AddIcon from "@material-ui/icons/Add";
import Avatar from "@material-ui/core/Avatar";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListItemAvatar from "@material-ui/core/ListItemAvatar";
import ListItemSecondaryAction from "@material-ui/core/ListItemSecondaryAction";
import ListItemText from "@material-ui/core/ListItemText";
import Dialog from "@material-ui/core/Dialog";
import DialogContent from "@material-ui/core/DialogContent";
import DialogActions from "@material-ui/core/DialogActions";
import CircularProgress from "@material-ui/core/CircularProgress";
import Checkbox from "@material-ui/core/Checkbox";
import {toThumb, colors} from "../name";
import Button from "@material-ui/core/Button";
import Divider from "@material-ui/core/Divider";

import type { IUser } from "../../store/user/types";
import Axios from "axios";
import { DialogTitle } from "@material-ui/core";
import Loading from "../Loading";
import Time from "../../libs/Time";
import Switch from "@material-ui/core/Switch";

interface IUserSelectionProps {
    conversations: IConversation[];
    users: IUser[];
    onClose(): void;
    onAdd(users: string[]): Promise<void>;
}

function UserSelection(props: IUserSelectionProps) {
    const originalUsers = useMemo(() => {
        return props.conversations.filter(
                c => !c.isGroup && c.user && !props.users.find(u => u._id === c.user!._id)
            ).map(c => c.user!);
    }, [ props.conversations.length ]);

    const [ isLoading, setLoading ] = useState(false);
    const [ users, setUsers ] = useState(originalUsers);
    const [ selected, setSelected ] = useState<string[]>([]);
    const handleSearch = (e: any) => {
        setUsers(
            originalUsers.filter(user => (new RegExp(`${e.target.value}`, 'i').test(user.name)))
        );
    }

    const handleSelect = (id: string) => {
        if (selected.includes(id)) {
            setSelected(selected.filter(u => u !== id));
        } else {
            setSelected([ id, ...selected ]);
        }
    }

    const handleAdd = async () => {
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
            <DialogContent>
                <TextField onChange={handleSearch} autoFocus placeholder="write your query" label="Search" fullWidth margin="dense" />
                { selected.length > 0 && <div style={{marginTop: 10}}>{selected.length} users selected</div> }
            </DialogContent>
            <List>
                {users.map(user => {
                    return <ListItem key={user._id} button onClick={() => handleSelect(user._id)}>
                        <ListItemAvatar><Avatar style={{backgroundColor: colors[user._id[0] as any]}}>{toThumb(user)}</Avatar></ListItemAvatar>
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
                })}
            </List>
            <DialogActions>
                <Button color="secondary" onClick={props.onClose}>
                    Cancel
                </Button>
                <Button disabled={isLoading} color="primary" onClick={handleAdd}>
                    Add { isLoading && <CircularProgress style={{marginLeft: 4}} size={12} thickness={4} /> }
                </Button>
            </DialogActions>
        </>
    )
}

interface IGroupProps {
    user: IUser;
    conversation: IConversation;
    conversations: IConversation[];
}

function Group(props: IGroupProps) {
    const [ users, setUsers ] = useState<IUser[]>([]);
    const [ isOpen, setOpen ] = useState(false);
    const [ isLoading, setLoading ] = useState(true);
    const [ isPublic, setPublic ] = useState(props.conversation.isPublic);
    const [ isUpdating, setUpdating ] = useState(false);
    const isAdmin = props.conversation.userId === props.user._id;
    const dispatch = useDispatch<Dispatch>();
    const handleRemove = async (user: IUser) => {
        if (!confirm("Are you sure to remove")) {
            return null;
        }
        Axios.delete<IMessage>(`/api/conversations/${props.conversation._id}/users/${user._id}`).then(({data}) => {
            dispatch({
                type: "@@conversation/message/add",
                payload: data
            });
        });
        setUsers(users.filter(u => user._id !== u._id));
    }
    const fetchUsers = async () => {
        setLoading(true);
        const { data } = await Axios.get(`/api/conversations/${props.conversation._id}/users`);
        setUsers(data);
        setLoading(false);
    }
    useEffect(() => {
        fetchUsers();
    }, []);

    const handleAdd = async (users: string[]) => {
        const { data } = await Axios.post<IMessage[]>(`/api/conversations/${props.conversation._id}/users`, users);
        data.forEach(message => {
            dispatch({
                type: "@@conversation/message/add",
                payload: message
            });
        });
        fetchUsers();
    }

    const handleSave = async (e: any) => {
        setUpdating(true);
        const name = e.target.elements.name.value;
        e.preventDefault();
        const { data } = await Axios.put(`/api/conversations/${props.conversation._id}`, { name, isPublic });
        dispatch({
            type: "@@conversation/update",
            payload: { _id: props.conversation._id, name, isPublic }
        });
        setUpdating(false);
    }
    
    return (
        <div style={{overflowX: "auto"}}> 
            <br />
            <Card>
                <CardHeader titleTypographyProps={{variant:"subtitle1"}} title={props.conversation.name} />
                <CardContent>
                    <form onSubmit={handleSave}>
                        <TextField defaultValue={props.conversation.name} name="name" label="Group name" placeholder="Enter group name" fullWidth />
                        {isAdmin && <div className="text-right mt-5 mb-5">
                            Public group <Switch checked={isPublic} onChange={() => setPublic(!isPublic)} />
                        </div>}
                        <div className="text-right mt-5">
                            <Button type="submit" color="primary">Update&nbsp;{isUpdating && <CircularProgress color="inherit" size={12} />}</Button>
                        </div>
                        
                    </form>
                </CardContent>
            </Card>
            <br/>
            <Card style={{minHeight: 200}}>
                <CardHeader
                    subheader={`Total ${users.length}`}
                    title="Members"
                    titleTypographyProps={{ variant:"subtitle1" }}
                    subheaderTypographyProps={{variant: "body2"}}
                    action={isAdmin && <IconButton onClick={() => setOpen(true)} title="Add new member"><AddIcon /></IconButton>}
                />
                <Loading loading={isLoading}>
                    <List>{
                        users.map(user => (
                            <ListItem key={user._id}>
                                <ListItemText
                                    primary={user.name}
                                    secondary={user._id === props.conversation.userId && <span style={{color: "green"}}>Admin</span>}
                                />
                                {isAdmin && user._id !== props.user._id && <ListItemSecondaryAction>
                                    <IconButton onClick={() => handleRemove(user)}>
                                        <CloseIcon />
                                    </IconButton>
                                </ListItemSecondaryAction> }
                            </ListItem>
                        ))
                    }
                </List>
                </Loading>
            </Card>
            <br />
            <Dialog open={isOpen} fullWidth onClose={() => setOpen(false)}>
                <DialogTitle>Select users</DialogTitle>
                <UserSelection
                    users={users}
                    onAdd={handleAdd}
                    onClose={() => setOpen(false)}
                    conversations={props.conversations} />
            </Dialog>
        </div>
    );
}

interface IChatProps {
    conversation: IConversation;
}

function Chat(props: IChatProps) {
    const conversation = props.conversation;
    return (
        <div>
            <br />
            <Card>
                <CardContent>
                    <div><strong>{conversation.user?.name}</strong></div>
                    <Divider style={{margin: "10px 0"}} />
                    <div>Created at <Time value={conversation.createdAt} /></div>
                </CardContent>
            </Card>
        </div>
    )
}

interface IProps extends RouteComponentProps<{conversation: string}> {
    conversation?: IConversation;
    conversations: IConversation[];
    user: IUser;
}

function Details(props: IProps) {
    const handleBack = () => {
        props.history.goBack();
    }

    const conversation = props.conversation;
    if (!conversation) {
        return (
            <App title="Conversation" onBack={handleBack}>
                <Alert severity="error">Invalid conversation</Alert>
            </App>
        );
    }

    return (
        <App title="Conversation" onBack={handleBack}>
            { conversation.isGroup ? <Group user={props.user} conversations={props.conversations} conversation={conversation} />
                : <Chat conversation={conversation} />
            }
        </App>
    )
}

const mapState = (state: AppState, props: IProps) => {
    return {
        user: state.auth.user!,
        conversation: state.conversation.data.find(c => c._id === props.match.params.conversation),
        conversations: state.conversation.data
    }
}
export default connect(mapState)(Details);
