import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Form, Field, useFormState } from "react-final-form";
import { FieldArray } from "react-final-form-arrays";
import arrayMutators from "final-form-arrays";
import {
  Box,
  Button,
  Card,
  CardHeader,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import PageHeader from "../ui/PageHeader";
import EmptyState from "../ui/EmptyState";
import Money from "../ui/Money";
import { PageSkeleton } from "../ui/Loading";
import { useToast } from "../../context/ToastContext";
import { fetchAccountRecord, saveMonth } from "../utils/Fetcher";
import { categoriesFor, categoryIcon, INVESTMENT_TYPES } from "../../data/categories";
import { sumAmounts } from "../../utils/genericUtils";
import { MonthYearPicker } from "../custom/InputFields";

const SECTIONS = [
  {
    type: "income",
    title: "Income",
    hint: "After tax",
    addLabel: "Add income",
    notePlaceholder: "e.g. Salary credit",
  },
  {
    type: "expense",
    title: "Spending",
    hint: "Everything that went out",
    addLabel: "Add expense",
    notePlaceholder: "e.g. Groceries at Blinkit",
  },
  {
    type: "investment",
    title: "Investments",
    hint: "SIPs, stocks, gold, deposits",
    addLabel: "Add investment",
    notePlaceholder: "e.g. NIFTY 50 index fund",
  },
];

const NEW_ROW = { remarks: "", amount: "" };

// Amounts are kept as plain digits; shown with Indian grouping once the
// field loses focus.
const parseAmount = (value) => String(value ?? "").replace(/[^\d.]/g, "");
const formatAmount = (value) => {
  if (value === undefined || value === null || value === "") return "";
  const [whole, fraction] = String(value).split(".");
  const grouped = Number(whole || 0).toLocaleString("en-IN");
  return fraction !== undefined ? `${grouped}.${fraction}` : grouped;
};

const stamp = (form, name) => form.change(`${name}.timestamp`, new Date().toISOString());

const AmountField = ({ name, label, currency = "₹", form, onEnter, autoFocus, required }) => (
  <Field
    name={name}
    parse={parseAmount}
    validate={required ? (v) => (v ? undefined : "Required") : undefined}
  >
    {({ input, meta }) => (
      <TextField
        {...input}
        // Plain digits while typing; grouped (1,45,000) otherwise
        value={meta.active ? (input.value ?? "") : formatAmount(input.value)}
        onChange={(e) => {
          input.onChange(e);
          stamp(form, name.slice(0, name.lastIndexOf(".")));
        }}
        label={label}
        fullWidth
        autoFocus={autoFocus}
        inputMode="decimal"
        error={Boolean(meta.touched && meta.error)}
        helperText={meta.touched && meta.error ? meta.error : undefined}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onEnter();
          }
        }}
        slotProps={{
          input: {
            startAdornment: <InputAdornment position="start">{currency}</InputAdornment>,
          },
          htmlInput: { inputMode: "decimal", autoComplete: "off" },
        }}
      />
    )}
  </Field>
);

const NoteField = ({ name, placeholder, form, onEnter }) => (
  <Field name={`${name}.remarks`}>
    {({ input }) => (
      <TextField
        {...input}
        onChange={(e) => {
          input.onChange(e);
          stamp(form, name);
        }}
        label="Note"
        placeholder={placeholder}
        fullWidth
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onEnter();
          }
        }}
        slotProps={{ htmlInput: { autoComplete: "off" } }}
      />
    )}
  </Field>
);

// Category picker; "Auto" lets the app guess from the note on save
const CategoryField = ({ name, type }) => (
  <Field name={`${name}.category`}>
    {({ input }) => (
      <TextField {...input} select label="Category" fullWidth>
        <MenuItem value="">
          <em>Auto (from note)</em>
        </MenuItem>
        {categoriesFor(type).map((category) => (
          <MenuItem key={category} value={category}>
            {categoryIcon(category)}&nbsp;&nbsp;{category}
          </MenuItem>
        ))}
      </TextField>
    )}
  </Field>
);

const InvestmentTypeField = ({ name }) => (
  <Field name={`${name}.type`} validate={(v) => (v ? undefined : "Required")}>
    {({ input, meta }) => (
      <TextField
        {...input}
        select
        label="Type"
        fullWidth
        error={Boolean(meta.touched && meta.error)}
        helperText={meta.touched && meta.error ? meta.error : undefined}
      >
        {INVESTMENT_TYPES.map((t) => (
          <MenuItem key={t.value} value={t.value}>
            {t.label}
          </MenuItem>
        ))}
      </TextField>
    )}
  </Field>
);

