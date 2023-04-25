import React from "react";
import { useQuery } from "react-query";
import { useRouteMatch } from "react-router-dom";
import App from "src/layouts/App";
import { Loading } from "ui";
import type { User } from "dto/lib/user";
import axios from "axios";

async function fetchUser(id: string) {
    const { data } = await axios.get<User>(`/api/users/${id}`);
    return data;
}

export function UserPage() {
    const { params } = useRouteMatch<{ user: string }>();
    const { data: user, isLoading } = useQuery<User>(`/api/users/${params.user}`, () => fetchUser(params.user));
    return <App>{isLoading ? <Loading /> : <UserComponent user={user!} />}</App>;
}

interface UserComponentProps {
    user: User;
}

function UserComponent({ user }: UserComponentProps) {
    return (
        <div>
            User is {user.name}
            {user.photo?.thumb}
        </div>
    );
}
