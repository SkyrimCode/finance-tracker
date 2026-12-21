import { useMemo, useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Divider,
  Grid,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  ButtonBase,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import SavingsOutlinedIcon from "@mui/icons-material/SavingsOutlined";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip as ChartTooltip,
  Legend,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import { useCards, useMonthRows } from "../hooks/useData";
import { useAccess } from "../hooks/useAccess";
import { PageSkeleton } from "./ui/Loading";
import PageHeader from "./ui/PageHeader";
import StatTile from "./ui/StatTile";
import EmptyState from "./ui/EmptyState";
import Money from "./ui/Money";
import StatusChip from "./ui/StatusChip";
import {
  compactInr,
  convertToInr,
  currentMonthKey,
  dayLabel,
  monthShortLabel,
  shiftMonth,
} from "../utils/genericUtils";
import { categoryIcon, INVESTMENT_TYPES } from "../data/categories";
import { getBillStatus, formatDueDate } from "../utils/cardUtils";
import { bankFor } from "../data/banks";

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, ChartTooltip, Legend);

const CATEGORY_COLORS = [
  "#6366f1",
  "#14b8a6",
  "#f59e0b",
  "#ef4444",
  "#0ea5e9",
  "#ec4899",
  "#84cc16",
  "#94a3b8",
];
const INVESTMENT_COLORS = {
  usStock: "#6366f1",
  usBond: "#a5b4fc",
  indStock: "#14b8a6",
  indBond: "#5eead4",
  gold: "#f59e0b",
  fixed: "#0ea5e9",
  others: "#94a3b8",
};

const EMPTY_ROW = {
  income: [],
  expense: [],
  investment: [],
  cumulativeIncome: 0,
  cumulativeExpense: 0,
  cumulativeInvestment: 0,
};

const savingsRate = (row) =>
  row.cumulativeIncome > 0
    ? ((row.cumulativeIncome - row.cumulativeExpense) / row.cumulativeIncome) * 100
    : null;

// Change of `now` versus `before`, as shown under a KPI tile
const percentDelta = (now, before, against) => {
  if (!before) return { value: NaN, against, empty: `Nothing in ${against}` };
  const value = ((now - before) / before) * 100;
  return { value, text: `${Math.abs(value).toFixed(0)}%`, against };
};

const Panel = ({ title, action, children, sx }) => (
  <Card sx={{ height: "100%", display: "flex", flexDirection: "column", ...sx }}>
    <CardHeader
      title={title}
      action={action}
      slotProps={{ title: { variant: "h6", component: "h2" } }}
      sx={{ pb: 0, "& .MuiCardHeader-action": { alignSelf: "center", m: 0 } }}
    />
    <CardContent sx={{ flexGrow: 1, "&:last-child": { pb: 2 } }}>{children}</CardContent>
  </Card>
);

const useChartColors = () => {
  const theme = useTheme();
  return {
    text: theme.palette.text.secondary,
    grid: theme.palette.divider,
    income: theme.palette.income.main,
    expense: theme.palette.expense.main,
    paper: theme.palette.background.paper,
    font: theme.typography.fontFamily,
  };
};

// One bordered control: previous month, month name (opens a list), next month
// Fixed so the switcher doesn't change width from month to month.
const SWITCHER_WIDTH = 176;

