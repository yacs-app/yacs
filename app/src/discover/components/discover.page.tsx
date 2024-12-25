import { useState } from "react";
import App from "../../layouts/App";
import {
    Center,
    Loading,
    Card,
    Alert,
    Avatar,
    CircularProgress,
    IconButton,
    List,
    ListItemAvatar,
    ListItemText,
    CardContent,
    Time,
    ListItemButton,
} from "ui";
import { LocationOn } from "ui/icons";
import { fetchUsers, getLocation, updateLocation } from "../discover.api";
import { useAsync } from "react-use";
import { Route, useNavigate } from "react-router";
import { DiscoverProfileDialog } from "./discover.profile";
import { DiscoverFilter } from "./discover-filter";
import { type IFilter } from "../discover.interfaces";
import { type IUser } from "../../user/types";
import { avatarMale } from "../../user/assets";

const defaultFilter: IFilter = {
    distance: 0.5,
    label: [],
};

export default function DiscoverPage() {
    const [refresh, setRefresh] = useState(0);
    const [filters, setFilters] = useState<IFilter>(defaultFilter);
    return (
        <App header={<Heading onRefresh={() => setRefresh((x) => x + 1)} />}>
            <div style={{ flex: "1 1 auto", overflow: "auto" }}>
                <Discover filters={filters} refresh={refresh} />
            </div>
            <Route path="/discover/:profileUser" element={<DiscoverProfileDialog />} />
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
                    <CardContent>
                        <div>Seems someone doesn&apos;t want to be poked right now.</div>
                    </CardContent>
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

interface IProfileProps {
    user: IUser;
}

function DiscoverProfile({ user }: IProfileProps) {
    const router = useNavigate();
    const handleProfile = () => {
        router(`/discover/${user._id}`);
    };
    const secondary = (
        <>
            <div>{user.about}</div>
            <div>
                <strong>
                    {formatDistance(user.distance!)}
                    KM
                </strong>{" "}
                away
            </div>
            <div>{user.isOnline ? "Online" : <Time value={user.lastSeen} />}</div>
        </>
    );
    return (
        <ListItemButton component="button" onClick={handleProfile}>
            <ListItemAvatar style={{ minWidth: 120 }}>
                <Avatar style={{ height: 100, width: 100 }} alt={user.name} src={user.photo?.large ?? avatarMale} />
            </ListItemAvatar>
            <ListItemText primary={user.name} secondary={secondary} secondaryTypographyProps={{ component: "div" }} />
        </ListItemButton>
    );
}

const formatDistance = (d: number) => (Math.round(d * 100) / 100).toFixed(2);
