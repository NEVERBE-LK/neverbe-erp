import api from "@/lib/api";

// ============ PROMOTIONS ACTIONS ============

export const addPromotionAction = async (data: FormData) => {
  try {
    const response = await api.post(
      "/api/v1/erp/settings/ecom-web/promotions",
      data,
    );
    return response.data;
  } catch (e: unknown) {
    const err = e as {
      response?: { data?: { message?: string } };
      message?: string;
    };
    throw new Error(err.response?.data?.message ?? err.message);
  }
};

export const getPromotionsAction = async () => {
  try {
    const response = await api.get("/api/v1/erp/settings/ecom-web/promotions");
    return response.data;
  } catch (e: unknown) {
    const err = e as {
      response?: { data?: { message?: string } };
      message?: string;
    };
    throw new Error(err.response?.data?.message ?? err.message);
  }
};

export const deletePromotionAction = async (id: string) => {
  try {
    const response = await api.delete(
      `/api/v1/erp/settings/ecom-web/promotions/${id}`,
    );
    return response.data;
  } catch (e: unknown) {
    const err = e as {
      response?: { data?: { message?: string } };
      message?: string;
    };
    throw new Error(err.response?.data?.message ?? err.message);
  }
};

// ============ NAVIGATION ACTIONS ============

export const getNavigationAction = async () => {
  try {
    const response = await api.get("/api/v1/erp/settings/ecom-web/navigation");
    return response.data;
  } catch (e: unknown) {
    const err = e as {
      response?: { data?: { message?: string } };
      message?: string;
    };
    throw new Error(err.response?.data?.message ?? err.message);
  }
};

export const saveNavigationAction = async (data: unknown) => {
  try {
    const formData = new FormData();
    formData.append("data", JSON.stringify(data));
    const response = await api.post(
      "/api/v1/erp/settings/ecom-web/navigation",
      formData,
    );
    return response.data;
  } catch (e: unknown) {
    const err = e as {
      response?: { data?: { message?: string } };
      message?: string;
    };
    throw new Error(err.response?.data?.message ?? err.message);
  }
};

// ============ STOREFRONT MEDIA ACTIONS ============

const extractErrMsg = (e: unknown): string => {
  const err = e as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return err.response?.data?.message ?? err.message ?? "Request failed";
};

export const getStorefrontMediaAction = async (slot?: string) => {
  try {
    const response = await api.get("/api/v1/erp/settings/ecom-web/media", {
      params: slot ? { slot } : undefined,
    });
    return response.data;
  } catch (e: unknown) {
    throw new Error(extractErrMsg(e));
  }
};

export const createStorefrontMediaAction = async (data: FormData) => {
  try {
    const response = await api.post(
      "/api/v1/erp/settings/ecom-web/media",
      data,
    );
    return response.data;
  } catch (e: unknown) {
    throw new Error(extractErrMsg(e));
  }
};

export const updateStorefrontMediaAction = async (
  id: string,
  data: FormData,
) => {
  try {
    const response = await api.put(
      `/api/v1/erp/settings/ecom-web/media/${id}`,
      data,
    );
    return response.data;
  } catch (e: unknown) {
    throw new Error(extractErrMsg(e));
  }
};

export const deleteStorefrontMediaAction = async (id: string) => {
  try {
    const response = await api.delete(
      `/api/v1/erp/settings/ecom-web/media/${id}`,
    );
    return response.data;
  } catch (e: unknown) {
    throw new Error(extractErrMsg(e));
  }
};
