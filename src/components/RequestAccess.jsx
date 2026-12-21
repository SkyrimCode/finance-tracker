import { useState } from "react";
import { signOut } from "firebase/auth";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import HourglassTopRoundedIcon from "@mui/icons-material/HourglassTopRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { auth } from "../firebase";
import { requestAccess } from "../data/access";
import { dayLabel } from "../utils/genericUtils";
import logo from "../assets/logo/ftNew.png";

const COPY = {
  none: {
    title: "Request access",
    body: "Finance Tracker is invite-only. Send a request and an admin will review it.",
  },
  pending: {
    title: "Request sent",
    body: "An admin will review it. This page opens the app by itself once you're approved.",
  },
  rejected: {
    title: "Request declined",
    body: "An admin declined your request. You can send a new one.",
  },
  revoked: {
    title: "Access removed",
    body: "An admin removed your access. You can ask for it again.",
  },
};

// Shown to a signed-in account that isn't approved yet.
const RequestAccess = ({ user, request, approver }) => {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const status = request?.status && COPY[request.status] ? request.status : "none";
  const canRequest = status !== "pending";
  const copy = COPY[status];

  const send = async (e) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      await requestAccess(user, message);
      setMessage("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Box sx={{ minHeight: "100dvh", display: "grid", placeItems: "center", px: 2, bgcolor: "background.default" }}>
      <Card sx={{ width: "100%", maxWidth: 440 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2.5}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <Box component="img" src={logo} alt="" sx={{ width: 36, height: 36, borderRadius: 1.5 }} />
              <Typography variant="subtitle1">Finance Tracker</Typography>
            </Stack>

            <Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.75 }}>
                {status === "pending" ? (
                  <HourglassTopRoundedIcon color="warning" fontSize="small" />
                ) : (
                  <LockOutlinedIcon color="action" fontSize="small" />
                )}
                <Typography variant="h5" component="h1">
                  {copy.title}
                </Typography>
              </Stack>
              <Typography color="text.secondary">{copy.body}</Typography>
            </Box>

            <Box sx={{ px: 1.5, py: 1, borderRadius: 2, bgcolor: "action.hover" }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {user.displayName || user.email}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {user.email}
                {status === "pending" && request.requestedAt && ` · asked ${dayLabel(request.requestedAt)}`}
              </Typography>
            </Box>

            {status === "pending" && approver?.email && (
              <Typography variant="body2" color="text.secondary">
                Waiting for <b>{approver.email}</b> to approve.
              </Typography>
            )}

            {canRequest && (
              <Stack component="form" spacing={2} onSubmit={send}>
                {/* Fixed by the app (settings/approver); requesters can't pick */}
                <TextField
                  label="Approver"
                  value={approver?.email || "Finance Tracker admin"}
                  slotProps={{
                    input: {
                      readOnly: true,
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlinedIcon fontSize="small" />
                        </InputAdornment>
                      ),
                    },
                  }}
                  helperText="Every request goes to this admin."
                  disabled
                />
                <TextField
                  label="Message for the admin (optional)"
                  placeholder="Who you are, why you'd like access"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  multiline
                  minRows={2}
                  slotProps={{ htmlInput: { maxLength: 300 } }}
                />
                {error && <Alert severity="error">{error}</Alert>}
                <Button type="submit" variant="contained" disabled={sending}>
                  {sending ? "Sending…" : status === "none" ? "Request access" : "Request again"}
                </Button>
              </Stack>
            )}

            <Button color="inherit" onClick={() => signOut(auth)} sx={{ alignSelf: "center", color: "text.secondary" }}>
              Use a different account
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};

export default RequestAccess;
