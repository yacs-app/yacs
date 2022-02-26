import React, { useState } from "react";
import {
    Button, Checkbox, CircularProgress, DialogActions, DialogContent, FormLabel, Switch
} from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { allowDiscoverable } from "../discover.api";

interface IProps {
    onClose(): void;
}
export function DiscoverPermission(props: IProps) {
    const [isLoading, setLoading] = useState(false);
    const [locationPermission, setLocationPermission] = useState(false);
    const [position, setPosition] = useState<GeolocationPosition>();
    const [isDiscoverable, setDiscoverable] = useState(false);
    const [error, setError] = useState<string>();
    const handleLocationPermission = async (e: any) => {
        setError(undefined);
        const isChecked = e.target.checked;
        setLocationPermission(isChecked);
        if (isChecked) {
            getLocation()
                .then(setPosition)
                .catch((err) => {
                    setError(err.message);
                    setLocationPermission(false);
                });
        }
    };

    const handleSubmit = async () => {
        setError(undefined);
        if (!position || !locationPermission) {
            setError("Please allow location");
            return;
        }
        if (!isDiscoverable) {
            setError("Please allow others to find you");
            return;
        }
        try {
            setLoading(true);
            await allowDiscoverable(position);
            setLoading(false);
            props.onClose();
        } catch (err: any) {
            setError(err.message);
            setLoading(false);
        }
    };
    return (
        <div>
            <DialogContent style={{ textAlign: "right" }}>
                <div>
                    <FormLabel htmlFor="discover-permission">Allow others to find you</FormLabel>
                    <Switch onChange={(e) => setDiscoverable(e.target.checked)} id="discover-permission" />
                </div>
                <div>
                    <FormLabel htmlFor="location-permission">Allow location permission</FormLabel>
                    <Switch checked={locationPermission} onChange={handleLocationPermission} id="location-permission" />
                </div>
                {error && <Alert severity="error">{error}</Alert>}
            </DialogContent>
            <DialogActions>
                <Button onClick={props.onClose} color="secondary">
                    Cancel
                </Button>
                <Button onClick={handleSubmit} color="primary" disabled={isLoading}>
                    Save
                    {isLoading && <CircularProgress style={{ marginLeft: "0.25rem" }} size={16} thickness={5} />}
                </Button>
            </DialogActions>
        </div>
    );
}

function getLocation() {
    if (!navigator.geolocation) {
        return Promise.reject("Not supported");
    }
    return new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
    });
}
