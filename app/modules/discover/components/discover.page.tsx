import React, { useEffect, useState } from "react";
import App from "../../../components/layouts/App";
import { IUser } from "../../../store/user/types";
import { fetchUsers } from "../discover.api";
import { DiscoverProfile } from "./discover.profile";

export default function DiscoverPage() {
    const [users, setUsers] = useState<IUser[]>([]);
    const [isLoading, setLoading] = useState(false);
    useEffect(() => {
        setLoading(true);
        fetchUsers().then((data) => {
            setUsers(data);
            setLoading(false);
        });
    }, []);
    return (
        <App title="Find near you">
            <div style={{ flex: "1 1 auto", overflow: "auto" }}>
                {isLoading && <div>Loading...</div>}
                {users.map((user) => (
                    <DiscoverProfile user={user} />
                ))}
            </div>
        </App>
    );
}
