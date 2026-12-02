import { useEffect, useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import {
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Stack,
  TextField,
} from "@mui/material";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import { PageSkeleton } from "../ui/Loading";
import CardTile from "./CardTile";
import { addCard, fetchCard, updateCard } from "../utils/Fetcher";
import { useToast } from "../../context/ToastContext";
import { BANKS, bankFor } from "../../data/banks";
import { getBillStatus } from "../../utils/cardUtils";

const EMPTY = { bankName: "", cardName: "", statementDate: "", dueDate: "" };

const dayError = (value) => {
  if (value === "" || value === undefined) return "Required";
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 31 ? "" : "Enter a day from 1 to 31";
};

const BankLogo = ({ name }) => (
  <Box
    component="img"
    src={bankFor(name).logo}
    alt=""
    sx={{ width: 24, height: 24, borderRadius: 1, objectFit: "contain", bgcolor: "#fff" }}
  />
);

// Add or edit a card. cardId is set when editing.
const CardForm = ({ cardId }) => {
  const isEdit = Boolean(cardId);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState(isEdit ? null : EMPTY);
  const [missing, setMissing] = useState(false);
  const [touched, setTouched] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    fetchCard(cardId)
      .then((card) => {
        if (!active) return;
        if (!card) return setMissing(true);
        setForm({
          bankName: card.bankName || "",
          cardName: card.cardName || "",
          statementDate: card.statementDate ?? "",
          dueDate: card.dueDate ?? "",
        });
      })
      .catch((error) => active && showToast(error.message, "error"));
    return () => {
      active = false;
    };
  }, [cardId, isEdit, showToast]);

  const crumbs = isEdit
    ? [
        { label: "Cards", to: "/cards" },
        { label: form?.cardName || "Card", to: `/cards/${cardId}` },
        { label: "Edit" },
      ]
    : [{ label: "Cards", to: "/cards" }, { label: "Add card" }];

  if (missing) {
    return (
      <>
        <PageHeader title="Card not found" crumbs={crumbs} />
        <Card>
          <EmptyState icon={<SearchOffIcon />} title="This card doesn't exist" />
        </Card>
      </>
    );
  }
  if (!form) return <PageSkeleton tiles={0} />;

  const errors = {
    bankName: form.bankName ? "" : "Pick a bank",
    cardName: form.cardName.trim() ? "" : "Required",
    statementDate: dayError(form.statementDate),
    dueDate: dayError(form.dueDate),
  };
  const show = (field) => (touched[field] || touched.all) && errors[field];
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const blur = (field) => () => setTouched((t) => ({ ...t, [field]: true }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ all: true });
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    try {
      if (isEdit) {
        await updateCard(cardId, form);
        showToast("Card updated");
        navigate(`/cards/${cardId}`);
      } else {
        const id = await addCard(form);
        showToast("Card added");
        navigate(`/cards/${id}`);
      }
    } catch (error) {
      showToast(error.message, "error");
      setSaving(false);
    }
  };

  const previewCard = { ...form, statements: {} };

  return (
    <>
      <PageHeader title={isEdit ? "Edit card" : "Add a card"} crumbs={crumbs} />
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card component="form" onSubmit={handleSubmit} noValidate>
            <CardContent>
              <Stack spacing={2.5}>
                <TextField
                  select
                  label="Bank"
                  value={form.bankName}
                  onChange={set("bankName")}
                  onBlur={blur("bankName")}
                  error={Boolean(show("bankName"))}
                  helperText={show("bankName") || " "}
                  required
                  slotProps={{
                    select: {
                      renderValue: (name) => (
                        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                          <BankLogo name={name} />
                          <span>{name}</span>
                        </Stack>
                      ),
                    },
                  }}
                >
                  {BANKS.map((bank) => (
                    <MenuItem key={bank.name} value={bank.name}>
                      <ListItemIcon>
                        <BankLogo name={bank.name} />
                      </ListItemIcon>
                      <ListItemText primary={bank.name} />
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Card name"
                  placeholder="e.g. Millennia"
                  value={form.cardName}
                  onChange={set("cardName")}
                  onBlur={blur("cardName")}
                  error={Boolean(show("cardName"))}
                  helperText={show("cardName") || " "}
                  required
                />
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <TextField
                    label="Statement day"
                    type="number"
                    value={form.statementDate}
                    onChange={set("statementDate")}
                    onBlur={blur("statementDate")}
                    error={Boolean(show("statementDate"))}
                    helperText={show("statementDate") || "Day of the month the bill is generated"}
                    required
                    fullWidth
                    slotProps={{ htmlInput: { min: 1, max: 31, inputMode: "numeric" } }}
                  />
                  <TextField
                    label="Due day"
                    type="number"
                    value={form.dueDate}
                    onChange={set("dueDate")}
                    onBlur={blur("dueDate")}
                    error={Boolean(show("dueDate"))}
                    helperText={show("dueDate") || "Day the payment is due"}
                    required
                    fullWidth
                    slotProps={{ htmlInput: { min: 1, max: 31, inputMode: "numeric" } }}
                  />
                </Stack>
                <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end", pt: 1 }}>
                  <Button
                    component={RouterLink}
                    to={isEdit ? `/cards/${cardId}` : "/cards"}
                    color="inherit"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="contained" disabled={saving}>
                    {saving ? "Saving…" : isEdit ? "Save changes" : "Add card"}
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }} sx={{ display: { xs: "none", md: "block" } }}>
          <Box sx={{ maxWidth: 420 }}>
            <CardTile card={previewCard} status={getBillStatus(previewCard)} />
          </Box>
        </Grid>
      </Grid>
    </>
  );
};

export const AddCard = () => <CardForm />;

export const EditCard = () => {
  const { cardId } = useParams();
  return <CardForm key={cardId} cardId={cardId} />;
};
