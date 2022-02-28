import React from "react";
import App from "../../../components/layouts/App";
import Loading, { Center } from "../../../components/Loading";
import { fetchUsers } from "../discover.api";
import { DiscoverProfile } from "./discover.profile";
import { useAsync } from "react-use";
import { Alert } from "@material-ui/lab";

export default function DiscoverPage() {
    return (
        <App title="Find near you">
            <div style={{ flex: "1 1 auto", overflow: "auto" }}>
                <Discover />
            </div>
        </App>
    );
}

function Discover() {
    const user = useAsync(async () => fetchUsers(), []);
    if (user.loading) {
        return <Loading />;
    }
    if (user.error) {
        return (
            <Center>
                <Alert>{user.error.message}</Alert>
            </Center>
        );
    }
    return (
        <>
            {user.value!.map((u) => (
                <DiscoverProfile key={u._id} user={u} />
            ))}
        </>
    );
}
