import { Dialog, DialogActions, DialogContent, Grid } from "@material-ui/core";
import React, { useState } from "react";
import { useHistory, useRouteMatch } from "react-router-dom";
import { Button, Loading, Text } from "ui";
import { IUser } from "../../user/types";
import { connect, fetchUser } from "../discover.api";
import { useAsync } from "react-use";

interface IProfileProps {
    user: IUser;
}
export function DiscoverProfileDetail({ user }: IProfileProps) {
    const router = useHistory();
    return (
        <Grid container spacing={2}>
            <Grid item sm={6} md={4} xs={12}>
                <img style={{ width: "100%" }} src={user.photo?.large} alt={user.name} />
            </Grid>
            <Grid item sm={6} md={8} xs={12}>
                <Text>{user.about}</Text>
            </Grid>
        </Grid>
    );
}

export function DiscoverProfileDialog() {
    const router = useHistory();
    const match = useRouteMatch<{ profileUser: string }>();
    const user = useAsync(() => fetchUser(match.params.profileUser), [match.params.profileUser]);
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
            router.push(`/${conversation._id}`);
        } catch (err: any) {
            setError(err.message);
        }
        setLoading(false);
    };
    return (
        <Dialog open onClose={handleClose} maxWidth="md">
            <DialogContent>
                {user.loading ? <Loading containerStyle={{ minWidth: 300 }} /> : <DiscoverProfileDetail user={user.value!} />}
            </DialogContent>
            <DialogActions>
                <Button onClick={handleClose} color="secondary">
                    Cancel
                </Button>
                <Button onClick={handleSend} loading={loading}>
                    Connect
                </Button>
            </DialogActions>
        </Dialog>
    );
}
