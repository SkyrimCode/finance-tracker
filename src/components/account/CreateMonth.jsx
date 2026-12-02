import { Form, Field, useFormState } from "react-final-form";
import { FieldArray } from "react-final-form-arrays";
import arrayMutators from "final-form-arrays";
import { Button, IconButton } from "@mui/material";
import {
  getDatabase,
  ref,
  set,
  push,
  update,
  get,
  child,
} from "firebase/database";
import { getAuth } from "firebase/auth";
import app from "../../firebase";
import DeleteIcon from "@mui/icons-material/Delete";
import { useNavigate, useParams } from "react-router-dom";
import { useToast } from "../../context/ToastContext";
import { useEffect, useState } from "react";
import LoadingSpinner from "../custom/LoadingSpinner";
import {
  fetchAccountRecord,
  fetchAccountRows,
  userPath,
} from "../utils/Fetcher";
import { sumAmounts } from "../../utils/genericUtils";

import { CustomSelect, MonthYearPicker } from "../custom/InputFields";
import CustomBreadcrumbs from "../custom/Breadcrumbs";
import { ExpandLess, ExpandMore } from "@mui/icons-material";

const ChevronComponent = ({ isOpen, toggle }) => {
  return (
    <div onClick={toggle} className="pb-2">
      {isOpen ? (
        <ExpandLess fontSize="small" />
      ) : (
        <ExpandMore fontSize="small" />
      )}
    </div>
  );
};

