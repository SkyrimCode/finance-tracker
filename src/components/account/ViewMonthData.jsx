import { useEffect, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import {
  Box,
  Button,
  Card,
  CardHeader,
  Divider,
  Grid,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import Money from "../ui/Money";
import StatTile from "../ui/StatTile";
import { PageSkeleton } from "../ui/Loading";
import { fetchAccountRecord } from "../utils/Fetcher";
import { useToast } from "../../context/ToastContext";
import { categoryIcon, INVESTMENT_TYPES } from "../../data/categories";
import { convertToInr, dayLabel } from "../../utils/genericUtils";

const SECTIONS = [
  { type: "income", title: "Income", total: "cumulativeIncome" },
  { type: "expense", title: "Spending", total: "cumulativeExpense" },
  { type: "investment", title: "Investments", total: "cumulativeInvestment" },
];

const investmentLabel = (value) =>
  INVESTMENT_TYPES.find((t) => t.value === value)?.label || "Others";

const secondaryText = (item, type) => {
  const parts = [dayLabel(item.date)];
  if (type === "investment") {
    parts.push(investmentLabel(item.type));
    if (item.usdAmount) parts.push(`$${Number(item.usdAmount).toLocaleString("en-US")}`);
  } else if (item.category) {
    parts.push(item.category);
  }
  return parts.filter(Boolean).join(" · ");
};

const Section = ({ type, title, items, total }) => (
  <Card>
    <CardHeader
      title={title}
      action={<Money value={total} type={type} sx={{ fontSize: "1rem" }} />}
      slotProps={{ title: { variant: "h6", component: "h2" } }}
      sx={{ "& .MuiCardHeader-action": { alignSelf: "center", m: 0 } }}
    />
    <Divider />
    <List disablePadding>
      {[...items].reverse().map((item, i) => (
        <Box key={item.id || i}>
          {i > 0 && <Divider component="li" variant="inset" />}
          <ListItem sx={{ py: 1.25 }}>
            <ListItemAvatar>
              <Box
                role="img"
                aria-label={item.category || title}
                title={item.category || title}
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 2,
                  display: "grid",
                  placeItems: "center",
                  fontSize: 20,
                  bgcolor: (t) => t.palette[type].soft,
                }}
              >
                {categoryIcon(item.category)}
              </Box>
            </ListItemAvatar>
            <ListItemText
              primary={item.remarks || item.category || "Untitled"}
              secondary={secondaryText(item, type)}
              slotProps={{ primary: { noWrap: true } }}
              sx={{ minWidth: 0, mr: 2 }}
            />
            <Money value={item.amount} type={type} signed />
          </ListItem>
        </Box>
      ))}
    </List>
  </Card>
);

function ViewMonthData() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [data, setData] = useState(undefined); // undefined = loading

  // Always load from the database, so the page survives a refresh or a
  // shared link instead of relying on router state.
  useEffect(() => {
    let active = true;
    fetchAccountRecord(id)
      .then((record) => active && setData(record))
      .catch((error) => {
        if (!active) return;
        showToast(error.message, "error");
        setData(null);
      });
    return () => {
      active = false;
    };
  }, [id, showToast]);

  if (data === undefined) return <PageSkeleton tiles={4} />;

  const crumbs = [{ label: "Months", to: "/account" }, { label: data?.monthYear || "Not found" }];

  if (data === null) {
    return (
      <>
        <PageHeader title="Month not found" crumbs={crumbs} />
        <Card>
          <EmptyState
            icon={<SearchOffIcon />}
            title="This month has no entries"
            description="It may have been removed, or the link is wrong."
            action={
              <Button component={RouterLink} to="/account" variant="outlined">
                Back to months
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  const saved = data.cumulativeIncome - data.cumulativeExpense;

  return (
    <>
      <PageHeader
        title={data.monthYear}
        crumbs={crumbs}
        actions={
          <Button
            component={RouterLink}
            to={`/account/${data.id}/update`}
            variant="contained"
            startIcon={<EditOutlinedIcon />}
          >
            Edit month
          </Button>
        }
      />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatTile label="Income" value={convertToInr(data.cumulativeIncome, { decimals: 0 })} accent="income" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatTile label="Spending" value={convertToInr(data.cumulativeExpense, { decimals: 0 })} accent="expense" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatTile label="Invested" value={convertToInr(data.cumulativeInvestment, { decimals: 0 })} accent="investment" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatTile
            label="Saved"
            value={convertToInr(saved, { decimals: 0 })}
            accent="primary"
            delta={
              data.cumulativeIncome > 0
                ? { value: NaN, against: "", empty: `${Math.round((saved / data.cumulativeIncome) * 100)}% of income` }
                : undefined
            }
          />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        {SECTIONS.filter(({ type }) => data[type]?.length).map(({ type, title, total }) => (
          <Grid key={type} size={{ xs: 12, lg: type === "investment" ? 12 : 6 }}>
            <Section type={type} title={title} items={data[type]} total={data[total]} />
          </Grid>
        ))}
      </Grid>
    </>
  );
}

export default ViewMonthData;