const MonthSwitcher = ({ months, value, onChange, current }) => {
  const [anchor, setAnchor] = useState(null);
  const index = months.indexOf(value);
  const pick = (key) => {
    setAnchor(null);
    onChange(key);
  };
  const arrowSx = { borderRadius: 0, width: 32, height: "100%", color: "text.secondary" };

  return (
    <Stack
      direction="row"
      sx={{
        height: 40,
        width: SWITCHER_WIDTH,
        border: 1,
        borderColor: "divider",
        borderRadius: 2.5,
        bgcolor: "background.paper",
        overflow: "hidden",
        alignItems: "stretch",
      }}
    >
      <Tooltip title="Previous month">
        <span>
          <IconButton
            aria-label="Previous month"
            disabled={index <= 0}
            onClick={() => onChange(months[index - 1])}
            sx={arrowSx}
          >
            <ChevronLeftIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
      <Divider orientation="vertical" flexItem />
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-haspopup="listbox"
        aria-expanded={Boolean(anchor)}
        aria-label={`Month: ${monthShortLabel(value)}`}
        sx={{
          flex: 1,
          minWidth: 0,
          whiteSpace: "nowrap",
          px: 1,
          gap: 0.25,
          justifyContent: "center",
          fontWeight: 600,
          fontSize: "0.9rem",
          color: "text.primary",
          "&:hover": { bgcolor: "action.hover" },
        }}
      >
        {monthShortLabel(value)}
        <ExpandMoreIcon sx={{ fontSize: 18, color: "text.secondary" }} />
      </ButtonBase>
      <Divider orientation="vertical" flexItem />
      <Tooltip title="Next month">
        <span>
          <IconButton
            aria-label="Next month"
            disabled={index >= months.length - 1}
            onClick={() => onChange(months[index + 1])}
            sx={arrowSx}
          >
            <ChevronRightIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        transformOrigin={{ vertical: "top", horizontal: "center" }}
        slotProps={{ paper: { sx: { maxHeight: 340, minWidth: 180, mt: 0.75 } } }}
      >
        {[...months].reverse().map((key) => (
          <MenuItem key={key} selected={key === value} onClick={() => pick(key)}>
            <ListItemText primary={monthShortLabel(key)} />
            {key === current && (
              <Typography variant="caption" color="text.secondary" sx={{ ml: 2 }}>
                This month
              </Typography>
            )}
          </MenuItem>
        ))}
      </Menu>
    </Stack>
  );
};

const IncomeVsSpending = ({ rowsByKey, months, selected, onSelect }) => {
  const c = useChartColors();
  const data = {
    labels: months.map((k) => monthShortLabel(k, { short: true })),
    datasets: [
      {
        label: "Income",
        data: months.map((k) => rowsByKey[k]?.cumulativeIncome || 0),
        backgroundColor: months.map((k) => (k === selected ? c.income : `${c.income}66`)),
        borderRadius: 4,
        maxBarThickness: 22,
      },
      {
        label: "Spending",
        data: months.map((k) => rowsByKey[k]?.cumulativeExpense || 0),
        backgroundColor: months.map((k) => (k === selected ? c.expense : `${c.expense}66`)),
        borderRadius: 4,
        maxBarThickness: 22,
      },
    ],
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    onClick: (_e, elements) => {
      if (elements.length) onSelect(months[elements[0].index]);
    },
    onHover: (e, elements) => {
      e.native.target.style.cursor = elements.length ? "pointer" : "default";
    },
    plugins: {
      legend: {
        position: "bottom",
        labels: { color: c.text, usePointStyle: true, boxWidth: 8, font: { family: c.font } },
      },
      tooltip: {
        callbacks: { label: (ctx) => `${ctx.dataset.label}: ${convertToInr(ctx.parsed.y)}` },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: c.text, font: { family: c.font } } },
      y: {
        grid: { color: c.grid },
        border: { display: false },
        ticks: { color: c.text, callback: compactInr, font: { family: c.font } },
      },
    },
  };
  return (
    <Box sx={{ height: { xs: 280, lg: 420 } }}>
      <Bar data={data} options={options} aria-label="Income and spending by month" />
    </Box>
  );
};

