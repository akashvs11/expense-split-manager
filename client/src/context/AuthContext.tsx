import { createContext,useContext,useState,useEffect,type ReactNode} from "react";
import type{User} from '../types';

interface AuthContextType{
    user:User | null;
    token:string | null;
    login:(token:string,user:User)=>void;
    logout:()=>void;
    isAuthenticated:boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider  = ({children}:{children:ReactNode})=>{
    const [user,setUser] = useState <User | null>(null);
    const [token,setToken] = useState<string |null>(localStorage.getItem('token'));

    useEffect (()=>{
        const savedUser = localStorage.getItem('user');
        const savedToken = localStorage.getItem('token');
        if(savedUser && savedToken){
            setUser(JSON.parse(savedUser));
            setToken(savedToken);
        }
    },[]);

    const login = (newToken :string, newUser:User)=>{
        localStorage.setItem('token',newToken);
        localStorage.setItem('user',JSON.stringify(newUser));
        setToken(newToken);
        setUser(newUser);
    };

    const logout = ()=>{
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
};

return(
    <AuthContext.Provider
    value={{user,
        token,
        login,
        logout,
        isAuthenticated:Boolean(token),
    }}>{children}</AuthContext.Provider>
);
};

export const useAuth  = ():AuthContextType => {
   const context = useContext(AuthContext);
    if(!context){
        throw new Error('useAuth mush be used within an AuthProvider');
    }
    return context;
}