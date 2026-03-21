import React, { createContext, useReducer } from "react";
import type { ReactNode } from "react";

type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
};

type authState = User | null;
type authAction = { type: "login"; payload: User } | { type: "logout" };

// 1. Read from localStorage when the app first loads
const getInitialState = (): authState => {
  try {
    const storedUser = localStorage.getItem("user");
    return storedUser ? JSON.parse(storedUser) : null;
  } catch (error) {
    return null;
  }
};

export function authReducer(curState: authState, curAction: authAction) {
  if (curAction.type === "login") {
    // 2. Save the user (with avatar) to localStorage whenever they log in or update
    localStorage.setItem("user", JSON.stringify(curAction.payload));
    return curAction.payload;
  } else if (curAction.type === "logout") {
    localStorage.removeItem("user");
    return null;
  } else {
    return curState;
  }
}

type authContextType = {
  user: authState;
  dispatch: React.Dispatch<authAction>;
};

export const AuthContext = createContext<authContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  // 4. Initialize useReducer with the data from localStorage instead of null!
  const [user, dispatch] = useReducer(authReducer, getInitialState());

  return (
    <AuthContext.Provider value={{ user, dispatch }}>
      {children}
    </AuthContext.Provider>
  );
};