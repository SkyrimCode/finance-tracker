import { Box, CircularProgress, Grid, Skeleton, Stack } from "@mui/material";

// Placeholder shaped like a typical page: header, a row of tiles, a panel.
export const PageSkeleton = ({ tiles = 4 }) => (
  <Box aria-busy="true" aria-label="Loading">
    <Skeleton width={220} height={40} />
    <Skeleton width={320} sx={{ mb: 3 }} />
    {tiles > 0 && (
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {Array.from({ length: tiles }, (_, i) => (
          <Grid key={i} size={{ xs: 6, md: 12 / Math.min(tiles, 4) }}>
            <Skeleton variant="rounded" height={96} />
          </Grid>
        ))}
      </Grid>
    )}
    <Skeleton variant="rounded" height={280} />
  </Box>
);

// Rows of a list while it loads
export const ListSkeleton = ({ rows = 5 }) => (
  <Stack spacing={1.5} aria-busy="true" aria-label="Loading">
    {Array.from({ length: rows }, (_, i) => (
      <Skeleton key={i} variant="rounded" height={56} />
    ))}
  </Stack>
);

// Whole-screen loader, used only before we know who is signed in
export const FullScreenLoader = () => (
  <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
    <CircularProgress aria-label="Loading" />
  </Box>
);
