import { type ReactElement, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Center, Loading, Button, Alert } from "ui";
import type { Dispatch } from "../../store";
import { fetchInitialResources } from "../app.service";

interface IProps {
    children: ReactElement;
}

export function Initialize(props: IProps) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>();
    const dispatch = useDispatch<Dispatch>();
    const init = async () => {
        setError(undefined);
        const [auth, notificationSetting, conversations] = await fetchInitialResources();
        dispatch({
            type: "@@auth/login",
            payload: {
                user: auth.user,
                device: auth.device,
            },
        });
        if (notificationSetting) {
            dispatch({
                type: "@@auth/user/update",
                payload: {
                    notificationSetting,
                },
            });
        }
        dispatch({
            type: "@@conversation/fetch/all",
            payload: conversations,
        });
        setLoading(false);
    };
    useEffect(() => {
        init().catch((err: Error) => {
            setError(err.message);
            setLoading(false);
        });
    }, []);

    if (loading) {
        return <Loading />;
    }
    if (error) {
        return <SomethingWrong error={error} />;
    }
    return props.children;
}

interface IWrongProps {
    error: string;
}
function SomethingWrong(props: IWrongProps) {
    return (
        <Center>
            <Alert severity="error">
                {props.error}
                <Button color="inherit" onClick={() => window.location.reload()}>
                    Reload
                </Button>
            </Alert>
        </Center>
    );
}
