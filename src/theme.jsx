import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { createTheme, alpha } from "@mui/material/styles";
import { CssBaseline, ThemeProvider, useMediaQuery } from "@mui/material";

// One palette for the whole app. Income, expense and investment colours are
// part of the theme so charts, chips and amounts all agree in both modes.
const palettes = {
  light: {
    mode: "light",
    primary: { main: "#4f46e5", light: "#818cf8", dark: "#3730a3" },
    secondary: { main: "#0d9488" },
    success: { main: "#15803d" },
    error: { main: "#dc2626" },
    warning: { main: "#d97706" },
    info: { main: "#2563eb" },
    income: { main: "#15803d", soft: "#dcfce7" },
    expense: { main: "#dc2626", soft: "#fee2e2" },
    investment: { main: "#7c3aed", soft: "#ede9fe" },
    background: { default: "#f5f6fa", paper: "#ffffff" },
    text: { primary: "#111827", secondary: "#5b6474" },
    divider: "#e5e7eb",
  },
  dark: {
    mode: "dark",
    primary: { main: "#a5b4fc", light: "#c7d2fe", dark: "#6366f1" },
    secondary: { main: "#5eead4" },
    success: { main: "#4ade80" },
    error: { main: "#f87171" },
    warning: { main: "#fbbf24" },
    info: { main: "#60a5fa" },
    income: { main: "#4ade80", soft: "rgba(74, 222, 128, 0.14)" },
    expense: { main: "#f87171", soft: "rgba(248, 113, 113, 0.14)" },
    investment: { main: "#c4b5fd", soft: "rgba(196, 181, 253, 0.14)" },
    background: { default: "#0d1017", paper: "#151922" },
    text: { primary: "#e5e7eb", secondary: "#9aa3b2" },
    divider: "#262c38",
  },
};

const FONT = '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif';

export const buildTheme = (mode) => {
  const palette = palettes[mode];
  return createTheme({
    palette,
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: FONT,
      h4: { fontWeight: 700, fontSize: "1.75rem", letterSpacing: "-0.02em" },
      h5: { fontWeight: 700, fontSize: "1.35rem", letterSpacing: "-0.01em" },
      h6: { fontWeight: 600, fontSize: "1.05rem" },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600, fontSize: "0.85rem" },
      overline: { fontWeight: 600, letterSpacing: "0.08em", lineHeight: 1.6 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { fontFeatureSettings: '"tnum" 1, "cv11" 1' },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { borderRadius: 10, paddingInline: 16 } },
      },
      MuiCard: {
        defaultProps: { variant: "outlined" },
        styleOverrides: {
          root: { borderColor: palette.divider, backgroundImage: "none" },
        },
      },
      MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
      MuiTextField: { defaultProps: { size: "small" } },
      MuiSelect: { defaultProps: { size: "small" } },
      MuiFormControl: { defaultProps: { size: "small" } },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
      MuiTableCell: {
        styleOverrides: {
          root: { borderColor: palette.divider },
          head: {
            fontWeight: 600,
            color: palette.text.secondary,
            fontSize: "0.8rem",
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            "&.Mui-selected": {
              backgroundColor: alpha(palette.primary.main, 0.12),
              color: palette.primary.main,
              "& .MuiListItemIcon-root": { color: palette.primary.main },
            },
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundColor: alpha(palette.background.default, 0.85),
            backdropFilter: "blur(8px)",
            color: palette.text.primary,
            borderBottom: `1px solid ${palette.divider}`,
          },
        },
      },
    },
  });
};

// ---- Light / dark mode --------------------------------------------------

const STORAGE_KEY = "colorMode";
const ColorModeContext = createContext({ mode: "light", toggle: () => {} });

// Follows the system setting until the user picks a mode, which is then
// remembered on this device.
export const ColorModeProvider = ({ children }) => {
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)", {
    noSsr: true,
  });
  const [chosen, setChosen] = useState(() => localStorage.getItem(STORAGE_KEY));
  const mode = chosen || (prefersDark ? "dark" : "light");

  const toggle = useCallback(() => {
    const next = mode === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEY, next);
    setChosen(next);
  }, [mode]);

  const theme = useMemo(() => buildTheme(mode), [mode]);
  const value = useMemo(() => ({ mode, toggle }), [mode, toggle]);

  return (
    <ColorModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline enableColorScheme />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
};

export const useColorMode = () => useContext(ColorModeContext);
