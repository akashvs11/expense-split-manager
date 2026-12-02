
import {Router,Request,Response} from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/authMiddleware.js';


const router = Router();

router.post('/register',async(req:Request,res:Response):Promise<void>=>{
        const {name,email,password} = req.body;

        if(!name || !email || !password){
            res.status(400).json({message:'Name,email and password are required'});
            return;
        }

        try{
            const existingUser = await pool.query('SELECT id FROM users WHERE email = $1',[email]);
            
            if(existingUser.rows.length > 0){
                res.status(409).json({message:'Email is already registered'});
                return;
            }

            const saltRounds = 10;
            const passwordHash = await bcrypt.hash (password,saltRounds);

            const result = await pool.query(
                'INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email,created_at',
                [name,email,passwordHash]
            );

            const newUser = result.rows[0];

            const token = jwt.sign(
                {id:newUser.id,email:newUser.email},
            process.env.JWT_SECRET as string,
        {expiresIn:'7d'}
    );
    
    res.status(201).json({message:'User registered',token,user:newUser})
        }
        catch(error){
            console.error('Regisertration is went wrong',error);
            res.status(500).json({message:'server problem during reggistration'});
        }
})





router.post('/login',async(req:Request,res:Response):Promise<void>=>{
    const{email,password}  = req.body;

    if(!email || !password){
        res.status(400).json({message:'email and password are required'});
        return;
    }

    try{
        const result = await pool.query('SELECT * FROM users WHERE email = $1',[email]);
        if(result.rows.length==0){
            res.status(401).json({message:'Invalid email or password'});
            return;
        }

        const user  = result.rows[0];
        const isMatch = await bcrypt.compare(password,user.password_hash);

        if(!isMatch){
            res.status(401).json({message:'Invalid email or password'});
            return;
        }

        const token = jwt.sign({id:user.id,email:user.email},
            process.env.JWT_SECRET as string,
            {expiresIn:'7d'}       
        );
        res.json({message:'Login successful',
            token,
            user:{
                id:user.id,
                name:user.name,
                email:user.email,
            }
        });
    }
    catch(error){
        console.error('login error',error);
        res.status(500).json({message:'server error during login'});
    }
})





router.get('/users',authenticateToken,async(req:Request,res:Response):Promise<void>=>{
    try{
        const result = await pool.query('SELECT id,name,email FROM users WHERE id !=$1 ORDER BY name ASC',
            [req.user?.id]
        );
        res.json(result.rows);
    }
    catch(error){
        console.error('Fetch users error:',error);
        res.status(500).json({message:'failed to fetch users.'});
    }
})

export default router;
