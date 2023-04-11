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
    return (
        <Dialog fullWidth title="Connect on WhatsApp" open={props.open} onClose={props.onClose}>
            <form action={action} onSubmit={props.onClose} target="whatsapp">
                <TextField
                    autoComplete="off"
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
                <div className="text-right" style={{ paddingTop: "1rem" }}>
                    <Button onClick={props.onClose} color="secondary">
                        Cancel
                    </Button>
                    <Button type="submit" color="primary" disabled={!phone}>
                        Open
                    </Button>
                </div>
            </form>
        </Dialog>
    );
}
