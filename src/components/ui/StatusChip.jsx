import { Chip } from "@mui/material";

// Chip colour for each bill status tone (from getBillStatus)
const TONES = {
  none: "default",
  paid: "success",
  overdue: "error",
  urgent: "error",
  soon: "warning",
  later: "info",
};

const StatusChip = ({ status, size = "small", ...rest }) => {
  if (!status?.label) return null;
  return (
    <Chip
      size={size}
      label={status.label}
      color={TONES[status.tone] || "default"}
      variant={status.tone === "none" ? "outlined" : "filled"}
      {...rest}
    />
  );
};

export default StatusChip;
