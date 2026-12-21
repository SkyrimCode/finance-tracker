import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./components/Home";
import Login from "./components/Login";
import Protected from "./components/Protected";
import AppShell from "./components/layout/AppShell";
import ListAccount from "./components/account/ListAccount";
import CreateMonth from "./components/account/CreateMonth";
import ViewMonthData from "./components/account/ViewMonthData";
import Cards from "./components/cards/Cards";
import { AddCard, EditCard } from "./components/cards/CardForm";
import CardDetails from "./components/cards/CardDetails";
import CardStatements from "./components/cards/CardStatements";
import AccessRequests from "./components/admin/AccessRequests";
import { useAccess } from "./hooks/useAccess";

// The database rules refuse non-admins anyway; this just keeps them off the page
const AdminOnly = ({ children }) => (useAccess().isAdmin ? children : <Navigate to="/" replace />);

const App = () => (
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route element={<Protected />}>
      <Route element={<AppShell />}>
        <Route path="/" element={<Home />} />
        <Route path="/account" element={<ListAccount />} />
        <Route path="/account/new" element={<CreateMonth />} />
        <Route path="/account/:id" element={<ViewMonthData />} />
        <Route path="/account/:id/update" element={<CreateMonth />} />

        <Route path="/cards" element={<Cards />} />
        {/* The card list now lives on /cards */}
        <Route path="/cards/list" element={<Navigate to="/cards" replace />} />
        <Route path="/cards/add" element={<AddCard />} />
        <Route path="/cards/:cardId" element={<CardDetails />} />
        <Route path="/cards/:cardId/edit" element={<EditCard />} />
        <Route path="/cards/:cardId/statements" element={<CardStatements />} />

        <Route path="/admin/access" element={<AdminOnly><AccessRequests /></AdminOnly>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Route>
  </Routes>
);

export default App;
