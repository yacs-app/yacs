import React, { useState } from "react";
import App from "../../layouts/App";
import Loading, { Center } from "../../../components/Loading";
import { fetchUsers, getLocation, updateLocation } from "../discover.api";
import { DiscoverProfile } from "./discover.profile";
import { useAsync } from "react-use";
import { Alert } from "@material-ui/lab";
import Card from "@material-ui/core/Card";
import CardContent from "@material-ui/core/CardContent";
import { CircularProgress, IconButton, List } from "@material-ui/core";
import { LocationOn } from "@material-ui/icons";
import { Route } from "react-router-dom";
import { DiscoverProfileDialog } from "./discover-profile-detail";
import { DiscoverFilter } from "./discover-filter";
import { IFilter } from "../discover.interfaces";

const defaultFilter: IFilter = {
    distance: 0.5,
    label: []
};

export default function DiscoverPage() {
    const [refresh, setRefresh] = useState(0);
    const [filters, setFilters] = useState<IFilter>(defaultFilter);
    return (
        <App header={<Heading onRefresh={() => setRefresh((x) => x + 1)} />}>
            <div style={{ flex: "1 1 auto", overflow: "auto" }}>
                <Discover filters={filters} refresh={refresh} />
            </div>
            <Route path="/discover/:profileUser" component={DiscoverProfileDialog} />
            <DiscoverFilter filters={filters} onChange={setFilters} />
        </App>
    );
}

interface IHeadingProps {
    onRefresh(): void;
}
function Heading(props: IHeadingProps) {
    const [loading, setLoading] = useState(false);
    const handleUpdateLocation = async () => {
        setLoading(true);
        try {
            const loc = await getLocation();
            await updateLocation(loc.coords);
            props.onRefresh();
        } catch (err: any) {
            alert(err.message);
        }
        setLoading(false);
    };
    return (
        <div style={{ justifyContent: "space-between", display: "flex" }}>
            <h3>Find near you</h3>
            <div>
                <IconButton onClick={handleUpdateLocation} disabled={loading} style={{ color: "inherit" }}>
                    {loading ? <CircularProgress size={18} color="inherit" /> : <LocationOn />}
                </IconButton>
            </div>
        </div>
    );
}

interface IDiscoverProps {
    filters: IFilter;
    refresh: number;
}
function Discover({ refresh, filters }: IDiscoverProps) {
    const user = useAsync(async () => fetchUsers(filters), [refresh, filters]);
    if (user.loading) {
        return <Loading />;
    }
    if (user.error) {
        return (
            <Center>
                <Alert>{user.error.message}</Alert>
            </Center>
        );
    }
    if (!user.value!.length) {
        return (
            <Center>
                <Card>
                    <CardContent> Seems someone doesn't want to be poked right now.</CardContent>
                </Card>
            </Center>
        );
    }
    return (
        <List>
            {user.value!.map((u) => (
                <DiscoverProfile key={u._id} user={u} />
            ))}
        </List>
    );
}
