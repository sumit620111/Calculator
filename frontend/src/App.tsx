import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import RequireAuth from './components/RequireAuth';
import Layout from './components/Layout';
import AuthPage from './pages/AuthPage';
import AddExpense from './pages/AddExpense';
import Dashboard from './pages/Dashboard';
import Expenses from './pages/Expenses';
import GroupDetails from './pages/GroupDetails';
import Groups from './pages/Groups';
import Settlements from './pages/Settlements';
import { AuthProvider } from './context/AuthContext';

export default function App() {
  return <BrowserRouter><AuthProvider><Routes>
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/signup" element={<AuthPage mode="signup" />} />
    <Route element={<RequireAuth />}><Route element={<Layout />}>
    <Route index element={<Dashboard />} />
    <Route path="groups" element={<Groups />} />
    <Route path="groups/:id" element={<GroupDetails />} />
    <Route path="expenses/new" element={<AddExpense />} />
    <Route path="expenses" element={<Expenses />} />
    <Route path="settlements" element={<Settlements />} />
    </Route></Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></AuthProvider></BrowserRouter>;
}