const Section = ({ section, form }) => {
  const { values } = useFormState({ subscription: { values: true } });
  const { type, title, hint, addLabel, notePlaceholder } = section;
  const items = values[type] || [];
  const isUs = (index) => Boolean(items[index]?.type?.startsWith("us"));

  return (
    <Card>
      <CardHeader
        title={title}
        subheader={hint}
        action={<Money value={sumAmounts(items)} type={type} sx={{ fontSize: "1rem" }} />}
        slotProps={{ title: { variant: "h6", component: "h2" } }}
        sx={{ "& .MuiCardHeader-action": { alignSelf: "center", m: 0 } }}
      />
      <Divider />
      <FieldArray name={type}>
        {({ fields }) => {
          // Newest entries are on top, so a new row goes first and gets focus
          const addRow = () => {
            fields.unshift(type === "investment" ? { ...NEW_ROW, type: "" } : { ...NEW_ROW });
            requestAnimationFrame(() =>
              document.querySelector(`input[name="${type}[0].amount"]`)?.focus()
            );
          };
          const addButton = (
            <Button startIcon={<AddIcon />} onClick={addRow} sx={{ mb: fields.length ? 2 : 0 }}>
              {addLabel}
            </Button>
          );
          return (
            <Box sx={{ p: 2 }}>
              {addButton}
              <Stack spacing={2} divider={<Divider flexItem sx={{ display: { md: "none" } }} />}>
                {fields.map((name, index) => (
                  <Grid key={name} container spacing={1.5} sx={{ alignItems: "flex-start" }}>
                    {type === "investment" ? (
                      <>
                        <Grid size={{ xs: 12, sm: 6, md: isUs(index) ? 2.5 : 3 }}>
                          <InvestmentTypeField name={name} />
                        </Grid>
                        {isUs(index) && (
                          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
                            <AmountField
                              name={`${name}.usdAmount`}
                              label="Amount (USD)"
                              currency="$"
                              form={form}
                              onEnter={addRow}
                              required
                            />
                          </Grid>
                        )}
                        <Grid size={{ xs: 12, sm: 6, md: isUs(index) ? 2.5 : 3 }}>
                          <AmountField
                            name={`${name}.amount`}
                            label={isUs(index) ? "Amount (₹ equivalent)" : "Amount"}
                            form={form}
                            onEnter={addRow}
                            required
                          />
                        </Grid>
                        <Grid size={{ xs: 10, sm: isUs(index) ? 5 : 11, md: isUs(index) ? 4 : 5 }}>
                          <NoteField name={name} placeholder={notePlaceholder} form={form} onEnter={addRow} />
                        </Grid>
                      </>
                    ) : (
                      <>
                        <Grid size={{ xs: 12, sm: 4, md: 3 }}>
                          <AmountField
                            name={`${name}.amount`}
                            label="Amount"
                            form={form}
                            onEnter={addRow}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 8, md: 5 }}>
                          <NoteField name={name} placeholder={notePlaceholder} form={form} onEnter={addRow} />
                        </Grid>
                        <Grid size={{ xs: 10, md: 3 }}>
                          <CategoryField name={name} type={type} />
                        </Grid>
                      </>
                    )}
                    <Grid size={{ xs: 2, sm: 1 }} sx={{ display: "flex", justifyContent: "flex-end" }}>
                      <Tooltip title="Remove">
                        <IconButton
                          aria-label={`Remove ${title.toLowerCase()} row ${index + 1}`}
                          onClick={() => fields.remove(index)}
                        >
                          <DeleteOutlineIcon />
                        </IconButton>
                      </Tooltip>
                    </Grid>
                  </Grid>
                ))}
              </Stack>
              {fields.length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Nothing added yet.
                </Typography>
              )}
            </Box>
          );
        }}
      </FieldArray>
    </Card>
  );
};

// Bar pinned to the bottom of the screen with the month's net and Save.
const SaveBar = ({ submitting, onCancel, isUpdate }) => {
  const { values } = useFormState({ subscription: { values: true } });
  const net = sumAmounts(values.income) - sumAmounts(values.expense);
  return (
    <Paper
      elevation={0}
      sx={{
        position: "sticky",
        bottom: { xs: 72, md: 16 },
        mt: 3,
        p: 1.5,
        pl: 2.5,
        border: 1,
        borderColor: "divider",
        display: "flex",
        alignItems: "center",
        gap: 1,
        zIndex: 2,
        boxShadow: (t) => (t.palette.mode === "dark" ? "0 8px 24px #0008" : "0 8px 24px #0f172a1a"),
      }}
    >
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" display="block">
          Left after spending
        </Typography>
        <Money value={net} sx={{ color: net < 0 ? "expense.main" : "text.primary" }} />
      </Box>
      <Button onClick={onCancel} color="inherit">
        Cancel
      </Button>
      <Button type="submit" variant="contained" disabled={submitting}>
        {submitting ? "Saving…" : isUpdate ? "Save changes" : "Save month"}
      </Button>
    </Paper>
  );
};