const FormLayout = ({ form, submitting }) => {
  const { values } = useFormState();
  const stockOptions = [
    { label: "US Stock", value: "usStock" },
    { label: "US Bond", value: "usBond" },
    { label: "Indian Stock", value: "indStock" },
    { label: "Indian Bond", value: "indBond" },
    { label: "Gold", value: "gold" },
    { label: "Fixed", value: "fixed" },
    { label: "Others", value: "others" },
  ];
  const isUSInvestment = (index) => {
    return Boolean(values.investment?.[index]?.type?.includes("us"));
  };
  const getSelectBoxOption = (val) => {
    switch (val) {
      case "usStock":
        return { label: "US Stock", value: "usStock" };
      case "usBond":
        return { label: "US Bond", value: "usBond" };
      case "indStock":
        return { label: "Indian Stock", value: "indStock" };
      case "indBond":
        return { label: "Indian Bond", value: "indBond" };
      case "gold":
        return { label: "Gold", value: "gold" };
      case "fixed":
        return { label: "Fixed", value: "fixed" };
      case "others":
        return { label: "Others", value: "others" };
      default:
        return null;
    }
  };
  const handleFieldChange = (form, name) => {
    const currentTime = new Date().toISOString();
    form.change(`${name}.timestamp`, currentTime);
  };

  const required = (value) => (value ? undefined : "Amount is required");
  const [isOpenIncomeTab, setIsOpenIncomeTab] = useState(false);
  const [isOpenExpenseTab, setIsOpenExpenseTab] = useState(false);
  const [isOpenInvestmentTab, setisOpenInvestmentTab] = useState(false);

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <label className="mt-4 font-semibold border-b border-gray-200 pb-2">
          Time Period
        </label>
        <div className="mt-2">
          <MonthYearPicker name="monthYear" />
        </div>
      </div>

      <div className="flex flex-col gap-2 bg-white rounded-xl shadow-md overflow-hidden py-1 px-6 border border-gray-200">
        <div
          className="flex justify-between items-center py-2"
          onClick={() => setIsOpenIncomeTab((prev) => !prev)}
        >
          <label className="font-semibold">Income (after tax)</label>
          <ChevronComponent isOpen={isOpenIncomeTab} />
        </div>
        <div className={`${isOpenIncomeTab ? "block" : "hidden"}`}>
          <FieldArray name="income">
            {({ fields }) => (
              <div>
                {fields.map((name, index) => (
                  <div
                    key={name}
                    className="mb-4 relative bg-white border border-gray-200 rounded-lg p-4 w-full"
                  >
                    <div className=" flex flex-col lg:flex-row lg:gap-8">
                      {/* Amount Field */}
                      <div className="flex flex-col lg:w-1/3">
                        <label className="my-2 text-sm font-semibold">
                          Amount
                        </label>

                        <Field name={`${name}.amount`}>
                          {({ input, meta }) => (
                            <div>
                              <input
                                {...input}
                                type="number"
                                placeholder="Enter income eg: Rs.1000"
                                className={`w-full p-2 border ${
                                  meta.error && meta.touched
                                    ? "border-red-500"
                                    : "border-gray-300"
                                } rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm`}
                                onWheel={(e) => e.target.blur()}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    fields.push({
                                      type: "",
                                      amount: undefined,
                                    });
                                  }
                                }}
                                onChange={(e) => {
                                  input.onChange(e);
                                  handleFieldChange(form, name);
                                }}
                              />
                              {meta.error && meta.touched && (
                                <span className="text-red-500 text-xs">
                                  {meta.error}
                                </span>
                              )}
                            </div>
                          )}
                        </Field>
                      </div>

                      {/* Remarks Field */}
                      <div className="flex flex-col lg:w-1/3">
                        <label className="my-2 text-sm font-semibold">
                          Remarks
                        </label>
                        <Field name={`${name}.remarks`}>
                          {({ input }) => (
                            <input
                              {...input}
                              type="text"
                              placeholder="Enter income type eg: Salary credit"
                              className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault(); // Prevent form submission
                                  fields.push({ type: "", amount: undefined });
                                }
                              }}
                              onChange={(e) => {
                                input.onChange(e);
                                handleFieldChange(form, name);
                              }}
                            />
                          )}
                        </Field>
                      </div>
                      <Field name={`${name}.timestamp`}>
                        {({ input }) => (
                          <input
                            {...input}
                            type="text"
                            readOnly
                            className="hidden"
                          />
                        )}
                      </Field>
                    </div>
                    <div className="absolute top-0 right-0 m-1 mt-2">
                      <IconButton
                        color="error"
                        onClick={() => fields.remove(index)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </div>
                  </div>
                ))}
                <div className="py-4">
                  <Button
                    size="small"
                    onClick={() => fields.push({ type: "", amount: undefined })}
                    sx={{
                      padding: "2px 30px",
                      fontSize: "0.75rem",
                      minWidth: "auto",
                      height: "28px",
                      borderRadius: "6px",
                      textTransform: "none",
                      fontWeight: "bold",
                      backgroundColor: "#E8EDF2",
                      color: "#000",
                      "&:hover": {
                        backgroundColor: "#bdbdbd",
                      },
                    }}
                  >
                    + Add Income
                  </Button>
                </div>
              </div>
            )}
          </FieldArray>
        </div>
      </div>
      <div className="flex flex-col gap-2 bg-white rounded-xl shadow-md overflow-hidden py-1 px-6 border border-gray-200">
        <div
          className="flex justify-between items-center py-2"
          onClick={() => setIsOpenExpenseTab((prev) => !prev)}
        >
          <label className="font-semibold">Monthly Expenses</label>
          <ChevronComponent isOpen={isOpenExpenseTab} />
        </div>
        <div className={`${isOpenExpenseTab ? "block" : "hidden"}`}>
          <FieldArray name="expense">
            {({ fields }) => (
              <div>
                {fields.map((name, index) => (
                  <div
                    key={name}
                    className="relative bg-white border border-gray-200 rounded-lg p-4 mb-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:gap-8">
                      <div className="flex flex-col lg:w-1/3">
                        <label className="my-2 text-sm font-semibold">
                          Amount
                        </label>
                        <Field name={`${name}.amount`}>
                          {({ input, meta }) => (
                            <div>
                              <input
                                {...input}
                                type="number"
                                placeholder="Enter expense eg: Rs.1000"
                                className={`w-full p-2 border ${
                                  meta.error && meta.touched
                                    ? "border-red-500"
                                    : "border-gray-300"
                                } rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm`}
                                onWheel={(e) => e.target.blur()}
                                onChange={(e) => {
                                  input.onChange(e);
                                  handleFieldChange(form, name);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    fields.push({
                                      type: "",
                                      amount: undefined,
                                    });
                                  }
                                }}
                              />
                              {meta.error && meta.touched && (
                                <span className="text-red-500 text-xs">
                                  {meta.error}
                                </span>
                              )}
                            </div>
                          )}
                        </Field>
                      </div>
                      <div className="flex flex-col lg:w-1/3">
                        <label className="my-2 text-sm font-semibold">
                          Remarks
                        </label>
                        <Field name={`${name}.remarks`}>
                          {({ input }) => (
                            <input
                              {...input}
                              type="text"
                              placeholder="Enter expense type eg: Food"
                              className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault(); // Prevent form submission
                                  fields.push({ type: "", amount: undefined });
                                }
                              }}
                              onChange={(e) => {
                                input.onChange(e);
                                handleFieldChange(form, name);
                              }}
                            />
                          )}
                        </Field>
                        <Field name={`${name}.timestamp`}>
                          {({ input }) => (
                            <input
                              {...input}
                              type="text"
                              readOnly
                              className="hidden"
                            />
                          )}
                        </Field>
                      </div>
                    </div>
                    <div className="absolute top-0 right-0 m-1 mt-2">
                      <IconButton
                        color="error"
                        onClick={() => fields.remove(index)}
                        sx={{
                          width: "18px",
                          height: "18px",
                          padding: "2px",
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </div>
                  </div>
                ))}
                <div className="py-4">
                  <Button
                    size="small"
                    onClick={() => fields.push({ type: "", amount: undefined })}
                    sx={{
                      padding: "2px 30px",
                      fontSize: "0.75rem",
                      minWidth: "auto",
                      height: "28px",
                      borderRadius: "6px",
                      textTransform: "none",
                      fontWeight: "bold",
                      backgroundColor: "#E8EDF2",
                      color: "#000",
                      "&:hover": {
                        backgroundColor: "#bdbdbd",
                      },
                    }}
                  >
                    + Add Expense
                  </Button>
                </div>
              </div>
            )}
          </FieldArray>
        </div>
      </div>
      <div className="flex flex-col gap-2 bg-white rounded-xl shadow-md py-1 px-6 border border-gray-200 overflow-visible relative">
        <div
          className="flex justify-between items-center py-2"
          onClick={() => setisOpenInvestmentTab((prev) => !prev)}
        >
          <label className="font-semibold">Investments</label>
          <ChevronComponent isOpen={isOpenInvestmentTab} />
        </div>
        <div className={`${isOpenInvestmentTab ? "block" : "hidden"}`}>
          <FieldArray name="investment">
            {({ fields }) => (
              <div>
                {fields.map((name, index) => (
                  <div
                    key={name}
                    className="relative bg-white border border-gray-200 rounded-lg p-4 mb-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:gap-8">
                      <div className="flex flex-col lg:w-1/7">
                        <label className="my-2 text-sm font-semibold">
                          Type
                        </label>
                        <CustomSelect
                          name={`${name}.type`}
                          options={stockOptions}
                          initialSelected={getSelectBoxOption(
                            values.investment?.[index]?.type
                          )}
                        />
                      </div>
                      {isUSInvestment(index) ? (
                        <div className="flex flex-col lg:w-1/4">
                          <label className="my-2 text-sm font-semibold">
                            Amount (in USD)
                          </label>
                          <Field name={`${name}.usdAmount`} validate={required}>
                            {({ input, meta }) => (
                              <div>
                                <input
                                  {...input}
                                  type="number"
                                  placeholder="Enter USD amount eg: $100"
                                  className={`w-full p-2 border ${
                                    meta.error && meta.touched
                                      ? "border-red-500"
                                      : "border-gray-300"
                                  } rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm`}
                                  onWheel={(e) => e.target.blur()}
                                  onChange={(e) => {
                                    input.onChange(e);
                                    handleFieldChange(form, name);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      fields.push({
                                        type: "",
                                        amount: undefined,
                                      });
                                    }
                                  }}
                                />
                                {meta.error && meta.touched && (
                                  <span className="text-red-500 text-xs">
                                    {meta.error}
                                  </span>
                                )}
                              </div>
                            )}
                          </Field>
                        </div>
                      ) : (
                        <></>
                      )}
                      <div className="flex flex-col lg:w-1/4">
                        <label className="my-2 text-sm font-semibold">
                          Amount
                        </label>
                        <Field name={`${name}.amount`} validate={required}>
                          {({ input, meta }) => (
                            <div>
                              <input
                                {...input}
                                type="number"
                                placeholder="Enter INR equivalent: Rs.8800"
                                className={`w-full p-2 border ${
                                  meta.error && meta.touched
                                    ? "border-red-500"
                                    : "border-gray-300"
                                } rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm`}
                                onChange={(e) => {
                                  input.onChange(e);
                                  handleFieldChange(form, name);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    fields.push({
                                      type: "",
                                      amount: undefined,
                                    });
                                  }
                                }}
                              />
                              {meta.error && meta.touched && (
                                <span className="text-red-500 text-xs">
                                  {meta.error}
                                </span>
                              )}
                            </div>
                          )}
                        </Field>
                      </div>

                      <div className="flex flex-col lg:w-1/4">
                        <label className="my-2 text-sm font-semibold">
                          Remarks
                        </label>
                        <Field name={`${name}.remarks`}>
                          {({ input }) => (
                            <input
                              {...input}
                              type="text"
                              placeholder="Enter investment details eg: NIFTY 50"
                              className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault(); // Prevent form submission
                                  fields.push({ type: "", amount: undefined });
                                }
                              }}
                              onChange={(e) => {
                                input.onChange(e);
                                handleFieldChange(form, name);
                              }}
                            />
                          )}
                        </Field>
                        <Field name={`${name}.timestamp`}>
                          {({ input }) => (
                            <input
                              {...input}
                              type="text"
                              readOnly
                              className="hidden"
                            />
                          )}
                        </Field>
                      </div>
                    </div>
                    <div className="absolute top-0 right-0 m-1 mt-2">
                      <IconButton
                        color="error"
                        onClick={() => fields.remove(index)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </div>
                  </div>
                ))}
                <div className="py-4">
                  <Button
                    size="small"
                    onClick={() => fields.push({ type: "", amount: undefined })}
                    sx={{
                      marginTop: "10px",
                      padding: "2px 30px",
                      fontSize: "0.75rem",
                      minWidth: "auto",
                      height: "28px",
                      borderRadius: "6px",
                      textTransform: "none",
                      fontWeight: "bold",
                      backgroundColor: "#E8EDF2",
                      color: "#000",
                      "&:hover": {
                        backgroundColor: "#bdbdbd",
                      },
                    }}
                  >
                    + Add Investment
                  </Button>
                </div>
              </div>
            )}
          </FieldArray>
        </div>
      </div>
      <div className="flex justify-start pb-10 ml-2">
        <Button
          type="submit"
          disabled={submitting}
          variant="contained"
          color="primary"
          className="mt-4"
        >
          Submit
        </Button>
      </div>
    </div>
  );
};

