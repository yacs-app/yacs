import { Dialog, DialogActions, DialogContent } from "@material-ui/core";
import React, { useState } from "react";
import { useHistory, useRouteMatch } from "react-router-dom";
import { Button } from "../../../components/ui/button";
import { IUser } from "../../../store/user/types";
import { connect, fetchUser } from "../discover.api";
import { useAsync } from "react-use";
import Loading from "../../../components/Loading";

interface IProfileProps {
    user: IUser;
}
export function DiscoverProfileDetail({ user }: IProfileProps) {
    const router = useHistory();

    return (
        <div>
            <img src={user.photo?.large} alt={user.name} />
            <div>{user.about}</div>
        </div>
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
        <Dialog open onClose={handleClose}>
            <DialogContent>
                {user.loading ? <Loading containerStyle={{ minWidth: 300 }} /> : <DiscoverProfileDetail user={user.value!} />}
            </DialogContent>
            <DialogActions>
                <Button onClick={handleSend} color="primary" loading={loading} size="small">
                    Connect
                </Button>
            </DialogActions>
        </Dialog>
    );
}
