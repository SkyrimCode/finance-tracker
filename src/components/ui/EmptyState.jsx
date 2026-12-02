import { Box, Typography } from "@mui/material";

// Placeholder for a section or page with nothing to show yet.
const EmptyState = ({ icon, title, description, action, compact = false }) => (
  <Box sx={{ textAlign: "center", py: compact ? 4 : 8, px: 2, color: "text.secondary" }}>
    {icon && (
      <Box
        sx={{
          mx: "auto",
          mb: 2,
          width: 56,
          height: 56,
          borderRadius: "50%",
          display: "grid",
          placeItems: "center",
          bgcolor: "action.hover",
          "& svg": { fontSize: 28 },
        }}
      >
        {icon}
      </Box>
    )}
    <Typography variant="subtitle1" color="text.primary">
      {title}
    </Typography>
    {description && (
      <Typography variant="body2" sx={{ mt: 0.5, maxWidth: 380, mx: "auto" }}>
        {description}
      </Typography>
    )}
    {action && <Box sx={{ mt: 2.5 }}>{action}</Box>}
  </Box>
);

export default EmptyState;