// Fields that are derived when loading and must not be written back
const stripDerived = (record) => {
  // eslint-disable-next-line no-unused-vars
  const { id, ...rest } = record;
  return rest;
};

// Drop rows the user left completely empty
const filterValidRows = (arr = []) =>
  (arr || []).filter(
    (item) =>
      (item.amount !== undefined && item.amount !== null && item.amount !== "") ||
      (item.remarks && item.remarks.trim() !== "")
  );

const generateUniqueKey = (db) => push(ref(db, "dummy")).key;

// Give every row an id (existing ids are kept)
const assignUniqueIds = (db, arr = []) =>
  arr.map((item) => ({ ...item, id: item.id || generateUniqueKey(db) }));

const diffData = (previousData, currentData) => {
  const keys = ["expense", "income", "investment"];
  const result = {};

  keys.forEach((key) => {
    const prevArr = previousData?.[key] || [];
    const currArr = currentData?.[key] || [];
    const prevMap = new Map();
    prevArr.forEach((item) => prevMap.set(item.remarks, item));

    const diffs = [];
    currArr.forEach((currItem) => {
      if (prevMap.has(currItem.remarks)) {
        const prevItem = prevMap.get(currItem.remarks);
        if (prevItem.amount !== currItem.amount) {
          diffs.push({
            ...currItem,
            prevAmount: prevItem.amount,
            type: "UPDATED",
          });
        }
        prevMap.delete(currItem.remarks);
      } else {
        diffs.push({ ...currItem, type: "CREATED" });
      }
    });
    prevMap.forEach((deletedItem) =>
      diffs.push({ ...deletedItem, type: "DELETED" })
    );

    result[key] = diffs;
  });

  return result;
};

