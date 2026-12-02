import { useEffect, useState } from "react";
import { fetchCards, fetchRowsData } from "../components/utils/Fetcher";
import { useToast } from "../context/ToastContext";

// Month rows built from the user's transactions, oldest first.
export function useMonthRows() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => fetchRowsData(setRows, setLoading), []);
  return { rows, loading };
}

// The user's credit cards. cards is null while loading.
export function useCards() {
  const { showToast } = useToast();
  const [cards, setCards] = useState(null);

  useEffect(() => {
    let active = true;
    fetchCards()
      .then((list) => active && setCards(list))
      .catch((error) => {
        if (!active) return;
        showToast(error.message, "error");
        setCards([]);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  return { cards, loading: cards === null };
}
