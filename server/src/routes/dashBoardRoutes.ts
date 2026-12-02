import { Router, Request, Response } from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateToken);


router.get('/summary', async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?.id;

  try {
   
    const totalSpentRes = await pool.query(
      `SELECT COALESCE(SUM(total_amount), 0) AS total_spent
       FROM expenses
       WHERE paid_by_user_id = $1
         AND DATE_TRUNC('month', expense_date) = DATE_TRUNC('month', CURRENT_DATE)`,
      [userId]
    );

  
    const categoryBreakdownRes = await pool.query(
      `SELECT 
         c.id AS category_id,
         c.name AS category_name,
         COALESCE(SUM(e.total_amount), 0) AS total
       FROM categories c
       LEFT JOIN expenses e 
         ON c.id = e.category_id 
         AND e.paid_by_user_id = $1
         AND DATE_TRUNC('month', e.expense_date) = DATE_TRUNC('month', CURRENT_DATE)
       GROUP BY c.id, c.name
       ORDER BY total DESC`,
      [userId]
    );

   
    const owedToMeRes = await pool.query(
      `SELECT COALESCE(SUM(es.amount_owed), 0) AS total_owed_to_me
       FROM expense_splits es
       JOIN expenses e ON es.expense_id = e.id
       WHERE e.paid_by_user_id = $1 AND es.is_settled = FALSE`,
      [userId]
    );

   
    const iOweRes = await pool.query(
      `SELECT COALESCE(SUM(amount_owed), 0) AS total_i_owe
       FROM expense_splits
       WHERE owed_by_user_id = $1 AND is_settled = FALSE`,
      [userId]
    );

    res.json({
      total_spent: Number(totalSpentRes.rows[0].total_spent),
      total_owed_to_me: Number(owedToMeRes.rows[0].total_owed_to_me),
      total_i_owe: Number(iOweRes.rows[0].total_i_owe),
      category_breakdown: categoryBreakdownRes.rows.map((row) => ({
        category_id: row.category_id,
        category_name: row.category_name,
        total: Number(row.total),
      })),
    });
  } catch (error) {
    console.error('Dashboard summary error:', error);
    res.status(500).json({ message: 'Failed to load dashboard summary.' });
  }
});


router.patch('/splits/:splitId/settle', async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?.id;
  const { splitId } = req.params;

  try {
   
    const result = await pool.query(
      `UPDATE expense_splits es
       SET is_settled = TRUE
       FROM expenses e
       WHERE es.expense_id = e.id
         AND es.id = $1
         AND (e.paid_by_user_id = $2 OR es.owed_by_user_id = $2)
       RETURNING es.*`,
      [splitId, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Split record not found or unauthorized.' });
      return;
    }

    res.json({
      message: 'Split settled successfully!',
      split: result.rows[0],
    });
  } catch (error) {
    console.error('Settle split error:', error);
    res.status(500).json({ message: 'Failed to settle split.' });
  }
});


router.post('/budgets', async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?.id;
  const { category_id, monthly_limit, month_year } = req.body;

  if (!category_id || !monthly_limit || !month_year) {
    res.status(400).json({ message: 'Category, monthly limit, and month_year (YYYY-MM) are required.' });
    return;
  }

  try {
    const result = await pool.query(
      `INSERT INTO budgets (user_id, category_id, monthly_limit, month_year)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, category_id, month_year)
       DO UPDATE SET monthly_limit = EXCLUDED.monthly_limit
       RETURNING *`,
      [userId, category_id, monthly_limit, month_year]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Save budget error:', error);
    res.status(500).json({ message: 'Failed to save budget.' });
  }
});


router.get('/budgets', async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?.id;
  const monthYear = (req.query.month_year as string) || new Date().toISOString().slice(0, 7);

  try {
    const result = await pool.query(
      `SELECT 
         b.id,
         b.category_id,
         c.name AS category_name,
         b.monthly_limit,
         b.month_year
       FROM budgets b
       JOIN categories c ON b.category_id = c.id
       WHERE b.user_id = $1 AND b.month_year = $2
       ORDER BY c.id ASC`,
      [userId, monthYear]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Fetch budgets error:', error);
    res.status(500).json({ message: 'Failed to fetch budgets.' });
  }
});

export default router;