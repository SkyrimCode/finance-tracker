import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import {
  Button,
  Card,
  Chip,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "@mui/material";
import HistoryIcon from "@mui/icons-material/History";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import StatTile from "../ui/StatTile";
import Money from "../ui/Money";
import { PageSkeleton } from "../ui/Loading";
import { fetchCard } from "../utils/Fetcher";
import { useToast } from "../../context/ToastContext";
import { convertToInr, monthShortLabel } from "../../utils/genericUtils";

const ALL = "all";

const statusOf = (s) => {
  const bill = Number(s.totalDue) || 0;
  const paid = Number(s.amountPaid) || 0;
  if (!bill) return { label: "No bill", color: "default", variant: "outlined" };
  if (s.billPaid || paid >= bill) return { label: "Paid", color: "success", variant: "filled" };
  if (paid > 0) return { label: "Part paid", color: "warning", variant: "filled" };
  return { label: "Unpaid", color: "error", variant: "outlined" };
};

const CardStatements = () => {
  const { cardId } = useParams();
  const { showToast } = useToast();
  const [card, setCard] = useState(undefined);
  const [picked, setPicked] = useState(null);

  useEffect(() => {
    let active = true;
    fetchCard(cardId)
      .then((data) => active && setCard(data))
      .catch((error) => {
        if (!active) return;
        showToast(error.message, "error");
        setCard(null);
      });
    return () => {
      active = false;
    };
  }, [cardId, showToast]);

  // Newest bill first; key is the month the bill was due ("YYYY-MM")
  const statements = useMemo(
    () =>
      Object.entries(card?.statements || {})
        .filter(([key]) => /^\d{4}-\d{2}$/.test(key))
        .map(([key, s]) => ({ key, ...s }))
        .sort((a, b) => b.key.localeCompare(a.key)),
    [card]
  );
  const years = useMemo(
    () => [...new Set(statements.map((s) => s.key.slice(0, 4)))].sort((a, b) => b - a),
    [statements]
  );

  if (card === undefined) return <PageSkeleton tiles={2} />;
  if (card === null) {
    return (
      <>
        <PageHeader title="Card not found" crumbs={[{ label: "Cards", to: "/cards" }, { label: "Not found" }]} />
        <Card>
          <EmptyState
            icon={<SearchOffIcon />}
            title="This card doesn't exist"
            action={
              <Button component={RouterLink} to="/cards" variant="outlined">
                Back to cards
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  const name = card?.cardName || "Card";
  const crumbs = [
    { label: "Cards", to: "/cards" },
    { label: name, to: `/cards/${cardId}` },
    { label: "Past bills" },
  ];
  const year = picked ?? years[0] ?? ALL;
  const shown = statements.filter((s) => year === ALL || s.key.startsWith(year));
  const billed = shown.reduce((sum, s) => sum + (Number(s.totalDue) || 0), 0);
  const paid = shown.reduce((sum, s) => sum + (Number(s.amountPaid) || 0), 0);

  return (
    <>
      <PageHeader title="Past bills" subtitle={card ? `${name} · ${card.bankName}` : undefined} crumbs={crumbs} />

      {!statements.length ? (
        <Card>
          <EmptyState
            icon={<HistoryIcon />}
            title="No bills recorded yet"
            description="Bills you save on the card page show up here."
            action={
              <Button component={RouterLink} to={`/cards/${cardId}`} variant="outlined">
                Enter this cycle&apos;s bill
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: "wrap", rowGap: 1 }} role="group" aria-label="Year">
            {[...years, ALL].map((y) => (
              <Chip
                key={y}
                label={y === ALL ? "All years" : y}
                onClick={() => setPicked(y)}
                color={year === y ? "primary" : "default"}
                variant={year === y ? "filled" : "outlined"}
                aria-pressed={year === y}
              />
            ))}
          </Stack>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 6, md: 4 }}>
              <StatTile label="Billed" value={convertToInr(billed, { decimals: 0 })} accent="expense" />
            </Grid>
            <Grid size={{ xs: 6, md: 4 }}>
              <StatTile label="Paid" value={convertToInr(paid, { decimals: 0 })} accent="income" />
            </Grid>
          </Grid>

          <Card sx={{ overflowX: "auto" }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Due month</TableCell>
                  <TableCell align="right">Bill</TableCell>
                  <TableCell align="right">Paid</TableCell>
                  <TableCell align="right">Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shown.map((s) => {
                  const st = statusOf(s);
                  return (
                    <TableRow key={s.key} sx={{ "&:last-child td": { border: 0 } }}>
                      <TableCell sx={{ fontWeight: 600 }}>{monthShortLabel(s.key)}</TableCell>
                      <TableCell align="right">
                        <Money value={s.totalDue} />
                      </TableCell>
                      <TableCell align="right">
                        <Money value={s.amountPaid} sx={{ color: "text.secondary" }} />
                      </TableCell>
                      <TableCell align="right">
                        <Chip size="small" label={st.label} color={st.color} variant={st.variant} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
    </>
  );
};

export default CardStatements;
