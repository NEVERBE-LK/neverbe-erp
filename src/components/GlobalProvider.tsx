import { ReactNode, useEffect } from "react";
import { useDispatch } from "react-redux";
import { setUser, setLoading } from "@/lib/authSlice/authSlice";
import { checkUserAction } from "@/actions/authActions";
import { clearERPAuth, getERPToken } from "@/lib/authToken";
import { User } from "@/model/User";

const GlobalProvider = ({ children }: { children: ReactNode }) => {
  const dispatch = useDispatch();

  useEffect(() => {
    let active = true;

    const handleUnauthorized = () => {
      if (!active) return;
      clearERPAuth();
      dispatch(setUser(null));
    };
    window.addEventListener("neverbe-erp-unauthorized", handleUnauthorized);

    // 1. Instant hydration from localStorage when a JWT token is present
    const token = getERPToken();
    if (!token) {
      clearERPAuth();
      dispatch(setUser(null));
      return () => {
        active = false;
        window.removeEventListener("neverbe-erp-unauthorized", handleUnauthorized);
      };
    }

    try {
      const cached = window.localStorage.getItem("nvrUser");
      if (cached) {
        const cachedUser: User = JSON.parse(cached);
        if (cachedUser && cachedUser.userId) {
          dispatch(setUser(cachedUser));
        }
      }
    } catch (err) {
      console.warn("Failed to parse cached nvrUser", err);
    }

    // 2. Verify active JWT session against Go server
    checkUserAction()
      .then((verifiedUser) => {
        if (!active) return;
        if (verifiedUser && verifiedUser.userId) {
          window.localStorage.setItem("nvrUser", JSON.stringify(verifiedUser));
          dispatch(setUser(verifiedUser));
        } else {
          clearERPAuth();
          dispatch(setUser(null));
        }
      })
      .catch(() => {
        if (!active) return;
        // Clear session only if token was already wiped (e.g. 401); otherwise keep offline cache
        if (!getERPToken()) {
          dispatch(setUser(null));
        } else {
          dispatch(setLoading(false));
        }
      });

    return () => {
      active = false;
      window.removeEventListener("neverbe-erp-unauthorized", handleUnauthorized);
    };
  }, [dispatch]);

  return <>{children}</>;
};

export default GlobalProvider;
