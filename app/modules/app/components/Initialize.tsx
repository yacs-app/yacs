import { Alert } from "@material-ui/lab";
import React, { ReactElement, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import Error from "../../../components/Error";
import Loading, { Center } from "../../../components/Loading";
import { Button } from "../../../components/ui/button";
import { Dispatch } from "../../../store";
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
                device: auth.device
            }
        });
        if (notificationSetting) {
            dispatch({
                type: "@@auth/user/update",
                payload: {
                    notificationSetting
                }
            });
        }
        dispatch({
            type: "@@conversation/fetch/all",
            payload: conversations
        });
        setLoading(false);
    };
    useEffect(() => {
        init();
    }, []);
    if (loading) {
        return <Loading />;
    }
    if (error) {
        return <SomethingWrong loading={loading} error={error} onRetry={init} />;
    }
    return props.children;
}

interface IWrongProps {
    error: string;
    loading: boolean;
    onRetry(): void;
}
function SomethingWrong(props: IWrongProps) {
    return (
        <Center>
            <Alert severity="error">
                {props.error}
                <Button loading={props.loading} color="inherit" onClick={props.onRetry}>
                    Reload
                </Button>
            </Alert>
        </Center>
    );
}
