import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithPopup } from "firebase/auth";
import { Alert, Box, Button, Card, CardContent, Link, Stack, Typography } from "@mui/material";
import GoogleIcon from "@mui/icons-material/Google";
import { auth, googleAuthProvider } from "../firebase";
import logo from "../assets/logo/ftNew.png";

const Login = () => {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const handleSignIn = async () => {
    setBusy(true);
    setError(null);
    try {
      // Firebase keeps the session itself; don't copy the user (it holds
      // the refresh token) anywhere else
      await signInWithPopup(auth, googleAuthProvider);
      navigate("/");
    } catch (err) {
      console.error(err);
      if (err?.code !== "auth/popup-closed-by-user") {
        setError("Sign-in didn't complete. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        px: 2,
        background: (t) =>
          `radial-gradient(circle at 20% 10%, ${t.palette.primary.main}22, transparent 45%), ${t.palette.background.default}`,
      }}
    >
      <Card sx={{ width: "100%", maxWidth: 400 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={3} sx={{ alignItems: "center", textAlign: "center" }}>
            <Box component="img" src={logo} alt="" sx={{ width: 56, height: 56, borderRadius: 3 }} />
            <Box>
              <Typography variant="h5" component="h1">
                Finance Tracker
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                Income, spending, investments and card bills in one place.
              </Typography>
            </Box>
            {error && (
              <Alert severity="error" sx={{ width: "100%" }}>
                {error}
              </Alert>
            )}
            <Button
              fullWidth
              size="large"
              variant="contained"
              startIcon={<GoogleIcon />}
              onClick={handleSignIn}
              disabled={busy}
            >
              {busy ? "Signing in…" : "Continue with Google"}
            </Button>
            {/* Required wording when the reCAPTCHA badge is hidden (index.css) */}
            <Typography variant="caption" color="text.secondary">
              This site is protected by reCAPTCHA and the Google{" "}
              <Link href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">
                Terms of Service
              </Link>{" "}
              apply.
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Login;
