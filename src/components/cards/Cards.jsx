import { useMemo, useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { Box, Button, Card, Collapse, Grid, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import StatTile from "../ui/StatTile";
import { PageSkeleton } from "../ui/Loading";
import CardTile from "./CardTile";
import { useCards } from "../../hooks/useData";
import { getBillStatus } from "../../utils/cardUtils";
import { convertToInr, currentMonthKey, monthShortLabel } from "../../utils/genericUtils";

// Most urgent first: overdue, due soon, due later, then paid / no bill
const ORDER = { overdue: 0, urgent: 1, soon: 2, later: 3, paid: 4, none: 5 };

const Cards = () => {
  const { cards, loading } = useCards();
  const navigate = useNavigate();
  const [showArchived, setShowArchived] = useState(false);

  // Archived (closed) cards stay out of the totals and sit in their own section
  const archived = useMemo(() => (cards || []).filter((card) => card.archived), [cards]);
  const list = useMemo(
    () =>
      (cards || [])
        .filter((card) => !card.archived)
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
  // Card bills of this month (statements are keyed by the month they're due)
  const thisMonth = currentMonthKey();
  const spentThisMonth = list.reduce(
    (sum, { card }) => sum + (Number(card.statements?.[thisMonth]?.totalDue) || 0),
    0
  );
  const billedThisYear = list.reduce(
    (sum, { card }) =>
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
            title={archived.length ? "No active cards" : "No cards yet"}
            description={
              archived.length
                ? "All your cards are archived. Add a card, or open an archived one below to restore it."
                : "Add a credit card with its statement and due days to track its bills."
            }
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
              <StatTile
                label={`Spent in ${monthShortLabel(thisMonth)}`}
                value={convertToInr(spentThisMonth, { decimals: 0 })}
                accent="primary"
              />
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

      {archived.length > 0 && (
        <Box sx={{ mt: 4 }}>
          <Button
            color="inherit"
            onClick={() => setShowArchived((v) => !v)}
            startIcon={<Inventory2OutlinedIcon />}
            endIcon={
              <ExpandMoreIcon
                sx={{ transition: "transform .2s", transform: showArchived ? "rotate(180deg)" : "none" }}
              />
            }
            aria-expanded={showArchived}
            sx={{ color: "text.secondary", px: 1 }}
          >
            Archived cards ({archived.length})
          </Button>
          <Collapse in={showArchived} unmountOnExit>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2, px: 1 }}>
              Closed cards. Their bills are kept but left out of the totals and the dashboard.
            </Typography>
            <Grid container spacing={2.5}>
              {archived.map((card) => (
                <Grid key={card.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <Box sx={{ filter: "grayscale(0.85)", opacity: 0.7, "&:hover": { opacity: 1 } }}>
                    <CardTile
                      card={card}
                      status={getBillStatus(card)}
                      onClick={() => navigate(`/cards/${card.id}`)}
                    />
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Collapse>
        </Box>
      )}
    </>
  );
};

export default Cards;
