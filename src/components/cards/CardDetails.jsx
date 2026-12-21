import { useEffect, useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import HistoryIcon from "@mui/icons-material/History";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import UnarchiveOutlinedIcon from "@mui/icons-material/UnarchiveOutlined";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import { PageSkeleton } from "../ui/Loading";
import CardTile from "./CardTile";
import { fetchCard, saveStatement, setCardArchived } from "../utils/Fetcher";
import { useToast } from "../../context/ToastContext";
import { formatDueDate, getBillStatus } from "../../utils/cardUtils";

const Fact = ({ label, value }) => (
  <Box>
    <Typography variant="caption" color="text.secondary" display="block">
      {label}
    </Typography>
    <Typography variant="body2" sx={{ fontWeight: 600 }}>
      {value}
    </Typography>
  </Box>
);

const ordinal = (n) => {
  const num = Number(n);
  if (!num) return "—";
  const s = ["th", "st", "nd", "rd"];
  const v = num % 100;
  return `${num}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

const CardDetails = () => {
  const { cardId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [card, setCard] = useState(undefined); // undefined = loading
  const [form, setForm] = useState({ totalDue: "", amountPaid: "", billPaid: false });
  const [saving, setSaving] = useState(false);
  const [archiving, setArchiving] = useState(false);

  useEffect(() => {
    let active = true;
    fetchCard(cardId)
      .then((data) => {
        if (!active) return;
        setCard(data);
        if (!data) return;
        // Only read the current bill here; it's written on Save. (Creating an
        // empty one on view made the list show "Due in X days" for ₹0.)
        const { statement } = getBillStatus(data);
        setForm({
          // As text: the inputs and the "paid in full" check compare strings
          totalDue: String(statement.totalDue ?? ""),
          amountPaid: String(statement.amountPaid ?? ""),
          billPaid: Boolean(statement.billPaid),
        });
      })
      .catch((error) => {
        if (!active) return;
        showToast(error.message, "error");
        setCard(null);
      });
    return () => {
      active = false;
    };
  }, [cardId, showToast]);

  if (card === undefined) return <PageSkeleton tiles={0} />;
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

  const status = getBillStatus(card);

  const setTotal = (value) =>
    setForm((prev) => ({
      ...prev,
      totalDue: value,
      amountPaid: prev.billPaid ? value : prev.amountPaid,
      billPaid: prev.billPaid || (value !== "" && prev.amountPaid === value),
    }));
  const setPaid = (value) =>
    setForm((prev) => ({
      ...prev,
      amountPaid: value,
      billPaid: prev.billPaid || (value !== "" && value === prev.totalDue),
    }));
  const setFullyPaid = (checked) =>
    setForm((prev) => ({ ...prev, billPaid: checked, amountPaid: checked ? prev.totalDue : "" }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveStatement(cardId, status.key, form);
      showToast("Bill saved");
      navigate("/cards");
    } catch (error) {
      showToast(error.message, "error");
      setSaving(false);
    }
  };

  const toggleArchived = async () => {
    const archive = !card.archived;
    setArchiving(true);
    try {
      await setCardArchived(cardId, archive);
      if (archive) {
        showToast("Card archived");
        navigate("/cards");
      } else {
        showToast("Card restored");
        setCard((prev) => ({ ...prev, archived: false, archivedAt: null }));
        setArchiving(false);
      }
    } catch (error) {
      showToast(error.message, "error");
      setArchiving(false);
    }
  };

  // Preview the tile with what's typed so far
  const preview = getBillStatus({
    ...card,
    statements: { ...card.statements, [status.key]: { ...status.statement, ...form } },
  });

  return (
    <>
      <PageHeader
        title={card.cardName || card.bankName}
        subtitle={card.bankName}
        crumbs={[{ label: "Cards", to: "/cards" }, { label: card.cardName || "Card" }]}
        actions={
          <>
            <Button component={RouterLink} to={`/cards/${cardId}/statements`} startIcon={<HistoryIcon />}>
              Past bills
            </Button>
            <Button
              component={RouterLink}
              to={`/cards/${cardId}/edit`}
              variant="outlined"
              startIcon={<EditOutlinedIcon />}
            >
              Edit card
            </Button>
            {!card.archived && (
              <Tooltip title="Archive card (for closed cards)">
                <span>
                  <IconButton
                    aria-label="Archive card"
                    onClick={toggleArchived}
                    disabled={archiving}
                    sx={{ border: 1, borderColor: "divider", borderRadius: "10px", p: "7px" }}
                  >
                    <Inventory2OutlinedIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            )}
          </>
        }
      />

      {card.archived && (
        <Alert
          severity="info"
          icon={<Inventory2OutlinedIcon fontSize="inherit" />}
          sx={{ mb: 3, alignItems: "center" }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={toggleArchived}
              disabled={archiving}
              startIcon={<UnarchiveOutlinedIcon />}
            >
              Restore
            </Button>
          }
        >
          This card is archived, so it&apos;s hidden from the dashboard and left out of the card totals.
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Box sx={{ maxWidth: 420 }}>
            <CardTile card={card} status={preview} />
          </Box>
          <Stack direction="row" spacing={4} sx={{ mt: 2.5, px: 0.5 }}>
            <Fact label="Statement day" value={ordinal(card.statementDate)} />
            <Fact label="Due day" value={ordinal(card.dueDate)} />
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, md: 7 }}>
          <Card component="form" onSubmit={handleSave}>
            <CardHeader
              title="Current bill"
              subheader={
                status.dueDate
                  ? `Statement of ${formatDueDate(status.statementDate)}, due ${formatDueDate(status.dueDate)}`
                  : "Set the statement and due days to follow billing cycles."
              }
              slotProps={{ title: { variant: "h6", component: "h2" } }}
            />
            <Divider />
            <CardContent>
              <Stack spacing={2.5}>
                <TextField
                  label="Total due"
                  type="number"
                  value={form.totalDue}
                  onChange={(e) => setTotal(e.target.value)}
                  onWheel={(e) => e.target.blur()}
                  slotProps={{
                    input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> },
                    htmlInput: { min: 0, step: "0.01", inputMode: "decimal" },
                  }}
                />
                <TextField
                  label="Amount paid"
                  type="number"
                  value={form.amountPaid}
                  onChange={(e) => setPaid(e.target.value)}
                  onWheel={(e) => e.target.blur()}
                  disabled={form.billPaid}
                  slotProps={{
                    input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> },
                    htmlInput: { min: 0, step: "0.01", inputMode: "decimal" },
                  }}
                />
                <FormControlLabel
                  control={
                    <Switch checked={form.billPaid} onChange={(e) => setFullyPaid(e.target.checked)} />
                  }
                  label="Paid in full"
                />
                <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
                  <Button component={RouterLink} to="/cards" color="inherit">
                    Cancel
                  </Button>
                  <Button type="submit" variant="contained" disabled={saving}>
                    {saving ? "Saving…" : "Save bill"}
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
};

export default CardDetails;
