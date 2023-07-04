import React, { useState } from "react";
import { useHistory, useRouteMatch } from "react-router-dom";
import { Button, Loading, Text } from "ui";
import { IUser } from "../../user/types";
import { connect, fetchUser } from "../discover.api";
import { useAsync } from "react-use";
import { Dialog, Grid, Time } from "ui";
import avatar from "../../user/assets/avatar-male.webp";
import { Chip } from "@mui/material";
import { useDispatch } from "src/store/hooks";
import { ADD } from "src/conversation/types";

interface IProfileProps {
    user: IUser;
}
export function DiscoverProfileDetail({ user }: IProfileProps) {
    const router = useHistory();
    return (
        <Grid container spacing={2}>
            <Grid item sm={6} md={4} xs={12}>
                <img style={{ width: "100%" }} src={user.photo?.large ?? avatar} alt={user.name} />
            </Grid>
            <Grid item sm={6} md={8} xs={12}>
                <h2>{user.name}</h2>
                <Text>{user.about}</Text>
                <div style={{ padding: "0.5rem 0" }}>
                    {user.label?.map((x) => (
                        <Chip style={{ marginRight: 4, marginBottom: 4 }} key={x} label={x} />
                    ))}
                </div>
                <div>
                    {user.isOnline ? (
                        "Online"
                    ) : (
                        <>
                            Last seen: <Time value={user.lastSeen} />
                        </>
                    )}
                </div>
            </Grid>
        </Grid>
    );
}

export function DiscoverProfileDialog() {
    const router = useHistory();
    const match = useRouteMatch<{ profileUser: string }>();
    const user = useAsync(() => fetchUser(match.params.profileUser), [match.params.profileUser]);
    const dispatch = useDispatch();
    const handleClose = () => {
        router.push("/discover");
    };
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string>();
    const handleSend = async () => {
        setError(undefined);
        setLoading(true);
        try {
            const conversation = await connect(user.value!._id);
            console.log({ conversation });
            dispatch({ type: ADD, payload: conversation });
            router.push(`/${conversation._id}`);
        } catch (err: any) {
            setError(err.message);
        }
        setLoading(false);
    };
    const actions = (
        <>
            <Button onClick={handleClose} color="error">
                Cancel
            </Button>
            <Button onClick={handleSend} loading={loading}>
                Connect
            </Button>
        </>
    );
    return (
        <Dialog open onClose={handleClose} actions={actions}>
            {user.loading ? <Loading containerStyle={{ minWidth: 300 }} /> : <DiscoverProfileDetail user={user.value!} />}
        </Dialog>
    );
}
