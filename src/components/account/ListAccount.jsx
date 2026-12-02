import { useMemo, useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Card,
  Chip,
  Grid,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import Money from "../ui/Money";
import StatTile from "../ui/StatTile";
import { PageSkeleton } from "../ui/Loading";
import { useMonthRows } from "../../hooks/useData";
import { convertToInr, monthShortLabel } from "../../utils/genericUtils";

const ALL = "all";

const saved = (row) => row.cumulativeIncome - row.cumulativeExpense;
const rateOf = (row) =>
  row.cumulativeIncome > 0 ? Math.max(0, Math.min(100, (saved(row) / row.cumulativeIncome) * 100)) : 0;

const SavingsBar = ({ row }) => (
  <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 120 }}>
    <LinearProgress
      variant="determinate"
      value={rateOf(row)}
      color={saved(row) >= 0 ? "success" : "error"}
      sx={{ flexGrow: 1, height: 6, borderRadius: 3 }}
      aria-label="Savings rate"
    />
    <Typography variant="caption" color="text.secondary" sx={{ minWidth: 32, textAlign: "right" }}>
      {row.cumulativeIncome > 0 ? `${Math.round((saved(row) / row.cumulativeIncome) * 100)}%` : "—"}
    </Typography>
  </Stack>
);

export default function ListAccount() {
  const { rows, loading } = useMonthRows();
  const navigate = useNavigate();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up("md"));

  const years = useMemo(
    () => [...new Set(rows.map((r) => r.id.slice(0, 4)))].sort((a, b) => b - a),
    [rows]
  );
  const [picked, setPicked] = useState(null);
  const year = picked ?? years[0] ?? ALL;

  // Newest month first
  const shown = useMemo(
    () => rows.filter((r) => year === ALL || r.id.startsWith(year)).slice().reverse(),
    [rows, year]
  );
  const totals = shown.reduce(
    (t, r) => ({
      income: t.income + r.cumulativeIncome,
      expense: t.expense + r.cumulativeExpense,
      investment: t.investment + r.cumulativeInvestment,
    }),
    { income: 0, expense: 0, investment: 0 }
  );

  if (loading) return <PageSkeleton tiles={4} />;

  const newButton = (
    <Button component={RouterLink} to="/account/new" variant="contained" startIcon={<AddIcon />}>
      New month
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Months"
        subtitle="Each month's income, spending and investments."
        actions={newButton}
      />

      {!rows.length ? (
        <Card>
          <EmptyState
            icon={<ReceiptLongOutlinedIcon />}
            title="No months yet"
            description="Add a month to start tracking where your money goes."
            action={newButton}
          />
        </Card>
      ) : (
        <>
          <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: "wrap", rowGap: 1 }} role="group" aria-label="Year">
            {years.map((y) => (
              <Chip
                key={y}
                label={y}
                onClick={() => setPicked(y)}
                color={year === y ? "primary" : "default"}
                variant={year === y ? "filled" : "outlined"}
                aria-pressed={year === y}
              />
            ))}
            <Chip
              label="All years"
              onClick={() => setPicked(ALL)}
              color={year === ALL ? "primary" : "default"}
              variant={year === ALL ? "filled" : "outlined"}
              aria-pressed={year === ALL}
            />
          </Stack>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: "Income", value: totals.income, accent: "income" },
              { label: "Spending", value: totals.expense, accent: "expense" },
              { label: "Invested", value: totals.investment, accent: "investment" },
              { label: "Saved", value: totals.income - totals.expense, accent: "primary" },
            ].map((t) => (
              <Grid key={t.label} size={{ xs: 6, md: 3 }}>
                <StatTile
                  label={`${t.label}${year === ALL ? "" : ` in ${year}`}`}
                  value={convertToInr(t.value, { decimals: 0 })}
                  accent={t.accent}
                />
              </Grid>
            ))}
          </Grid>

          {desktop ? (
            <Card>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Month</TableCell>
                    <TableCell align="right">Income</TableCell>
                    <TableCell align="right">Spending</TableCell>
                    <TableCell align="right">Invested</TableCell>
                    <TableCell align="right">Saved</TableCell>
                    <TableCell>Savings rate</TableCell>
                    <TableCell padding="checkbox" />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {shown.map((row) => (
                    <TableRow
                      key={row.id}
                      hover
                      onClick={() => navigate(`/account/${row.id}`)}
                      sx={{ cursor: "pointer", "&:last-child td": { border: 0 } }}
                    >
                      <TableCell>
                        <Typography
                          component={RouterLink}
                          to={`/account/${row.id}`}
                          onClick={(e) => e.stopPropagation()}
                          sx={{ fontWeight: 600, color: "text.primary", textDecoration: "none" }}
                        >
                          {monthShortLabel(row.id)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Money value={row.cumulativeIncome} type="income" />
                      </TableCell>
                      <TableCell align="right">
                        <Money value={row.cumulativeExpense} type="expense" />
                      </TableCell>
                      <TableCell align="right">
                        <Money value={row.cumulativeInvestment} type="investment" />
                      </TableCell>
                      <TableCell align="right">
                        <Money value={saved(row)} />
                      </TableCell>
                      <TableCell>
                        <SavingsBar row={row} />
                      </TableCell>
                      <TableCell padding="checkbox">
                        <ChevronRightIcon color="action" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          ) : (
            <Stack spacing={1.5}>
              {shown.map((row) => (
                <Card
                  key={row.id}
                  component={RouterLink}
                  to={`/account/${row.id}`}
                  sx={{ p: 2, textDecoration: "none", display: "block" }}
                >
                  <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                    <Typography variant="subtitle1">{monthShortLabel(row.id)}</Typography>
                    <Money value={saved(row)} />
                  </Stack>
                  <Stack direction="row" spacing={2} sx={{ mb: 1, flexWrap: "wrap" }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Income
                      </Typography>
                      <Money value={row.cumulativeIncome} type="income" sx={{ fontSize: "0.875rem" }} />
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Spending
                      </Typography>
                      <Money value={row.cumulativeExpense} type="expense" sx={{ fontSize: "0.875rem" }} />
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Invested
                      </Typography>
                      <Money value={row.cumulativeInvestment} type="investment" sx={{ fontSize: "0.875rem" }} />
                    </Box>
                  </Stack>
                  <SavingsBar row={row} />
                </Card>
              ))}
            </Stack>
          )}
        </>
      )}
    </>
  );
}
