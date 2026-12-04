import api from "@/lib/api";
import { clearERPAuth, getERPToken, setERPToken } from "@/lib/authToken";
import { User } from "@/model/User";

export const logoutUserAction = async () => {
  try {
    if (getERPToken()) {
      await api.post("/api/v1/auth/logout").catch(() => {});
    }
  } finally {
    clearERPAuth();
  }
};

export const authenticateUserAction = async (
  email: string,
  password: string,
): Promise<User> => {
  const response = await api.post("/api/v1/auth/login", { email, password });
  const token = response.data?.token;
  const user: User | undefined = response.data?.user;
  if (!token || !user) {
    throw new Error("Invalid authentication response from server");
  }
  setERPToken(token);
  window.localStorage.setItem("nvrUser", JSON.stringify(user));
  return user;
};

export const checkUserAction = async (): Promise<User | null> => {
  const token = getERPToken();
  if (!token) return null;
  const response = await api.get("/api/v1/auth/me");
  return response.data?.user || response.data || null;
};
