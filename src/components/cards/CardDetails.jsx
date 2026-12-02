import { useEffect, useState } from "react";
import LoadingSpinner from "../custom/LoadingSpinner";
import { Button, Checkbox, TextField, IconButton } from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import CustomBreadcrumbs from "../custom/Breadcrumbs";
import { useParams, useNavigate } from "react-router-dom";
import { getDatabase, ref, get, update } from "firebase/database";
import { getAuth } from "firebase/auth";
import app from "../../firebase";
import { useToast } from "../../context/ToastContext";
import { formatDueDate, getCurrentCycle } from "../../utils/cardUtils";

const CardDetails = () => {
  const { cardId } = useParams();
  const [card, setCard] = useState(null);
  const [form, setForm] = useState({
    cardName: "",
    bankName: "",
    statementDate: "",
    dueDate: "",
    totalDue: "",
    amountPaid: "",
    billPaid: false,
  });
  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    const db = getDatabase(app);
    const auth = getAuth();
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (!user) return;
      const email = user.email.replace(/\./g, "_");

      const cardSnap = await get(ref(db, `users/${email}/cards/${cardId}`));
      const cardData = cardSnap.val() || {};
      setCard(cardData);

      // Only read the current bill here; it's written on Save. (Creating an
      // empty one on view made the list show "Due in X days" for ₹0.)
      const { key } = getCurrentCycle(cardData);
      const statement = cardData.statements?.[key] || {};
      setForm({
        cardName: cardData.cardName || "",
        bankName: cardData.bankName || "",
        statementDate: cardData.statementDate || "",
        dueDate: cardData.dueDate || "",
        totalDue: statement.totalDue || "",
        amountPaid: statement.amountPaid || "",
        billPaid: statement.billPaid || false,
      });
    });
    return () => unsubscribe();
  }, [cardId]);

  const handleChange = (e) => {
    const { name, value, checked } = e.target;
    if (name === "billPaid") {
      if (checked) {
        setForm((prev) => ({
          ...prev,
          billPaid: true,
          amountPaid: prev.totalDue,
        }));
      } else {
        setForm((prev) => ({
          ...prev,
          billPaid: false,
          amountPaid: "",
        }));
      }
    } else if (name === "totalDue") {
      setForm((prev) => {
        const newTotalDue = value;
        const autoPaid = prev.amountPaid === newTotalDue;
        return {
          ...prev,
          totalDue: newTotalDue,
          amountPaid: prev.billPaid ? newTotalDue : prev.amountPaid,
          billPaid: autoPaid ? true : prev.billPaid,
        };
      });
    } else if (name === "amountPaid") {
      setForm((prev) => {
        const newAmountPaid = value;
        const autoPaid = newAmountPaid === prev.totalDue;
        return {
          ...prev,
          amountPaid: newAmountPaid,
          billPaid: autoPaid ? true : prev.billPaid,
        };
      });
    } else {
      setForm((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleEdit = () => navigate(`/cards/${cardId}/edit`);

  const handleSave = async () => {
    const db = getDatabase(app);
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user) return;
    const email = user.email.replace(/\./g, "_");
    const { key } = getCurrentCycle(card);
    try {
      await update(
        ref(db, `users/${email}/cards/${cardId}/statements/${key}`),
        {
          totalDue: form.totalDue,
          amountPaid: form.amountPaid,
          billPaid: form.billPaid,
          updatedAt: new Date().toISOString(),
        }
      );
      navigate("/cards", { state: { showSuccess: true } });
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  if (!card) return <LoadingSpinner />;

  const { dueDate: currentDueDate } = getCurrentCycle(card);

  const breadcrumbItems = [
    { label: "Cards", link: "/cards" },
    { label: "All Cards", link: "/cards/list" },
    { label: card.cardName || "Card Details", link: "" },
  ];
  return (
    <div className="p-4">
      <div className="mb-6">
        <CustomBreadcrumbs items={breadcrumbItems} />
      </div>
      <div className="flex items-center mb-4">
        <h2 className="font-bold text-lg mr-2">
          {form.cardName} ({form.bankName})
        </h2>
        <span className="text-gray-500 mr-2">
          Statement: {form.statementDate} | Due: {form.dueDate}
        </span>
        <IconButton
          size="small"
          onClick={handleEdit}
          aria-label="Edit Card Info"
        >
          <EditIcon fontSize="small" />
        </IconButton>
      </div>
      <TextField
        label="Total Due"
        name="totalDue"
        type="number"
        value={form.totalDue}
        onChange={handleChange}
        fullWidth
        margin="normal"
      />
      <TextField
        label="Amount Paid"
        name="amountPaid"
        type="number"
        value={form.amountPaid}
        onChange={handleChange}
        fullWidth
        margin="normal"
        disabled={form.billPaid}
      />
      <div className="flex items-center mt-2">
        <Checkbox
          name="billPaid"
          checked={form.billPaid}
          onChange={handleChange}
        />
        <span>
          {currentDueDate
            ? `Mark bill due ${formatDueDate(currentDueDate)} as paid`
            : "Mark current bill as paid"}
        </span>
      </div>
      <div className="pt-6 flex flex-row gap-2">
        <Button
          variant="contained"
          color="primary"
          onClick={handleSave}
          className="mt-4"
        >
          Save
        </Button>
        <Button
          variant="text"
          onClick={() => navigate(`/cards/${cardId}/statements`)}
          className="mt-2 ml-2"
        >
          View Card Details
        </Button>
      </div>
    </div>
  );
};

export default CardDetails;
