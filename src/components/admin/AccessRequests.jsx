import { useEffect, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Card,
  CardHeader,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  List,
  ListItem,
  Stack,
  Typography,
} from "@mui/material";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import { ListSkeleton } from "../ui/Loading";
import { approveRequest, rejectRequest, revokeAccess, watchAccessRequests } from "../../data/access";
import { useAccess } from "../../hooks/useAccess";
import { useToast } from "../../context/ToastContext";
import { dayLabel } from "../../utils/genericUtils";

const STATUS_CHIP = {
  approved: { label: "Member", color: "success" },
  rejected: { label: "Declined", color: "default" },
  revoked: { label: "Removed", color: "default" },
};

const DECIDED = { approved: "Approved", rejected: "Declined", revoked: "Removed" };

const Person = ({ request, children, chip }) => (
  <ListItem
    sx={{
      py: 1.5,
      gap: { xs: 1, sm: 2 },
      flexDirection: { xs: "column", sm: "row" },
      alignItems: { xs: "stretch", sm: "flex-start" },
    }}
  >
    <Stack direction="row" spacing={2} sx={{ flexGrow: 1, minWidth: 0, alignItems: "flex-start" }}>
      <Avatar sx={{ width: 36, height: 36, fontSize: "0.9rem", bgcolor: "primary.main", flexShrink: 0 }}>
        {(request.name || request.email || "?").charAt(0).toUpperCase()}
      </Avatar>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Typography sx={{ fontWeight: 600 }} noWrap>
            {request.name || request.email}
          </Typography>
          {chip}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
          {request.email}
          {request.requestedAt && ` · asked ${dayLabel(request.requestedAt)}`}
        </Typography>
        {request.message && (
          <Typography variant="body2" sx={{ mt: 0.75, whiteSpace: "pre-wrap" }}>
            “{request.message}”
          </Typography>
        )}
        {request.decidedBy && request.status !== "pending" && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
            {DECIDED[request.status] || request.status} by {request.decidedBy}
            {request.decidedAt && ` on ${dayLabel(request.decidedAt)}`}
          </Typography>
        )}
      </Box>
    </Stack>
    <Stack direction="row" spacing={1} sx={{ flexShrink: 0, justifyContent: "flex-end" }}>
      {children}
    </Stack>
  </ListItem>
);

const Section = ({ title, subheader, items, render, footer }) =>
  (items.length > 0 || footer) && (
    <Card sx={{ mb: 3 }}>
      <CardHeader
        title={title}
        subheader={subheader}
        slotProps={{ title: { variant: "h6", component: "h2" } }}
      />
      <Divider />
      <List disablePadding>
        {items.map((r, i) => (
          <Box key={r.uid}>
            {i > 0 && <Divider component="li" />}
            {render(r)}
          </Box>
        ))}
      </List>
      {footer && (
        <>
          {items.length > 0 && <Divider />}
          <Box sx={{ px: 1, py: 0.5 }}>{footer}</Box>
        </>
      )}
    </Card>
  );

// Declined and removed entries older than this are tucked away
const RECENT_MS = 7 * 24 * 60 * 60 * 1000;

// Admins only: approve or decline requests, remove members. Requests are
// addressed to the default approver (settings/approver), but any admin can act.
const AccessRequests = () => {
  const { user, isAdmin: canDecide } = useAccess();
  const { showToast } = useToast();
  const [requests, setRequests] = useState(null);
  const [busy, setBusy] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [showOlder, setShowOlder] = useState(false);
  const [now] = useState(() => Date.now());

  useEffect(
    () =>
      watchAccessRequests(setRequests, (error) => {
        showToast(error.message, "error");
        setRequests([]);
      }),
    [showToast]
  );

  const act = async (action, request, done) => {
    setBusy(request.uid);
    try {
      await action(request.uid, user);
      showToast(done);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setBusy(null);
    }
  };

  if (requests === null) {
    return (
      <>
        <PageHeader title="Access" subtitle="Approve who can use Finance Tracker." />
        <Card>
          <ListSkeleton rows={3} />
        </Card>
      </>
    );
  }

  const pending = requests.filter((r) => r.status === "pending");
  const members = requests.filter((r) => r.status === "approved");
  const past = requests.filter((r) => r.status === "rejected" || r.status === "revoked");
  const isRecent = (r) => r.decidedAt && now - Date.parse(r.decidedAt) < RECENT_MS;
  const olderCount = past.filter((r) => !isRecent(r)).length;

  return (
    <>
      <PageHeader title="Access" subtitle="Approve who can use Finance Tracker." />

      {!requests.length && (
        <Card>
          <EmptyState
            icon={<HowToRegOutlinedIcon />}
            title="No requests yet"
            description="When someone signs in and asks for access, they show up here."
          />
        </Card>
      )}

      <Section
        title={`Waiting for approval (${pending.length})`}
        subheader="They can sign in but can't see or save anything until approved."
        items={pending}
        render={(r) => (
          <Person request={r}>
            {canDecide && (
              <>
                <Button
                  color="inherit"
                  disabled={busy === r.uid}
                  onClick={() => act(rejectRequest, r, "Request declined")}
                >
                  Decline
                </Button>
                <Button
                  variant="contained"
                  disabled={busy === r.uid}
                  onClick={() => act(approveRequest, r, `${r.name || r.email} approved`)}
                >
                  Approve
                </Button>
              </>
            )}
          </Person>
        )}
      />

      <Section
        title={`Members (${members.length})`}
        subheader="Approved accounts. Admins aren't listed; they always have access."
        items={members}
        render={(r) => (
          <Person request={r} chip={<Chip size="small" {...STATUS_CHIP.approved} />}>
            {canDecide && (
              <Button color="error" disabled={busy === r.uid} onClick={() => setConfirmRemove(r)}>
                Remove
              </Button>
            )}
          </Person>
        )}
      />

      <Section
        title="Declined and removed"
        subheader={olderCount && !showOlder ? "From the last 7 days." : undefined}
        items={showOlder ? past : past.filter(isRecent)}
        footer={
          olderCount > 0 && (
            <Button size="small" color="inherit" onClick={() => setShowOlder((v) => !v)} sx={{ color: "text.secondary" }}>
              {showOlder ? "Hide older" : `Show ${olderCount} older`}
            </Button>
          )
        }
        render={(r) => (
          <Person request={r} chip={<Chip size="small" {...STATUS_CHIP[r.status]} />}>
            {canDecide && (
              <Button
                disabled={busy === r.uid}
                onClick={() => act(approveRequest, r, `${r.name || r.email} approved`)}
              >
                Approve
              </Button>
            )}
          </Person>
        )}
      />

      <Dialog open={Boolean(confirmRemove)} onClose={() => setConfirmRemove(null)}>
        <DialogTitle>Remove {confirmRemove?.name || confirmRemove?.email}?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            They won&apos;t be able to open the app. Their data is kept, and they can ask for access again.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={() => setConfirmRemove(null)}>
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              const r = confirmRemove;
              setConfirmRemove(null);
              act(revokeAccess, r, `${r.name || r.email} removed`);
            }}
          >
            Remove
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default AccessRequests;
