export interface User{
    id:number;
    name:string;
    email:string;
}

export interface AuthResponse{
    message:string;
    token:string;
    user:User;
}

export interface Category{
    id:number;
    name:string;
}

export interface Expense{
    id:number;
    title:string;
    total_amount:string;
    expense_date:string;
    is_split:boolean;
    paid_by_user_id:number;
    paid_by_name:string;
    category_id:number;
    category_name:string;
    split_id:number | null;
    owed_by_user_id:number | null;
    owed_by_name:string | null;
    amount_owed:string | null;
    is_settled:boolean | null;    
}

export interface CategoryTotal{
    category_id:number;
    category_name:string;
    total:number;
}

export interface DashboardSummary{
    total_spent:number;
    total_owed_to_me:number;
    total_i_owe:number;
    category_breakdown:CategoryTotal[];
}