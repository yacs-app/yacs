import { useState, type HTMLProps } from "react";
import { useAsync } from "react-use";
import { useNavigate } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { errorMessage } from "src/helpers/request";
import { App } from "../../layouts/app";
import { Alert, Avatar, Button, ButtonBase, Loading } from "src/components/ui";
import { Presence } from "src/components/profile";
import { EmptyState } from "src/components/empty-state";
import { getUserColor, toThumb } from "src/helpers/name";
import { NearMeOutlined as NearbyIcon, MyLocationRounded as LocationIcon } from "src/components/icons";
import { fetchUsers, getLocation, updateLocation } from "../api";
import { DiscoverFilter } from "./discover-filter";
import { type IFilter } from "../types";
import { type IUser } from "../../user/types";

const defaultFilter: IFilter = {
  distance: 0.5,
  label: [],
};

interface UpdateLocationProps {
  onUpdated(): void;
}

interface ResultsProps {
  filters: IFilter;
  refresh: number;
}

interface ProfileProps {
  user: IUser;
}

function formatDistance(km: number) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${(Math.round(km * 10) / 10).toFixed(1)} km`;
}

function UpdateLocation({ onUpdated }: UpdateLocationProps) {
  const update = useMutation({
    mutationFn: async () => {
      const location = await getLocation();
      await updateLocation(location.coords);
    },
    onSuccess: onUpdated,
  });
  return (
    <div className="flex flex-col items-end">
      <Button variant="outlined" loading={update.isPending} startIcon={<LocationIcon />} onClick={() => update.mutate()}>
        Update location
      </Button>
      {update.error && <span className="mt-1 text-xs text-danger">{errorMessage(update.error)}</span>}
    </div>
  );
}

function Profile({ user }: ProfileProps) {
  const navigate = useNavigate();
  return (
    <ButtonBase
      onClick={() => navigate(`/@/${user._id}`)}
      className="flex! w-full justify-start! gap-4 px-5! py-4! text-left hover:bg-canvas"
    >
      <Avatar
        src={user.photo?.large}
        alt={user.name}
        style={{ backgroundColor: getUserColor(user._id) }}
        className="size-14! shrink-0"
      >
        {toThumb({ name: user.name })}
      </Avatar>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold text-ink">{user.name}</span>
        {user.about && <span className="mt-0.5 block truncate text-sm text-muted">{user.about}</span>}
        <span className="mt-1 flex items-center gap-1.5 text-xs text-muted">
          {user.distance !== undefined && (
            <>
              <span className="font-medium text-ink">{formatDistance(user.distance)} away</span>
              <span aria-hidden>·</span>
            </>
          )}
          <span>
            <Presence user={user} />
          </span>
        </span>
      </span>
    </ButtonBase>
  );
}

function EmptyResults() {
  return (
    <EmptyState
      icon={<NearbyIcon />}
      title="No one nearby yet"
      description="Try a wider distance in filters, or check back later."
    />
  );
}

function Results({ filters, refresh }: ResultsProps) {
  const users = useAsync(() => fetchUsers(filters), [refresh, filters]);
  if (users.loading) {
    return (
      <div className="py-14">
        <Loading />
      </div>
    );
  }
  if (users.error) {
    return (
      <div className="p-5">
        <Alert severity="error">{errorMessage(users.error)}</Alert>
      </div>
    );
  }
  if (!users.value?.length) {
    return <EmptyResults />;
  }
  return (
    <div className="divide-y divide-line">
      {users.value.map((user) => (
        <Profile key={user._id} user={user} />
      ))}
    </div>
  );
}

function DiscoverContent(props: HTMLProps<HTMLDivElement>) {
  const [refresh, setRefresh] = useState(0);
  const [filters, setFilters] = useState<IFilter>(defaultFilter);
  return (
    <div {...props}>
      <div className="mx-auto w-full px-4 py-6 md:py-10">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="hidden md:block">
            <h1 className="m-0 text-2xl font-bold tracking-tight text-ink">Discover</h1>
            <p className="m-0 mt-1 text-sm text-muted">People near you who are open to a chat.</p>
          </div>
          <div className="ml-auto flex items-start gap-2">
            <DiscoverFilter filters={filters} onChange={setFilters} />
            <UpdateLocation onUpdated={() => setRefresh((x) => x + 1)} />
          </div>
        </header>
        <section className="overflow-hidden rounded-2xl border border-line bg-surface">
          <Results filters={filters} refresh={refresh} />
        </section>
      </div>
    </div>
  );
}

export function DiscoverPageDesktop() {
  return <DiscoverContent className="h-full overflow-auto bg-canvas" />;
}

export function DiscoverPage() {
  return (
    <App title="Discover">
      <DiscoverContent className="min-h-0 flex-1 overflow-auto bg-canvas" />
    </App>
  );
}
