import { forwardRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import type { AppState } from "../../store";
import type { IConversation } from "../types";

import type { IUser } from "../../user/types";
import Group from "./group";
import styled from "@emotion/styled";
import { Text } from "src/ui";
import { avatarMale as defaultAvatar } from "../../user/assets";
import { Time, Dialog, IconButton, Divider, Card, Alert, CardContent, useMediaQuery, useTheme } from "src/ui";
import { Close as IconClose } from "src/ui/icons";
import { useSelector } from "react-redux";
import { ResponsiveApp } from "src/layouts/responsive-app";
import { useScreen } from "src/hooks";
import type { ConversationParams } from "src/route-params";

const Photo = styled.img`
  align-self: center;
  border-radius: 50%;
  width: 250px;
  border: 5px solid #fff;
  box-shadow: 2px 2px 5px rgba(0, 0, 0, 0.3);
`;

interface IChatProps {
  conversation: IConversation;
}

function Chat(props: IChatProps) {
  const conversation = props.conversation;
  const user = conversation.user;
  const [fullscreen, setFullscreen] = useState(false);
  const theme = useTheme();
  const fs = useMediaQuery(theme.breakpoints.down("sm"));
  return (
    <div>
      <br />
      <div className="text-center">
        <Photo onClick={() => setFullscreen(true)} alt={user?.name} src={conversation.user?.photo?.large ?? defaultAvatar} />
      </div>
      <div>
        <strong>{conversation.user?.name}</strong>
      </div>
      {conversation.user?.about && (
        <>
          <Divider style={{ margin: "10px 0" }} />
          <div>
            <Text>{conversation.user.about}</Text>
          </div>
        </>
      )}
      <Divider style={{ margin: "10px 0" }} />
      <div>
        Created at&nbsp;
        <Time value={conversation.createdAt} />
      </div>

      {conversation.user?.photo?.large && (
        <Dialog
          fullScreen={fs}
          paperProps={{ style: { background: "transparent", justifyContent: "center" } }}
          open={fullscreen}
          onClose={() => setFullscreen(false)}
        >
          <IconButton onClick={() => setFullscreen(false)} style={{ position: "fixed", right: 20, top: 20 }}>
            <IconClose />
          </IconButton>
          <div>
            <img style={{ maxWidth: "100%" }} alt={conversation.user.name} src={conversation.user?.photo?.large} />
          </div>
        </Dialog>
      )}
    </div>
  );
}

export const DetailsPage = forwardRef<HTMLElement>(function Details({}, ref) {
  const isPhone = useScreen("mobile");
  const params = useParams<ConversationParams>();
  const navigate = useNavigate();
  function handleBack() {
    navigate(-1);
  }
  const conversations = useSelector<AppState, IConversation[]>((state) => state.conversation.data);
  const conversation = useSelector<AppState, IConversation | undefined>((state) =>
    state.conversation.data.find((c) => c._id === params.conversation),
  );
  const user = useSelector<AppState, IUser>((state) => state.auth.user as IUser);
  if (!conversation) {
    return (
      <ResponsiveApp title="Conversation" onBack={handleBack}>
        <Alert severity="error">Invalid conversation</Alert>
      </ResponsiveApp>
    );
  }

  return (
    <>
      <ResponsiveApp
        ref={ref}
        title={conversation.isGroup ? conversation.name : (conversation.user?.name ?? "No Name")}
        onBack={handleBack}
      >
        {conversation.isGroup ? (
          <Group user={user} conversations={conversations} conversation={conversation} />
        ) : isPhone ? (
          <Card>
            <CardContent>
              <Chat conversation={conversation} />
            </CardContent>
          </Card>
        ) : (
          <Chat conversation={conversation} />
        )}
      </ResponsiveApp>
    </>
  );
});