const EMPTY_MONTH = {
  income: [{ remarks: "", amount: undefined }],
  expense: [{ remarks: "", amount: undefined }],
};

function CreateMonth() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { id } = useParams();
  const isUpdate = id != null;
  // For an update, load the record from the database (not router state), so a
  // refresh can't open an empty form that would overwrite the month on submit.
  const [initialValues, setInitialValues] = useState(
    isUpdate ? undefined : EMPTY_MONTH
  );
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    if (!isUpdate) return;
    let active = true;
    fetchAccountRecord(id)
      .then((record) => {
        if (!active) return;
        if (record) setInitialValues(stripDerived(record));
        else setLoadError("This month record could not be found.");
      })
      .catch((error) => active && setLoadError(error.message));
    return () => {
      active = false;
    };
  }, [id, isUpdate]);

  const onSubmit = async (values) => {
    const db = getDatabase(app);
    const user = getAuth().currentUser;
    if (!user) {
      showToast("You are not signed in.", "error");
      return;
    }
    const accountsPath = `${userPath(user)}/accounts`;

    try {
      // One record per month: block creating (or renaming to) a month that
      // already exists.
      const existing = await fetchAccountRows();
      const duplicate = existing.find(
        (row) => row.monthYear === values.monthYear && row.id !== id
      );
      if (duplicate) {
        showToast(
          `${values.monthYear} already exists. Open it from the list to edit it.`,
          "error"
        );
        return;
      }

      const income = assignUniqueIds(db, filterValidRows(values.income));
      const expense = assignUniqueIds(db, filterValidRows(values.expense));
      const investment = assignUniqueIds(
        db,
        filterValidRows(values.investment)
      );

      const data = {
        ...stripDerived(values),
        income,
        expense,
        investment,
        // Older saves wrote an always-empty "investments" list; remove it.
        investments: null,
        cumulativeIncome: sumAmounts(income),
        cumulativeExpense: sumAmounts(expense),
        cumulativeInvestment: sumAmounts(investment),
        timestamp: new Date().toISOString(),
      };
      const cleanData = Object.fromEntries(
        Object.entries(data).map(([key, value]) => [
          key,
          value === undefined ? null : value,
        ])
      );

      if (isUpdate) {
        const recordRef = ref(db, `${accountsPath}/${id}`);
        const previousData = (await get(recordRef)).val();
        await update(recordRef, cleanData);

        const dateKey = new Date()
          .toLocaleString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          })
          .replace(",", "");
        try {
          await set(
            child(ref(db, `${accountsPath}/accountHistory`), dateKey),
            diffData(previousData, cleanData)
          );
        } catch (error) {
          // The month is saved; only the change log failed.
          showToast(`Saved, but history not recorded: ${error.message}`, "warning");
        }

        showToast("Success! Data updated.");
        navigate(`/account/${id}`);
      } else {
        await set(push(ref(db, accountsPath)), cleanData);
        showToast("Success! Data saved.");
        navigate("/account");
      }
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  const breadcrumbItems = isUpdate
    ? [
        { label: "Back to Overview", link: "/account" },
        { label: "View Data", link: `/account/${id}` },
        { label: "Update", link: "" },
      ]
    : [
        { label: "Back to Overview", link: "/account" },
        { label: "Create New", link: "" },
      ];

  if (loadError) {
    return (
      <div className="flex flex-col gap-4">
        <CustomBreadcrumbs items={breadcrumbItems} />
        <p className="text-gray-500">{loadError}</p>
      </div>
    );
  }
  if (!initialValues) return <LoadingSpinner />;

  return (
    <div className="flex flex-col">
      <div className="mb-10">
        <CustomBreadcrumbs items={breadcrumbItems} />
      </div>
      <label className="text-xl font-bold">
        Track your expenses & investments
      </label>
      <label className="text-gray-400 mt-2">
        Add your monthly income, expenses, and investments to see how much
        you&apos;re saving. We&apos;ll use this information to help you track
        spending, set budgets, and analyze investment performance.
      </label>

      <Form
        className="flex flex-col"
        mutators={{ ...arrayMutators }}
        initialValues={initialValues}
        onSubmit={onSubmit}
        render={({ handleSubmit, pristine, form, submitting }) => (
          <form onSubmit={handleSubmit}>
            <FormLayout
              pristine={pristine}
              form={form}
              submitting={submitting}
            />
          </form>
        )}
      />
    </div>
  );
}

export default CreateMonth;
