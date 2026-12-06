import { ReactNode, useEffect } from "react";
import { PageLoader } from "../shared/Spinner";

type Props = {
  description?: string;
  children?: ReactNode;
  title?: string;
  loading?: boolean;
  loadingTip?: string;
};

const PageContainer = ({ title, children, loading, loadingTip }: Props) => {
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  if (loading) {
    return <PageLoader tip={loadingTip} />;
  }

  return <div className="flex-1 flex flex-col">{children}</div>;
};

export default PageContainer;
