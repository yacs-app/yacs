import { Button, Dialog, TextField } from "ui";
import React, { useState } from "react";

interface IProps {
    onClose(): void;
    open: boolean;
}
export default function WhatsApp(props: IProps) {
    const [phone, setPhone] = useState("");

    let action = phone.replace(/(\s|-)+/gi, "");
    if (!action.startsWith("+")) {
        action = `+91${action}`;
    }
    action = `https://wa.me/${action}`;
    const actions = (
        <>
            <Button onClick={props.onClose} color="secondary">
                Cancel
            </Button>
            <Button type="submit" color="primary" disabled={!phone}>
                Open
            </Button>
        </>
    );
    return (
        <Dialog fullWidth actions={actions} title="Connect on WhatsApp" open={props.open} onClose={props.onClose}>
            <form action={action} onSubmit={props.onClose} target="whatsapp">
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
            </form>
        </Dialog>
    );
}
