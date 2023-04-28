import React from "react";
import { useQuery } from "react-query";
import { useRouteMatch } from "react-router-dom";
import App from "src/layouts/App";
import { Alert, Loading } from "ui";
import type { User } from "dto/lib/user";
import axios from "axios";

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
        )
    }
    return <App>{
        isLoading ? <Loading /> : <UserDetail user={user!} />
        }</App>;
}



interface UserComponentProps {
    user: User;
}

function UserDetail({ user }: UserComponentProps) {
    return (
        <div>
            User is {user.name}
            {user.photo?.thumb}
        </div>
    );
}
