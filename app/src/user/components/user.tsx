import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { App } from "src/layouts/app";
import { Alert, Button, Loading, Chip, Divider, Time, Center, Card, CardContent } from "src/ui";
import type { IPhoto } from "src/user/types";
import axios from "axios";
import { useConnect } from "src/conversation/conversation-hooks";
import styled from "@emotion/styled";
import { avatarMale as defaultAvatar } from "../assets";
import type { UserParams } from "src/route-params";

interface PublicProfile {
  _id: string;
  name: string;
  lastSeen: string;
  about?: string;
  label?: string[];
  photo?: IPhoto;
}

async function fetchUser(id: string) {
  const { data } = await axios.get<PublicProfile>(`/api/users/${id}`);
  return data;
}

export function UserPage() {
  const params = useParams<UserParams>();
  const {
    data: user,
    isPending,
    error,
  } = useQuery({
    queryKey: ["user", params.user],
    queryFn: () => fetchUser(params.user!),
    enabled: Boolean(params.user),
  });
  if (error) {
    return (
      <App>
        <Alert severity="error">{error.message}</Alert>
      </App>
    );
  }
  return <App>{isPending ? <Loading /> : <UserDetail user={user} />}</App>;
}

interface UserDetailProps {
  user: PublicProfile;
}

const Photo = styled.img`
  align-self: center;
  border-radius: 50%;
  width: 250px;
  border: 5px solid #fff;
  box-shadow: 2px 2px 5px rgba(0, 0, 0, 0.3);
`;
function UserDetail({ user }: UserDetailProps) {
  const [connect, isLoading] = useConnect();
  const navigate = useNavigate();
  async function handleConnect() {
    try {
      const conversation = await connect(user._id);
      navigate(`/${conversation._id}`);
    } catch (err: any) {
      alert(err.message);
    }
  }
  return (
    <div style={{ height: "100%", padding: "1rem 0" }}>
      <Center style={{ height: "340px" }}>
        <Photo alt={user?.name} src={user.photo?.large ?? defaultAvatar} />
      </Center>
      <br />
      <Card>
        <CardContent>
          <h2>{user.name}</h2>
          <div>
            Last seen: <Time value={user.lastSeen} />
          </div>
          {user.about && (
            <>
              <Divider style={{ margin: "0.5rem 0" }} />
              <div>{user.about}</div>
            </>
          )}
          {user.label && (
            <>
              <Divider style={{ margin: "0.5rem 0" }} />
              <div style={{ margin: "0 -0.25rem" }}>
                {user.label?.map((label) => (
                  <Chip style={{ margin: "0.25rem" }} label={label} key={label} />
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
      <br />
      <Card>
        <CardContent>
          <Button loading={isLoading} onClick={handleConnect}>
            Chat
          </Button>
          <Button color="warning">Block</Button>
        </CardContent>
      </Card>
    </div>
  );
}
