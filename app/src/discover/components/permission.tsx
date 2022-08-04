import React, { useEffect, useState } from "react";
import { Button, CircularProgress, FormLabel, Switch } from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { allowDiscoverable, getLocation, hasPermission } from "../discover.api";
import { useProfile } from "../../profile/profile.hooks";
import { useHistory } from "react-router-dom";
import { Dialog } from "ui";
import styled from "styled-components";

const FormGroup = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
`;
interface IProps {
    onClose(): void;
    open: boolean;
}
export function DiscoverPermission(props: IProps) {
    const [isLoading, setLoading] = useState(false);
    const [profile, updateProfile] = useProfile();
    const [locationPermission, setLocationPermission] = useState(false);
    const [isDiscoverable, setDiscoverable] = useState(() => profile.allowDiscover);
    const [error, setError] = useState<string>();
    const router = useHistory();
    useEffect(() => {
        hasPermission().then(setLocationPermission);
    }, []);

    const handleSubmit = async () => {
        setError(undefined);
        if (!locationPermission) {
            setError("Please allow location");
            return;
        }
        if (!isDiscoverable) {
            setError("Please allow others to find you");
            return;
        }
        try {
            setLoading(true);
            const position = await getLocation();
            await allowDiscoverable(position.coords);
            updateProfile({ allowDiscover: true });
            setLoading(false);
            props.onClose();
            router.push("/discover");
        } catch (err: any) {
            setError(err.message);
            setLoading(false);
        }
    };
    return (
        <Dialog
            title="Accept permission"
            open={props.open}
            onClose={() => {}}
            actions={
                <>
                    <Button onClick={props.onClose} color="secondary">
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} color="primary" disabled={isLoading}>
                        Save
                        {isLoading && <CircularProgress style={{ marginLeft: "0.25rem" }} size={16} thickness={5} />}
                    </Button>
                </>
            }
        >
            <FormGroup>
                <FormLabel htmlFor="discover-permission">Allow others to find you</FormLabel>
                <Switch checked={isDiscoverable} onChange={(e) => setDiscoverable(e.target.checked)} id="discover-permission" />
            </FormGroup>
            <FormGroup>
                <FormLabel htmlFor="location-permission">Allow location permission</FormLabel>
                <Switch
                    checked={locationPermission}
                    onChange={(e) => setLocationPermission(e.target.checked)}
                    id="location-permission"
                />
            </FormGroup>
            <small style={{ color: "#444", padding: "1rem 0", display: "block" }}>
                Don't worry! you can disable anytime in profile setting.
            </small>
            {error && <Alert severity="error">{error}</Alert>}
        </Dialog>
    );
}