const SpendingByCategory = ({ row }) => {
  const c = useChartColors();
  const groups = useMemo(() => {
    const totals = {};
    for (const item of row.expense) {
      const key = item.category || "Other";
      totals[key] = (totals[key] || 0) + (Number(item.amount) || 0);
    }
    const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    if (sorted.length <= CATEGORY_COLORS.length) return sorted;
    const head = sorted.slice(0, CATEGORY_COLORS.length - 1);
    const rest = sorted.slice(CATEGORY_COLORS.length - 1).reduce((s, [, v]) => s + v, 0);
    return [...head, ["Everything else", rest]];
  }, [row]);

  const total = groups.reduce((s, [, v]) => s + v, 0);
  if (!total) {
    return (
      <EmptyState
        compact
        icon={<ReceiptLongOutlinedIcon />}
        title="No spending this month"
        description="Expenses you add will be grouped by category here."
      />
    );
  }

  const data = {
    labels: groups.map(([k]) => k),
    datasets: [
      {
        data: groups.map(([, v]) => v),
        backgroundColor: CATEGORY_COLORS,
        borderColor: c.paper,
        borderWidth: 2,
      },
    ],
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "68%",
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (ctx) => ` ${convertToInr(ctx.parsed)}` } },
    },
  };

  return (
    <Stack spacing={2}>
      <Box sx={{ position: "relative", height: 180 }}>
        <Doughnut data={data} options={options} aria-label="Spending by category" />
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            pointerEvents: "none",
            textAlign: "center",
          }}
        >
          <Box>
            <Typography variant="caption" color="text.secondary">
              Spent
            </Typography>
            <Typography variant="subtitle1">{compactInr(total)}</Typography>
          </Box>
        </Box>
      </Box>
      <Stack spacing={1}>
        {groups.map(([name, value], i) => (
          <Stack key={name} direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Box
              sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: CATEGORY_COLORS[i], flexShrink: 0 }}
            />
            <Typography variant="body2" noWrap sx={{ flexGrow: 1 }}>
              {categoryIcon(name)} {name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {Math.round((value / total) * 100)}%
            </Typography>
            <Money value={value} sx={{ fontSize: "0.875rem", minWidth: 80, textAlign: "right" }} />
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
};

const RecentTransactions = ({ row, monthKey }) => {
  const items = useMemo(
    () =>
      ["income", "expense", "investment"]
        .flatMap((type) => row[type].map((item) => ({ ...item, kind: type })))
        .sort(
          (a, b) =>
            String(b.date).localeCompare(String(a.date)) ||
            String(b.createdAt).localeCompare(String(a.createdAt))
        )
        .slice(0, 5),
    [row]
  );

  if (!items.length) {
    return (
      <EmptyState
        compact
        icon={<ReceiptLongOutlinedIcon />}
        title="Nothing recorded this month"
        action={
          <Button component={RouterLink} to="/account/new" startIcon={<AddIcon />} variant="outlined">
            Add entries
          </Button>
        }
      />
    );
  }

  return (
    <List disablePadding>
      {items.map((item, i) => (
        <Box key={item.id}>
          {i > 0 && <Divider component="li" variant="inset" />}
          <ListItem disableGutters sx={{ py: 1 }}>
            <ListItemAvatar>
              <Box
                role="img"
                aria-label={item.category || item.kind}
                title={item.category || item.kind}
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 2,
                  display: "grid",
                  placeItems: "center",
                  fontSize: 20,
                  bgcolor: (t) => t.palette[item.kind].soft,
                }}
              >
                {categoryIcon(item.category)}
              </Box>
            </ListItemAvatar>
            <ListItemText
              primary={item.remarks || item.category || "Untitled"}
              secondary={`${dayLabel(item.date)} · ${item.category || item.kind}`}
              slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }}
              sx={{ minWidth: 0, mr: 1 }}
            />
            <Money value={item.amount} type={item.kind} signed />
          </ListItem>
        </Box>
      ))}
      <Box sx={{ pt: 1 }}>
        <Button component={RouterLink} to={`/account/${monthKey}`} size="small">
          See all of {monthShortLabel(monthKey)}
        </Button>
      </Box>
    </List>
  );
};

const UpcomingDues = ({ cards }) => {
  const navigate = useNavigate();
  if (!cards) return null;

  const active = cards.filter((card) => !card.archived);
  const dues = active
    .map((card) => ({ card, status: getBillStatus(card) }))
    .filter(({ status }) => ["overdue", "urgent", "soon", "later"].includes(status.tone))
    .sort((a, b) => a.status.dueDate - b.status.dueDate);

  if (!active.length) {
    return (
      <EmptyState
        compact
        icon={<CreditCardOutlinedIcon />}
        title="No cards yet"
        action={
          <Button component={RouterLink} to="/cards/add" variant="outlined" startIcon={<AddIcon />}>
            Add a card
          </Button>
        }
      />
    );
  }
  if (!dues.length) {
    return (
      <EmptyState
        compact
        icon={<CreditCardOutlinedIcon />}
        title="All caught up"
        description="No unpaid card bills right now."
      />
    );
  }

  return (
    <List disablePadding>
      {dues.map(({ card, status }) => (
        <ListItemButton
          key={card.id}
          onClick={() => navigate(`/cards/${card.id}`)}
          sx={{ px: 1, gap: 1.5 }}
        >
          <Box
            component="img"
            src={bankFor(card.bankName).logo}
            alt=""
            sx={{ width: 36, height: 36, borderRadius: 1.5, objectFit: "contain", bgcolor: "#fff", p: 0.5 }}
          />
          <ListItemText
            primary={card.cardName || card.bankName}
            secondary={`Due ${formatDueDate(status.dueDate)}`}
            slotProps={{ primary: { noWrap: true } }}
            sx={{ minWidth: 0 }}
          />
          <Stack sx={{ alignItems: "flex-end" }} spacing={0.5}>
            <Money value={status.bill - status.paid} />
            <StatusChip status={status} />
          </Stack>
        </ListItemButton>
      ))}
    </List>
  );
};

