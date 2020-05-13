import React, { useState, useMemo } from "react";
import Axios from "axios";
import Button from "@material-ui/core/Button";
import Progress from "@material-ui/core/CircularProgress";

export default function Account() {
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
            <Button variant="contained" color="secondary" onClick={handleDelete}>Delete{ isPending && <Progress style={{marginLeft: 10, color: "#fff"}} size={14} thickness={4} /> }</Button>
            <p>You can delete your account with along with conversations</p>
        </div>
    )
}
