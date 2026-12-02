import { Box, ButtonBase, LinearProgress, Stack, Typography } from "@mui/material";
import { bankFor } from "../../data/banks";
import { convertToInr } from "../../utils/genericUtils";
import { formatDueDate } from "../../utils/cardUtils";

// A credit-card-shaped tile in the bank's colours, showing the current bill.
// status: result of getBillStatus(card). onClick makes it a button.
const CardTile = ({ card, status, onClick }) => {
  const bank = bankFor(card.bankName);
  const [from, to] = bank.colors;
  const hasBill = status.bill > 0;
  const paidPct = hasBill ? Math.min(100, (status.paid / status.bill) * 100) : 0;
  const settled = status.tone === "paid";

  const content = (
    <Box
      sx={{
        width: "100%",
        aspectRatio: "1.586",
        minHeight: 180,
        borderRadius: 4,
        p: 2.5,
        color: "#fff",
        background: `linear-gradient(135deg, ${from} 0%, ${to} 100%)`,
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        textAlign: "left",
        boxShadow: "0 6px 20px rgba(15, 23, 42, 0.18)",
        "&::after": {
          content: '""',
          position: "absolute",
          width: "70%",
          height: "140%",
          right: "-25%",
          top: "-20%",
          borderRadius: "50%",
          background: "rgba(255,255,255,0.08)",
        },
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", zIndex: 1 }}>
        <Box
          component="img"
          src={bank.logo}
          alt=""
          sx={{ width: 36, height: 36, borderRadius: 1.5, bgcolor: "#fff", p: 0.5, objectFit: "contain" }}
        />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" noWrap sx={{ lineHeight: 1.2 }}>
            {card.cardName || "Card"}
          </Typography>
          <Typography variant="caption" noWrap sx={{ opacity: 0.8 }}>
            {card.bankName}
          </Typography>
        </Box>
      </Stack>

      <Box sx={{ flexGrow: 1 }} />

      <Box sx={{ zIndex: 1 }}>
        <Typography variant="caption" sx={{ opacity: 0.8 }}>
          {hasBill ? (settled ? "Bill paid" : "Current bill") : "No bill entered"}
        </Typography>
        <Stack direction="row" sx={{ alignItems: "baseline", justifyContent: "space-between", gap: 1 }}>
          <Typography variant="h5" component="p" sx={{ fontVariantNumeric: "tabular-nums" }}>
            {convertToInr(status.bill, { decimals: 0 })}
          </Typography>
          {status.label && (
            <Box
              component="span"
              sx={{
                px: 1,
                py: 0.25,
                borderRadius: 999,
                fontSize: "0.75rem",
                fontWeight: 600,
                whiteSpace: "nowrap",
                bgcolor:
                  status.tone === "overdue" || status.tone === "urgent"
                    ? "#fee2e2"
                    : status.tone === "paid"
                      ? "#dcfce7"
                      : "rgba(255,255,255,0.2)",
                color:
                  status.tone === "overdue" || status.tone === "urgent"
                    ? "#991b1b"
                    : status.tone === "paid"
                      ? "#166534"
                      : "#fff",
              }}
            >
              {status.label}
            </Box>
          )}
        </Stack>
        {hasBill && (
          <LinearProgress
            variant="determinate"
            value={paidPct}
            aria-label="Share of bill paid"
            sx={{
              mt: 1,
              height: 5,
              borderRadius: 3,
              bgcolor: "rgba(255,255,255,0.25)",
              "& .MuiLinearProgress-bar": { bgcolor: "#fff" },
            }}
          />
        )}
        <Typography variant="caption" sx={{ display: "block", mt: 0.75, opacity: 0.8 }}>
          {status.dueDate ? `Due ${formatDueDate(status.dueDate)}` : "Set statement and due days"}
          {hasBill && !settled && status.paid > 0 && ` · ${convertToInr(status.paid, { decimals: 0 })} paid`}
        </Typography>
      </Box>
    </Box>
  );

  if (!onClick) return content;
  return (
    <ButtonBase
      onClick={onClick}
      focusRipple
      aria-label={`${card.cardName || card.bankName}: ${status.label || "open"}`}
      sx={{
        width: "100%",
        borderRadius: 4,
        display: "block",
        transition: "transform 0.15s",
        "&:hover": { transform: "translateY(-2px)" },
        "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: 2 },
      }}
    >
      {content}
    </ButtonBase>
  );
};

export default CardTile;