const InvestmentMix = ({ rowsByKey, months }) => {
  const c = useChartColors();
  const amountFor = (row, type) =>
    (row?.investment || [])
      .filter((item) => (item.type || "others") === type)
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  const datasets = INVESTMENT_TYPES.map(({ value, label }) => ({
    label,
    data: months.map((k) => amountFor(rowsByKey[k], value)),
    backgroundColor: INVESTMENT_COLORS[value],
    borderRadius: 3,
    maxBarThickness: 28,
  })).filter((ds) => ds.data.some((v) => v > 0));

  if (!datasets.length) {
    return (
      <EmptyState
        compact
        icon={<ShowChartIcon />}
        title="No investments in this period"
        description="Add investments to a month to see how they're split."
      />
    );
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: { color: c.text, usePointStyle: true, boxWidth: 8, font: { family: c.font } },
      },
      tooltip: {
        callbacks: { label: (ctx) => `${ctx.dataset.label}: ${convertToInr(ctx.parsed.y)}` },
      },
    },
    scales: {
      x: { stacked: true, grid: { display: false }, ticks: { color: c.text } },
      y: {
        stacked: true,
        grid: { color: c.grid },
        border: { display: false },
        ticks: { color: c.text, callback: compactInr },
      },
    },
  };
  return (
    <Box sx={{ height: 260 }}>
      <Bar
        data={{ labels: months.map((k) => monthShortLabel(k, { short: true })), datasets }}
        options={options}
        aria-label="Investments by type and month"
      />
    </Box>
  );
};

