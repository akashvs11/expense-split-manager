import express ,{Request,Response} from "express";
import cors from 'cors';
import dotenv from 'dotenv';
import pool from './config/db.js';
import authRoutes from './routes/authRoutes.js'
import expenseRoutes from './routes/expenseRoutes.js';
import dashboardRoutes from './routes/dashBoardRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use('/api/auth',authRoutes);
app.use('/api/expenses',expenseRoutes);
app.use('/api/dashboard',dashboardRoutes);

app.get('/api/health',async(req:Request,res:Response)=>{

    try{
        const result = await pool.query('SELECT NOW()');
        res.json({
            status:'OK',
            message:'server and postgresql connected',
            dbTime:result.rows[0].now
        })
    }
    catch(err){
        console.error('Database connection error:',err);
        res.status(500).json({status:'Error',message:'Database connection failed'});
    }
});


app.listen(PORT,()=>{
    console.log(`server running on http://localhost:${PORT}`)
})
