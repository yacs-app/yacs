import { useState } from "react";
import { App } from "../../layouts/app";
import {
  Center,
  Loading,
  Alert,
  Avatar,
  CircularProgress,
  IconButton,
  List,
  ListItemAvatar,
  ListItemText,
  Time,
  ListItemButton,
} from "@yacs/ui";
import { LocationOn } from "@yacs/ui/icons";
import { fetchUsers, getLocation, updateLocation } from "../discover.api";
import { useAsync } from "react-use";
import { useNavigate } from "react-router";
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
    return <EmptyDiscoverLanding />;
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
    router(`/@/${user._id}`);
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

function EmptyDiscoverLanding() {
  return (
    <Center
      style={{
        padding: "3rem 2rem",
        textAlign: "center",
        background: "radial-gradient(ellipse at center, rgba(120, 119, 198, 0.03) 0%, transparent 70%)",
        minHeight: "60vh",
        display: "flex",
        alignItems: "center",
      }}
    >
      <div
        style={{
          maxWidth: "480px",
          margin: "0 auto",
          transform: "translateY(-20px)",
        }}
      >
        <div
          style={{
            fontSize: "5rem",
            marginBottom: "1.5rem",
            filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.1))",
            animation: "float 3s ease-in-out infinite",
          }}
        >
          ✨
        </div>

        <h1
          style={{
            fontSize: "2.2rem",
            fontWeight: "700",
            margin: "0 0 1.5rem 0",
            background: "linear-gradient(135deg, #ff6b6b 0%, #ee5a24 25%, #5f27cd 50%, #00d2d3 75%, #ff9ff3 100%)",
            backgroundSize: "300% 300%",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            animation: "gradientShift 4s ease infinite",
            letterSpacing: "-0.02em",
          }}
        >
          Your Vibe Tribe Awaits
        </h1>

        <p
          style={{
            color: "#555",
            lineHeight: "1.7",
            marginBottom: "3rem",
            fontSize: "1.1rem",
            fontWeight: "400",
            opacity: "0.8",
          }}
        >
          The radar is quiet for now, but magic happens when you least expect it.
          <br />
          <span
            style={{
              background: "linear-gradient(45deg, #ff6b6b, #5f27cd)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              fontWeight: "600",
            }}
          >
            Expand your radius or check back soon! ⚡
          </span>
        </p>

        <div
          style={{
            display: "flex",
            gap: "2.5rem",
            justifyContent: "center",
            marginTop: "3rem",
          }}
        >
          {[
            { emoji: "🔥", label: "Ignite", color: "#ff6b6b" },
            { emoji: "💫", label: "Connect", color: "#5f27cd" },
            { emoji: "⚡", label: "Spark", color: "#00d2d3" },
          ].map((item, index) => (
            <div
              key={item.label}
              style={{
                textAlign: "center",
                animation: `fadeInUp 0.8s ease ${index * 0.2}s both`,
              }}
            >
              <div
                style={{
                  fontSize: "2.5rem",
                  marginBottom: "0.8rem",
                  transition: "transform 0.3s ease",
                  cursor: "pointer",
                  filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.1))",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.2) rotate(10deg)")}
                onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1) rotate(0deg)")}
              >
                {item.emoji}
              </div>
              <div
                style={{
                  fontSize: "0.95rem",
                  color: item.color,
                  fontWeight: "600",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                {item.label}
              </div>
            </div>
          ))}
        </div>

        <style>{`
          @keyframes float {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-10px); }
          }

          @keyframes gradientShift {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }

          @keyframes fadeInUp {
            0% {
              opacity: 0;
              transform: translateY(30px);
            }
            100% {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}</style>
      </div>
    </Center>
  );
}