function Home() {
  const { rows, loading } = useMonthRows();
  const { cards } = useCards();
  const { user } = useAccess(); // the signed-in Firebase user
  const firstName = user?.displayName?.split(" ")[0];

  const rowsByKey = useMemo(() => Object.fromEntries(rows.map((r) => [r.id, r])), [rows]);
  const thisMonth = currentMonthKey();

  // Months to pick from: every month with data, plus the current month
  const months = useMemo(() => {
    const keys = new Set(rows.map((r) => r.id));
    keys.add(thisMonth);
    return [...keys].sort();
  }, [rows, thisMonth]);

  const [picked, setPicked] = useState(null);
  // Default: this month if it has entries, otherwise the latest month that does
  const selected =
    picked ||
    (rowsByKey[thisMonth] || !rows.length ? thisMonth : rows[rows.length - 1].id);

  if (loading) return <PageSkeleton tiles={4} />;

  const row = rowsByKey[selected] || EMPTY_ROW;
  const prevKey = shiftMonth(selected, -1);
  const prev = rowsByKey[prevKey] || EMPTY_ROW;
  const prevLabel = monthShortLabel(prevKey);
  const rate = savingsRate(row);
  const prevRate = savingsRate(prev);

  // Everything earned minus everything spent, up to the selected month.
  // Not account balances: the app doesn't record those yet.
  const netWorth = rows
    .filter((r) => r.id <= selected)
    .reduce((s, r) => s + r.cumulativeIncome - r.cumulativeExpense, 0);
  const savedThisMonth = row.cumulativeIncome - row.cumulativeExpense;

  const chartMonths = Array.from({ length: 12 }, (_, i) => shiftMonth(selected, i - 11));

  return (
    <>
      <PageHeader
        title={firstName ? `Hello, ${firstName}` : "Dashboard"}
        subtitle={`Here's how ${monthShortLabel(selected)} looks.`}
        actions={
          <>
            <MonthSwitcher
              months={months}
              value={selected}
              current={thisMonth}
              onChange={setPicked}
            />
            <Button
              component={RouterLink}
              to={rowsByKey[selected] ? `/account/${selected}/update` : "/account/new"}
              variant="contained"
              startIcon={rowsByKey[selected] ? <EditOutlinedIcon /> : <AddIcon />}
              sx={{
                height: 40,
                px: 2.5,
                borderRadius: 2.5,
                flexShrink: 0,
                whiteSpace: "nowrap",
                // Right edge on phones; a clear gap beside the switcher otherwise
                ml: { xs: "auto !important", sm: "16px !important" },
              }}
            >
              {rowsByKey[selected] ? "Edit" : "Add month"}
            </Button>
          </>
        }
      />

      {!rows.length && (
        <Card sx={{ mb: 3 }}>
          <EmptyState
            icon={<AccountBalanceWalletOutlinedIcon />}
            title="Welcome! Let's add your first month"
            description="Record a month's income, spending and investments, and this dashboard fills in."
            action={
              <Button component={RouterLink} to="/account/new" variant="contained" startIcon={<AddIcon />}>
                Add your first month
              </Button>
            }
          />
        </Card>
      )}

      <Grid container spacing={2} columns={{ xs: 2, md: 5 }} sx={{ mb: 2 }}>
        <Grid size={{ xs: 2, md: 1 }}>
          <StatTile
            label="Net worth"
            icon={<AccountBalanceOutlinedIcon />}
            accent="primary"
            value={convertToInr(netWorth, { decimals: 0 })}
            delta={{
              value: savedThisMonth,
              text: convertToInr(Math.abs(savedThisMonth), { decimals: 0 }),
              caption: `in ${monthShortLabel(selected)}`,
              empty: `No change in ${monthShortLabel(selected)}`,
            }}
          />
        </Grid>
        <Grid size={1}>
          <StatTile
            label="Income"
            icon={<TrendingUpIcon />}
            accent="income"
            value={convertToInr(row.cumulativeIncome, { decimals: 0 })}
            delta={percentDelta(row.cumulativeIncome, prev.cumulativeIncome, prevLabel)}
          />
        </Grid>
        <Grid size={1}>
          <StatTile
            label="Spending"
            icon={<TrendingDownIcon />}
            accent="expense"
            value={convertToInr(row.cumulativeExpense, { decimals: 0 })}
            delta={percentDelta(row.cumulativeExpense, prev.cumulativeExpense, prevLabel)}
            goodWhenUp={false}
          />
        </Grid>
        <Grid size={1}>
          <StatTile
            label="Invested"
            icon={<ShowChartIcon />}
            accent="investment"
            value={convertToInr(row.cumulativeInvestment, { decimals: 0 })}
            delta={percentDelta(row.cumulativeInvestment, prev.cumulativeInvestment, prevLabel)}
          />
        </Grid>
        <Grid size={1}>
          <StatTile
            label="Savings rate"
            icon={<SavingsOutlinedIcon />}
            accent="primary"
            value={rate === null ? "—" : `${rate.toFixed(0)}%`}
            delta={
              rate === null || prevRate === null
                ? { value: NaN, against: prevLabel, empty: `Saved ${convertToInr(row.cumulativeIncome - row.cumulativeExpense, { decimals: 0 })}` }
                : {
                    value: rate - prevRate,
                    text: `${Math.abs(rate - prevRate).toFixed(0)} pts`,
                    against: prevLabel,
                  }
            }
          />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Panel
            title="Income vs spending"
          >
            <IncomeVsSpending
              rowsByKey={rowsByKey}
              months={chartMonths}
              selected={selected}
              onSelect={(k) => months.includes(k) && setPicked(k)}
            />
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <Panel title="Where it went">
            <SpendingByCategory row={row} />
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 7 }}>
          <Panel title="Recent activity">
            <RecentTransactions row={row} monthKey={selected} />
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Panel
            title="Upcoming card bills"
            action={
              <Button component={RouterLink} to="/cards" size="small">
                All cards
              </Button>
            }
          >
            <UpcomingDues cards={cards} />
          </Panel>
        </Grid>
        <Grid size={12}>
          <Panel title="Investment mix">
            <InvestmentMix rowsByKey={rowsByKey} months={chartMonths} />
          </Panel>
        </Grid>
      </Grid>
    </>
  );
}

export default Home;
