import { useEffect, useState } from "react";
import { Link as RouterLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AppBar,
  Avatar,
  Badge,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import LogoutIcon from "@mui/icons-material/Logout";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";
import { useAccess } from "../../hooks/useAccess";
import { watchAccessRequests } from "../../data/access";
import { signOut } from "firebase/auth";
import { auth } from "../../firebase";
import { useColorMode } from "../../theme";
import logo from "../../assets/logo/ftNew.png";

const NAV = [
  { label: "Dashboard", to: "/", icon: <DashboardOutlinedIcon /> },
  { label: "Months", to: "/account", icon: <ReceiptLongOutlinedIcon /> },
  { label: "Cards", to: "/cards", icon: <CreditCardOutlinedIcon /> },
];

const WIDE = 232;
const NARROW = 72;
const COLLAPSED_KEY = "sidebarCollapsed";

// Only admins see this; the badge counts requests waiting for approval
const ACCESS_ITEM = { label: "Access", to: "/admin/access", icon: <HowToRegOutlinedIcon />, badge: true };

const usePendingRequests = (isAdmin) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!isAdmin) return undefined;
    return watchAccessRequests(
      (list) => setCount(list.filter((r) => r.status === "pending").length),
      () => setCount(0)
    );
  }, [isAdmin]);
  return isAdmin ? count : 0;
};

const withBadge = (item, count) =>
  item.badge && count > 0 ? (
    <Badge badgeContent={count} color="error">
      {item.icon}
    </Badge>
  ) : (
    item.icon
  );

const activeIndex = (nav, pathname) => {
  const i = nav.findIndex((item) => item.to !== "/" && pathname.startsWith(item.to));
  return i === -1 ? (pathname === "/" ? 0 : false) : i;
};

const Brand = ({ collapsed }) => (
  <Box
    component={RouterLink}
    to="/"
    sx={{
      display: "flex",
      alignItems: "center",
      gap: 1.25,
      color: "text.primary",
      textDecoration: "none",
      minWidth: 0,
    }}
  >
    <Box component="img" src={logo} alt="" sx={{ width: 32, height: 32, borderRadius: 1.5 }} />
    {!collapsed && (
      <Typography variant="h6" noWrap sx={{ fontWeight: 700 }}>
        Finance Tracker
      </Typography>
    )}
  </Box>
);

const AccountMenu = () => {
  const [anchor, setAnchor] = useState(null);
  const navigate = useNavigate();
  const user = auth.currentUser;
  const name = user?.displayName || "Account";

  const handleSignOut = async () => {
    setAnchor(null);
    await signOut(auth);
    navigate("/login");
  };

  return (
    <>
      <Tooltip title="Account">
        <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label="Account menu">
          <Avatar
            src={user?.photoURL || undefined}
            alt={name}
            sx={{ width: 32, height: 32, fontSize: "0.9rem" }}
            imgProps={{ referrerPolicy: "no-referrer" }}
          >
            {name[0]}
          </Avatar>
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { minWidth: 220, mt: 1 } } }}
      >
        <Box sx={{ px: 2, py: 1.25 }}>
          <Typography variant="subtitle2">{name}</Typography>
          {user?.email && (
            <Typography variant="caption" color="text.secondary">
              {user.email}
            </Typography>
          )}
        </Box>
        <Divider />
        <MenuItem onClick={handleSignOut}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>
    </>
  );
};

const ThemeToggle = () => {
  const { mode, toggle } = useColorMode();
  const label = mode === "dark" ? "Switch to light mode" : "Switch to dark mode";
  return (
    <Tooltip title={label}>
      <IconButton onClick={toggle} aria-label={label}>
        {mode === "dark" ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
      </IconButton>
    </Tooltip>
  );
};

// Layout for every signed-in page: sidebar (desktop) or bottom tabs (mobile),
// a top bar, and the page itself.
const AppShell = () => {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up("md"));
  const { pathname } = useLocation();
  const { isAdmin } = useAccess();
  const pending = usePendingRequests(isAdmin);
  const nav = isAdmin ? [...NAV, ACCESS_ITEM] : NAV;
  const current = activeIndex(nav, pathname);
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(COLLAPSED_KEY) === "true"
  );
  const drawerWidth = collapsed ? NARROW : WIDE;

  const toggleCollapsed = () => {
    localStorage.setItem(COLLAPSED_KEY, String(!collapsed));
    setCollapsed(!collapsed);
  };

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      {desktop && (
        <Drawer
          variant="permanent"
          sx={{
            width: drawerWidth,
            flexShrink: 0,
            "& .MuiDrawer-paper": {
              width: drawerWidth,
              boxSizing: "border-box",
              overflowX: "hidden",
              transition: theme.transitions.create("width"),
              borderRight: `1px solid ${theme.palette.divider}`,
            },
          }}
        >
          <Toolbar sx={{ px: collapsed ? 2.5 : 2.5 }}>
            <Brand collapsed={collapsed} />
          </Toolbar>
          <List component="nav" aria-label="Main" sx={{ px: 1.5, flexGrow: 1 }}>
            {nav.map((item, i) => {
              const button = (
                <ListItemButton
                  key={item.to}
                  component={RouterLink}
                  to={item.to}
                  selected={current === i}
                  aria-current={current === i ? "page" : undefined}
                  sx={{ mb: 0.5, px: 1.5, justifyContent: collapsed ? "center" : "flex-start" }}
                >
                  <ListItemIcon sx={{ minWidth: collapsed ? 0 : 40 }}>{withBadge(item, pending)}</ListItemIcon>
                  {!collapsed && <ListItemText primary={item.label} />}
                </ListItemButton>
              );
              return collapsed ? (
                <Tooltip key={item.to} title={item.label} placement="right">
                  {button}
                </Tooltip>
              ) : (
                button
              );
            })}
          </List>
          <Box sx={{ p: 1.5, display: "flex", justifyContent: collapsed ? "center" : "flex-end" }}>
            <Tooltip title={collapsed ? "Expand sidebar" : "Collapse sidebar"} placement="right">
              <IconButton
                onClick={toggleCollapsed}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
              </IconButton>
            </Tooltip>
          </Box>
        </Drawer>
      )}

      <Box sx={{ flexGrow: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <AppBar position="sticky" elevation={0}>
          <Toolbar sx={{ gap: 1 }}>
            {!desktop && <Brand />}
            <Box sx={{ flexGrow: 1 }} />
            <ThemeToggle />
            <AccountMenu />
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            width: "100%",
            maxWidth: 1200,
            mx: "auto",
            px: { xs: 2, sm: 3, md: 4 },
            pt: { xs: 2, md: 4 },
            // Room for the bottom tab bar on mobile
            pb: { xs: 12, md: 6 },
          }}
        >
          <Outlet />
        </Box>
      </Box>

      {!desktop && (
        <Paper
          elevation={0}
          sx={{
            position: "fixed",
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: (t) => t.zIndex.appBar,
            borderTop: `1px solid ${theme.palette.divider}`,
            pb: "env(safe-area-inset-bottom)",
          }}
        >
          <BottomNavigation component="nav" aria-label="Main" showLabels value={current}>
            {nav.map((item) => (
              <BottomNavigationAction
                key={item.to}
                component={RouterLink}
                to={item.to}
                label={item.label}
                icon={withBadge(item, pending)}
              />
            ))}
          </BottomNavigation>
        </Paper>
      )}
    </Box>
  );
};

export default AppShell;
