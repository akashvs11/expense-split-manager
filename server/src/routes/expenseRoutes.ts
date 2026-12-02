import { Router,Request,Response } from "express";
import pool from '../config/db.js';
import { authenticateToken } from "../middleware/authMiddleware.js";

const router  = Router();
router.use(authenticateToken);





router.get('/categories',async(req:Request,res:Response):Promise<void>=>{
    try{
        const result = await pool.query('SELECT id,name FROM categories ORDER BY id ASC');
        res.json(result.rows);
    }
    catch(error){
        console.error('fetch categories error:',error);
        res.status(500).json({message:'failed to fetch categories'});
    }
})






router.get('/',async(req:Request,res:Response):Promise<void>=>{
    const userId  = req.user?.id;

    try{
        const query = `SELECT 
        e.id,
        e.title,
        e.total_amount,
        e.expense_date,
        e.is_split,
        e.paid_by_user_id,
        u.name AS paid_by_name,
        c.name AS category_name,
        es.id AS split_id,
        es.owed_by_user_id,
        ou.name AS owed_by_name,
        es.amount_owed,
        es.is_settled
        FROM expenses e
        JOIN categories c ON e.category_id = c.id
        JOIN users u ON e.paid_by_user_id  = u.id
        LEFT JOIN expense_splits es ON e.id = es.expense_id
        LEFT JOIN users ou ON es.owed_by_user_id = ou.id
        WHERE e.paid_by_user_id = $1 OR es.owed_by_user_id = $1
        ORDER BY e.expense_date DESC,e.id DESC`;

        const result = await pool.query(query,[userId]);
        res.json(result.rows);
    }
    catch(error){
        console.error("fetch expensess error:",error);
        res.status(500).json({message:'Failed to fetch expenses'})
        }
});






router.post('/', async (req: Request, res: Response): Promise<void> => {
  const paidByUserId = req.user?.id;
  const { title, total_amount, category_id, expense_date, is_split, split_with_user_ids } = req.body;

  if (!title || !total_amount || !category_id) {
    res.status(400).json({ message: 'Title, amount, and category are required' });
    return;
  }


  const selectedUserIds: number[] = Array.isArray(split_with_user_ids)
    ? split_with_user_ids.map(Number).filter((id) => !isNaN(id) && id !== paidByUserId)
    : [];

  if (is_split && selectedUserIds.length === 0) {
    res.status(400).json({ message: 'Please select at least one friend to split with' });
    return;
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const expenseResult = await client.query(
      `INSERT INTO expenses (paid_by_user_id, category_id, title, total_amount, expense_date, is_split)
       VALUES ($1, $2, $3, $4, COALESCE($5, CURRENT_DATE), $6)
       RETURNING *`,
      [paidByUserId, category_id, title, total_amount, expense_date || null, Boolean(is_split)]
    );

    const newExpense = expenseResult.rows[0];
    const createdSplits = [];

    if (is_split) {
      const totalPeople = selectedUserIds.length + 1;
      const equalShare = Number((Number(total_amount) / totalPeople).toFixed(2));

      for (const friendId of selectedUserIds) {
        const splitResult = await client.query(
          `INSERT INTO expense_splits (expense_id, owed_by_user_id, amount_owed)
           VALUES ($1, $2, $3)
           RETURNING *`,
          [newExpense.id, friendId, equalShare]
        );
        createdSplits.push(splitResult.rows[0]);
      }
    }

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Expense added successfully',
      expense: newExpense,
      splits: createdSplits,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create expense error:', error);
    res.status(500).json({ message: 'Failed to create expense' });
  } finally {
    client.release();
  }
});






router.delete('/:id',async(req:Request,res:Response):Promise<void>=>{
    const userId = req.user?.id;
    const expenseId = req.params.id;
 
    try{
const result = await pool.query('DELETE FROM expenses WHERE id = $1 AND paid_by_user_id = $2 RETURNING id',
    [expenseId,userId]
);
if(result.rows.length===0){
    res.status(404).json({message:'expense not found or unauthorized'});
    return;
}
res.json({message:'expese deleted successfully',id:expenseId});
    }
    catch(error){   
        console.error('Delete expensen error:',error);
        res.status(500).json({message:'failed to delete expense'})
    }
});



router.patch('/splits/:id/settle', async (req: Request, res: Response): Promise<void> => {
  const userId = req.user?.id;
  const splitId = req.params.id;

  try {
    const result = await pool.query(
      `UPDATE expense_splits es
       SET is_settled = true
       FROM expenses e
       WHERE es.expense_id = e.id
         AND es.id = $1
         AND (e.paid_by_user_id = $2 OR es.owed_by_user_id = $2)
       RETURNING es.*`,
      [splitId, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ message: 'Split not found or unauthorized' });
      return;
    }

    res.json({ message: 'Split settled successfully', split: result.rows[0] });
  } catch (error) {
    console.error('Settle split error:', error);
    res.status(500).json({ message: 'Failed to settle split' });
  }
});

export default router;