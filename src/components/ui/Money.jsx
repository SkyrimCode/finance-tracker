import { Box } from "@mui/material";
import { convertToInr } from "../../utils/genericUtils";

const SIGN = { income: "+", expense: "−", investment: "" };

// An amount in rupees, coloured by type (income / expense / investment).
const Money = ({ value, type, signed = false, sx, ...rest }) => (
  <Box
    component="span"
    sx={{
      fontVariantNumeric: "tabular-nums",
      fontWeight: 600,
      color: type ? `${type}.main` : "text.primary",
      whiteSpace: "nowrap",
      ...sx,
    }}
    {...rest}
  >
    {signed && type ? SIGN[type] : ""}
    {convertToInr(value || 0)}
  </Box>
);

export default Money;
