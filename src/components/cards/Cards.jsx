import { useMemo } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { Button, Card, Grid } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import StatTile from "../ui/StatTile";
import { PageSkeleton } from "../ui/Loading";
import CardTile from "./CardTile";
import { useCards } from "../../hooks/useData";
import { getBillStatus } from "../../utils/cardUtils";
import { convertToInr } from "../../utils/genericUtils";

// Most urgent first: overdue, due soon, due later, then paid / no bill
const ORDER = { overdue: 0, urgent: 1, soon: 2, later: 3, paid: 4, none: 5 };

const Cards = () => {
  const { cards, loading } = useCards();
  const navigate = useNavigate();

  const list = useMemo(
    () =>
      (cards || [])
        .map((card) => ({ card, status: getBillStatus(card) }))
        .sort(
          (a, b) =>
            ORDER[a.status.tone] - ORDER[b.status.tone] ||
            (a.status.dueDate || 0) - (b.status.dueDate || 0)
        ),
    [cards]
  );

  if (loading) return <PageSkeleton tiles={3} />;

  const year = String(new Date().getFullYear());
  const outstanding = list.reduce(
    (s, { status }) => s + (status.tone === "paid" ? 0 : Math.max(0, status.bill - status.paid)),
    0
  );
  const dueSoon = list.filter(({ status }) => ["overdue", "urgent", "soon"].includes(status.tone)).length;
  const billedThisYear = (cards || []).reduce(
    (sum, card) =>
      sum +
      Object.entries(card.statements || {})
        .filter(([key]) => key.startsWith(year))
        .reduce((s, [, st]) => s + (Number(st.totalDue) || 0), 0),
    0
  );

  const addButton = (
    <Button component={RouterLink} to="/cards/add" variant="contained" startIcon={<AddIcon />}>
      Add card
    </Button>
  );

  return (
    <>
      <PageHeader title="Cards" subtitle="Credit card bills, by billing cycle." actions={addButton} />

      {!list.length ? (
        <Card>
          <EmptyState
            icon={<CreditCardOutlinedIcon />}
            title="No cards yet"
            description="Add a credit card with its statement and due days to track its bills."
            action={addButton}
          />
        </Card>
      ) : (
        <>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <StatTile label="Outstanding now" value={convertToInr(outstanding, { decimals: 0 })} accent="expense" />
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <StatTile label="Due soon or late" value={dueSoon} accent="primary" />
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <StatTile label={`Billed in ${year}`} value={convertToInr(billedThisYear, { decimals: 0 })} accent="investment" />
            </Grid>
          </Grid>

          <Grid container spacing={2.5}>
            {list.map(({ card, status }) => (
              <Grid key={card.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                <CardTile card={card} status={status} onClick={() => navigate(`/cards/${card.id}`)} />
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </>
  );
};

export default Cards;
