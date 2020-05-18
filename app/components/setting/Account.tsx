import React, { useState, useMemo, useEffect } from "react";
import Axios from "axios";
import Button from "@material-ui/core/Button";
import Progress from "@material-ui/core/CircularProgress";
import Alert from "@material-ui/lab/Alert";
import AlertTitle from "@material-ui/lab/AlertTitle";
import Switch from "@material-ui/core/Switch";
import * as authentication from "../../authentication";
import { IUser } from "../../store/user/types";
import Divider from "@material-ui/core/Divider";

interface IProps {
    user: IUser;
}

const signIn = (user: IUser) => {

}

const guest = () => {

}

const Credential = (props: IProps) => {
    const isSuppoted = useMemo(() => authentication.isSupported(), []);
    const [ isAuthenticated, setAuthenticated ] = useState(props.user.hasPassword);
    const [ isLoading, setLoading ] = useState(false);

    const handleCheck = async () => {
        setAuthenticated(!isAuthenticated);
        setLoading(true);
        if (!isAuthenticated) {
            await authentication.signin(props.user);
            location.reload();
        } else {
            await authentication.guest();
            location.reload();
        }
    }
    useEffect(() => {
        authentication.cancelIfNotCompleted();
    }, []);
    
    if (!isSuppoted) {
        return (
            <Alert severity="error">
                <AlertTitle>
                    Authentication is not supported
                </AlertTitle>
                This browser doesn't support authentication, you google chrome instead. <br />
                You are signed in as a guest user, your account will be deleted automatically after 7 days of inactive.
            </Alert>
        )
    }
    return (
        <div>
            { !isAuthenticated && <Alert severity="warning">
                <AlertTitle>Guest User.</AlertTitle>
                You are signed in as a guest user,
                your account will be deleted automatically after 7 days of inactive.
            </Alert> }
            <div className="text-right">
                { isAuthenticated && <Button>Logout</Button> }
                { !isAuthenticated ? "Sign in" : "Guest User" } <Switch checked={isAuthenticated} onChange={handleCheck} />
            </div>
        </div>
    )
}

export default function Account(props: IProps ) {
    const [ isPending, setPending ] = useState(false);
    const handleDelete = useMemo(() => async () => {
        try {
            if (!confirm("Are you sure to delete?")) {
                return;
            }
            setPending(true);
            await Axios.delete("/api/account");
            setPending(false);
            alert("Account has been deleted successfully along with all messages and conversations");
            window.close();
        } catch(err) {
            setPending(false);
            alert(err.response?.data ?? err.message);
        }
    }, []);
    return (
        <div>
            <Credential user={props.user} />
            <Divider />
            <div className="text-right" style={{ marginTop: 10 }}>
                <span>You can delete your account with along with conversations.</span>
                &nbsp;&nbsp;<Button variant="contained" color="secondary" onClick={handleDelete}>Delete{ isPending && <Progress style={{marginLeft: 10, color: "#fff"}} size={14} thickness={4} /> }</Button>
            </div>
        </div>
    )
}
