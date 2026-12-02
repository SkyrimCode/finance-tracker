import { Box, Card, CardContent, Stack, Typography } from "@mui/material";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";

// KPI tile: label, value and an optional change versus an earlier value.
// delta: { value, text, against, empty }. goodWhenUp: whether a rise is good
// news (income) or bad news (expense); it picks green or red.
const StatTile = ({ label, value, icon, accent = "primary", delta, goodWhenUp = true }) => {
  const hasDelta = delta && Number.isFinite(delta.value) && delta.value !== 0;
  const up = hasDelta && delta.value > 0;
  const good = up === goodWhenUp;

  return (
    <Card sx={{ height: "100%" }}>
      <CardContent sx={{ "&:last-child": { pb: 2 } }}>
        <Stack
          direction="row"
          sx={{ alignItems: "center", justifyContent: "space-between", mb: 1 }}
        >
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            {label}
          </Typography>
          {icon && (
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: 2,
                display: "grid",
                placeItems: "center",
                color: `${accent}.main`,
                bgcolor: (t) => t.palette[accent]?.soft || t.palette.action.hover,
                "& svg": { fontSize: 18 },
              }}
            >
              {icon}
            </Box>
          )}
        </Stack>
        <Typography variant="h5" component="p" sx={{ fontVariantNumeric: "tabular-nums" }}>
          {value}
        </Typography>
        {delta && (
          <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", mt: 0.75, minHeight: 20 }}>
            {hasDelta ? (
              <>
                <Box
                  component="span"
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    color: good ? "success.main" : "error.main",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                  }}
                >
                  {up ? (
                    <ArrowUpwardIcon sx={{ fontSize: 14 }} />
                  ) : (
                    <ArrowDownwardIcon sx={{ fontSize: 14 }} />
                  )}
                  {delta.text}
                </Box>
                <Typography variant="caption" color="text.secondary">
                  vs {delta.against}
                </Typography>
              </>
            ) : (
              <Typography variant="caption" color="text.secondary">
                {delta.empty || `Same as ${delta.against}`}
              </Typography>
            )}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
};

export default StatTile;
