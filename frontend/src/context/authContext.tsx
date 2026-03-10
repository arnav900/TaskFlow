import React, { createContext, useReducer } from "react";
import type { ReactNode } from "react";

type User = {
  id: string;
  name: string;
  email: string;
};

type authState = User | null;
type authAction = { type: "login"; payload: User } | { type: "logout" };

export function authReducer(curState:authState, curAction:authAction){
    if(curAction.type === "login")return curAction.payload;
    else if(curAction.type === "logout")return null;
    else return curState;
}

type authContextType = {
  user: authState;
  dispatch: React.Dispatch<authAction>;
};

export const AuthContext = createContext<authContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, dispatch] = useReducer(authReducer, null);

  return (
    <AuthContext.Provider value={{ user, dispatch }}>
      {children}
    </AuthContext.Provider>
  );
};