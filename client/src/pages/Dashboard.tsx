import { useState, useEffect, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import type { Category, DashboardSummary, Expense, User } from '../types';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);


  const [title, setTitle] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [categoryId, setCategoryId] = useState<number>(1);
  const [expenseDate, setExpenseDate] = useState('');
  const [isSplit, setIsSplit] = useState(false);
  const [splitWithUserIds, setSplitWithUserIds] = useState<number []>([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    try {
      const [summaryRes, expensesRes, categoriesRes, usersRes] = await Promise.all([
        api.get<DashboardSummary>('/dashboard/summary'),
        api.get<Expense[]>('/expenses'),
        api.get<Category[]>('/expenses/categories'),
        api.get<User[]>('/auth/users'),
      ]);

      setSummary(summaryRes.data);
      setExpenses(expensesRes.data);
      setCategories(categoriesRes.data);
      setUsers(usersRes.data);

      if (categoriesRes.data.length > 0 && !categoryId) {
        setCategoryId(categoriesRes.data[0].id);
      }

    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  const toggleFriendSelection = (friendId: number) => {
  setSplitWithUserIds((prev) =>
    prev.includes(friendId)
      ? prev.filter((id) => id !== friendId)
      : [...prev, friendId]
  );
};
  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleAddExpense = async (e: SyntheticEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await api.post('/expenses', {
        title,
        total_amount: Number(totalAmount),
        category_id: Number(categoryId),
        expense_date: expenseDate || undefined,
        is_split: isSplit,
      split_with_user_ids: isSplit ? splitWithUserIds : [],
      });

   
      setTitle('');
      setTotalAmount('');
      setExpenseDate('');
      setIsSplit(false);
      setSplitWithUserIds([]);
      await fetchDashboardData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to add expense.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSettleSplit = async (splitId: number) => {
    try {
      await api.patch(`/expenses/splits/${splitId}/settle`);
      await fetchDashboardData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to settle split.');
    }
  };

  const handleDeleteExpense = async (expenseId: number) => {
    try {
      await api.delete(`/expenses/${expenseId}`);
      await fetchDashboardData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete expense.');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return <div className="loading-screen">Loading your finances...</div>;
  }

  return (
    <div className="dashboard-wrapper">
      {/* Top Navbar */}
      <header className="navbar">
        <h1>Expense Splitter</h1>
        <div className="nav-user">
          <span>Hi, <strong>{user?.name}</strong></span>
          <button onClick={handleLogout} className="btn-logout">Logout</button>
        </div>
      </header>

      <main className="dashboard-main">
        {error && <div className="error-banner">{error}</div>}

        {/* Summary Cards */}
        <section className="summary-grid">
          <div className="summary-card">
            <h3>Total Spent (This Month)</h3>
            <p className="amount">₹{summary?.total_spent ?? 0}</p>
          </div>
          <div className="summary-card owed-to-me">
            <h3>Owed to Me</h3>
            <p className="amount">₹{summary?.total_owed_to_me ?? 0}</p>
          </div>
          <div className="summary-card i-owe">
            <h3>I Owe</h3>
            <p className="amount">₹{summary?.total_i_owe ?? 0}</p>
          </div>
        </section>

        {/* Middle Section: Add Expense Form + Category Breakdown */}
        <section className="content-grid">
          {/* Add Expense Form */}
          <div className="panel">
            <h2>Add New Expense</h2>
            <form onSubmit={handleAddExpense} className="expense-form">
              <div className="form-group">
                <label>Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Dinner, Cab, Groceries"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Amount (₹)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    placeholder="500"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Date (Optional)</label>
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                />
              </div>

  <div className="checkbox-group">
  <input
    id="isSplit"
    type="checkbox"
    checked={isSplit}
    onChange={(e) => {
      setIsSplit(e.target.checked);
      if (!e.target.checked) setSplitWithUserIds([]);
    }}
  />
  <label htmlFor="isSplit">Split equally with friends</label>
</div>

{isSplit && (
  <div className="form-group">
    <label>Select Friends ({splitWithUserIds.length} selected)</label>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '10px', border: '1px solid #d1d5db', borderRadius: '8px' }}>
      {users.map((u) => (
        <label key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={splitWithUserIds.includes(u.id)}
            onChange={() => toggleFriendSelection(u.id)}
          />
          <span>{u.name} ({u.email})</span>
        </label>
      ))}
    </div>

    {splitWithUserIds.length > 0 && Number(totalAmount) > 0 && (
      <p style={{ marginTop: '8px', fontSize: '0.88rem', color: '#2563eb' }}>
        Split equally among {splitWithUserIds.length + 1} people: ₹{(Number(totalAmount) / (splitWithUserIds.length + 1)).toFixed(2)} each
      </p>
    )}
  </div>
)}

              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Add Expense'}
              </button>
            </form>
          </div>

          {/* Category Breakdown */}
          <div className="panel">
            <h2>Spending by Category</h2>
            <ul className="category-list">
              {summary?.category_breakdown.map((item) => (
                <li key={item.category_id} className="category-item">
                  <span>{item.category_name}</span>
                  <strong>₹{item.total}</strong>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Expense History */}
        <section className="panel">
          <h2>Recent Expenses & Splits</h2>
          {expenses.length === 0 ? (
            <p className="empty-text">No expenses recorded yet. Add one above!</p>
          ) : (
            <div className="expense-list">
              {expenses.map((exp) => {
                const isPaidByMe = exp.paid_by_user_id === user?.id;
                return (
                  <div key={`${exp.id}-${exp.split_id ?? 'personal'}`} className="expense-card">
                    <div className="expense-info">
                      <div className="expense-header">
                        <strong>{exp.title}</strong>
                        <span className="badge">{exp.category_name}</span>
                        {exp.is_split && (
                          <span className={`badge ${exp.is_settled ? 'settled' : 'pending'}`}>
                            {exp.is_settled ? 'Settled' : 'Pending Split'}
                          </span>
                        )}
                      </div>
                      <p className="expense-meta">
                        Paid by <strong>{isPaidByMe ? 'You' : exp.paid_by_name}</strong> on{' '}
                        {new Date(exp.expense_date).toLocaleDateString()}
                        {exp.is_split && exp.owed_by_name && (
                          <> • Split with <strong>{exp.owed_by_user_id === user?.id ? 'You' : exp.owed_by_name}</strong> (₹{exp.amount_owed})</>
                        )}
                      </p>
                    </div>

                    <div className="expense-actions">
                      <span className="expense-amount">₹{exp.total_amount}</span>

                      {exp.is_split && !exp.is_settled && exp.split_id && (
                        <button
                          onClick={() => handleSettleSplit(exp.split_id!)}
                          className="btn-settle"
                        >
                          Settle Up
                        </button>
                      )}

                      {isPaidByMe && (
                        <button
                          onClick={() => handleDeleteExpense(exp.id)}
                          className="btn-delete"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}