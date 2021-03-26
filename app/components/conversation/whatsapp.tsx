import {
    Button, DialogActions, DialogContent, DialogTitle, Input, TextField
} from "@material-ui/core";
import React, { useState } from "react";

interface IProps {
    onClose(): void;
}
export default function WhatsApp(props: IProps) {
    const [phone, setPhone] = useState("");

    let action = phone.replace(/(\s|-)+/gi, "");
    if (!action.startsWith("+")) {
        action = `+91${action}`;
    }
    action = `https://wa.me/${action}`;

    return (
        <form action={action} onSubmit={props.onClose} target="whatsapp">
            <DialogTitle>WhatsApp</DialogTitle>
            <DialogContent>
                <TextField
                    onChange={(e) => setPhone(e.target.value)}
                    autoFocus
                    fullWidth
                    label="Phone number"
                    placeholder="Enter number"
                    value={phone}
                />
                <div className="text-right mt-5">
                    <span>Enter phone number to connect to WhatsApp</span>
                </div>
            </DialogContent>
            <DialogActions>
                <Button onClick={props.onClose} color="secondary">
                    Cancel
                </Button>
                <Button type="submit" color="primary" disabled={!phone}>
                    Open
                </Button>
            </DialogActions>
        </form>
    );
}
