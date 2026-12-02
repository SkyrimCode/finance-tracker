import { Box, Breadcrumbs, Link, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

// Title row shared by every page: breadcrumbs, title, subtitle and actions.
// crumbs: [{ label, to }]; the last one is the current page and has no link.
const PageHeader = ({ title, subtitle, crumbs, actions }) => (
  <Box sx={{ mb: 3 }}>
    {crumbs?.length > 0 && (
      <Breadcrumbs separator="›" sx={{ mb: 1, fontSize: "0.85rem" }}>
        {crumbs.map((crumb, i) =>
          crumb.to && i < crumbs.length - 1 ? (
            <Link
              key={crumb.label}
              component={RouterLink}
              to={crumb.to}
              underline="hover"
              color="text.secondary"
            >
              {crumb.label}
            </Link>
          ) : (
            <Typography key={crumb.label} color="text.primary" fontSize="inherit">
              {crumb.label}
            </Typography>
          )
        )}
      </Breadcrumbs>
    )}
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={2}
      sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h4" component="h1">
          {title}
        </Typography>
        {subtitle && (
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && (
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0, flexWrap: "wrap" }}>
          {actions}
        </Stack>
      )}
    </Stack>
  </Box>
);

export default PageHeader;
