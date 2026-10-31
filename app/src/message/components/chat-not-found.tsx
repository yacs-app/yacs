import { useNavigate } from "react-router";
import { Button } from "src/components/ui";
import { ForumOutlined as ForumIcon } from "src/components/icons";

export function ChatNotFound() {
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-5 flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <ForumIcon fontSize="large" />
      </div>
      <h2 className="text-lg font-semibold text-ink">Chat not found</h2>
      <p className="mt-1.5 max-w-xs text-sm text-muted">This conversation may have been deleted, or the link has expired.</p>
      <Button variant="contained" disableElevation className="mt-6 rounded-full! px-5!" onClick={() => navigate("/")}>
        Back to chats
      </Button>
    </div>
  );
}