// Form values for a month row loaded from transactions
// The form lists each section newest first; saving goes back to oldest
// first, so entries added together keep the order they were typed in.
const newestFirst = (items) => [...(items || [])].reverse();
const toFormValues = (row) => ({
  monthYear: row.monthYear,
  income: newestFirst(row.income),
  expense: newestFirst(row.expense),
  investment: newestFirst(row.investment),
});
const fromFormValues = (values) => ({
  ...values,
  income: newestFirst(values.income),
  expense: newestFirst(values.expense),
  investment: newestFirst(values.investment),
});

// Every row with a note needs an amount (rows without an amount are skipped
// on save, which would silently drop the note)
const validateForm = (values) => {
  const errors = {};
  for (const type of ["income", "expense", "investment"]) {
    const rowErrors = (values[type] || []).map((item) => {
      const amount = item?.amount;
      const missing = amount === undefined || amount === null || String(amount).trim() === "";
      if (missing && item?.remarks && item.remarks.trim()) {
        return { amount: "Amount is required" };
      }
      if (!missing && isNaN(Number(amount))) return { amount: "Enter a number" };
      return undefined;
    });
    if (rowErrors.some(Boolean)) errors[type] = rowErrors;
  }
  return errors;
};

const EMPTY_MONTH = {
  income: [{ ...NEW_ROW }],
  expense: [{ ...NEW_ROW }],
  investment: [],
};

function CreateMonth() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { id } = useParams(); // month key, e.g. "2025-03"
  const isUpdate = id != null;
  // For an update, load the month from the database (not router state), so a
  // refresh can't open an empty form that would overwrite the month on submit.
  const [initialValues, setInitialValues] = useState(isUpdate ? undefined : EMPTY_MONTH);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    if (!isUpdate) return;
    let active = true;
    fetchAccountRecord(id)
      .then((record) => {
        if (!active) return;
        if (record) setInitialValues(toFormValues(record));
        else setLoadError("This month has no entries.");
      })
      .catch((error) => active && setLoadError(error.message));
    return () => {
      active = false;
    };
  }, [id, isUpdate]);

  const onSubmit = async (values) => {
    try {
      const { monthKey, count } = await saveMonth(fromFormValues(values), isUpdate ? id : null);
      showToast(isUpdate ? "Month updated" : "Month saved");
      navigate(count > 0 ? `/account/${monthKey}` : "/account");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const crumbs = isUpdate
    ? [
        { label: "Months", to: "/account" },
        { label: initialValues?.monthYear || "Month", to: `/account/${id}` },
        { label: "Edit" },
      ]
    : [{ label: "Months", to: "/account" }, { label: "New month" }];

  if (loadError) {
    return (
      <>
        <PageHeader title="Can't edit this month" crumbs={crumbs} />
        <Card>
          <EmptyState icon={<SearchOffIcon />} title={loadError} />
        </Card>
      </>
    );
  }
  if (!initialValues) return <PageSkeleton tiles={0} />;

  return (
    <>
      <PageHeader
        title={isUpdate ? `Edit ${initialValues.monthYear}` : "New month"}
        subtitle="Press Enter in a row to add another. Leave the category on Auto to have it picked from the note."
        crumbs={crumbs}
      />
      <Form
        mutators={{ ...arrayMutators }}
        initialValues={initialValues}
        validate={validateForm}
        onSubmit={onSubmit}
        render={({ handleSubmit, form, submitting }) => (
          <form onSubmit={handleSubmit} noValidate>
            <Stack spacing={2}>
              <Box>
                <MonthYearPicker name="monthYear" />
              </Box>
              {SECTIONS.map((section) => (
                <Section
                  key={section.type}
                  section={section}
                  form={form}
                />
              ))}
            </Stack>
            <SaveBar
              submitting={submitting}
              isUpdate={isUpdate}
              onCancel={() => navigate(isUpdate ? `/account/${id}` : "/account")}
            />
          </form>
        )}
      />
    </>
  );
}

export default CreateMonth;
