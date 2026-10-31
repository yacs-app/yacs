import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { App } from "src/layouts/app";
import { Alert, Button, Loading, Chip, Divider, Time, Center, Card, CardContent, Image } from "src/components/ui";
import type { IPhoto } from "src/user/types";
import axios from "axios";
import { useConnect } from "src/conversation/conversation-hooks";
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
    <div className="h-full py-4">
      <Center className="h-85">
        <Image
          className="w-62.5 rounded-full border-5 border-surface shadow-[2px_2px_5px_rgb(0_0_0/0.3)]"
          alt={user.name}
          src={user.photo?.large ?? defaultAvatar}
        />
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
              <Divider className="my-2!" />
              <div>{user.about}</div>
            </>
          )}
          {Boolean(user.label?.length) && (
            <>
              <Divider className="my-2!" />
              <div className="flex flex-wrap gap-2">
                {user.label!.map((label) => (
                  <Chip label={label} key={label} />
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
