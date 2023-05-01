import React from "react";
import { useMutation, useQuery } from "react-query";
import { useHistory, useRouteMatch } from "react-router-dom";
import App from "src/layouts/App";
import { Alert, Button, Loading, Chip, Divider, Time, Container } from "ui";
import type { User } from "dto/lib/user";
import axios from "axios";
import { useConnect } from "src/conversation/conversation.hooks";
import Avatar from "src/settings/avatar";

async function fetchUser(id: string) {
    const { data } = await axios.get<User>(`/api/users/${id}`);
    return data;
}

export function UserPage() {
    const { params } = useRouteMatch<{ user: string }>();
    const { data: user, isLoading, error } = useQuery<User>(`/api/users/${params.user}`, () => fetchUser(params.user));
    if (error) {
        return (
            <App>
                <Alert severity="error">{(error as any).message}</Alert>
            </App>
        );
    }
    return <App>{isLoading ? <Loading /> : <UserDetail user={user!} />}</App>;
}

interface UserDetailProps {
    user: User;
}

function UserDetail({ user }: UserDetailProps) {
    const [connect, isLoading] = useConnect();
    const history = useHistory();
    const handleConnect = async () => {
        try {
            const conversation = await connect(user._id);
            history.push(`/${conversation._id}`);
        } catch (err: any) {
            alert(err.message);
        }
    };
    return (
        <Container>
            <div>
                <img src={user.photo?.large} alt={user.name} />
            </div>
            <h2>{user.name}</h2>
            <Divider />
            <div>{user.about}</div>
            <Divider />
            <div>
                {user.label.map((label) => (
                    <Chip label={label} key={label} />
                ))}
            </div>
            <div>
                Last seen: <Time value={user.lastSeen} />
            </div>
            <div>
                <h2>Shared media</h2>
            </div>
            <Button loading={isLoading} onClick={handleConnect}>
                Connect
            </Button>
            <Button color="warning">Block</Button>
        </Container>
    );
}
