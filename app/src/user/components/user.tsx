import React from "react";
import { useQuery } from "react-query";
import { useHistory, useRouteMatch } from "react-router-dom";
import App from "src/layouts/App";
import { Alert, Button, Loading, Chip, Divider, Time, Center, Card, CardContent } from "ui";
import type { User } from "dto/lib/user";
import axios from "axios";
import { useConnect } from "src/conversation/conversation.hooks";
import styled from "styled-components";
import { avatarMale as defaultAvatar } from "../assets";

const Block = styled.div`
    padding-bottom: 1rem;
    padding-top: 1rem;
    border-bottom: 1px solid #bbb;
`;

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

const Photo = styled.img`
    align-self: center;
    border-radius: 50%;
    width: 250px;
    border: 5px solid #fff;
    box-shadow: 2px 2px 5px rgba(0, 0, 0, 0.3);
`;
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
        <div style={{ height: "100%", padding: "1rem 0" }}>
            <Center style={{ height: "340px" }}>
                <Photo alt={user?.name} src={user.photo?.large ?? defaultAvatar} />
            </Center>
            <br />
            <Card>
                <CardContent>
                    <h2>{user.name}</h2>
                    <div>
                        Last seen: <Time value={user.lastSeen} />
                    </div>
                    {user.about && (
                        <>
                            <Divider style={{ margin: "0.5rem 0" }} />
                            <div>{user.about}</div>
                        </>
                    )}
                    {user.label && (
                        <>
                            <Divider style={{ margin: "0.5rem 0" }} />
                            <div style={{ margin: "0 -0.25rem" }}>
                                {user.label?.map((label) => (
                                    <Chip style={{ margin: "0.25rem" }} label={label} key={label} />
                                ))}
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
            <br />
            <Card>
                <CardContent>
                    <Button loading={isLoading} onClick={handleConnect}>
                        Chat
                    </Button>
                    <Button color="warning">Block</Button>
                </CardContent>
            </Card>
        </div>
    );
}
