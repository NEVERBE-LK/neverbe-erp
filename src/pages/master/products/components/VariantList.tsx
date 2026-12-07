import React from "react";
import { ProductVariant } from "@/model/ProductVariant";
import { Table, Empty } from "antd";
import { IconEdit, IconTrash, IconPlus } from "@tabler/icons-react";
import { ColumnsType } from "antd/es/table";

interface VariantListProps {
  variants: ProductVariant[];
  onAddVariant: () => void;
  onEditVariant: (index: number) => void;
  onDeleteVariant: (index: number) => void;
}

const VariantList: React.FC<VariantListProps> = ({
  variants,
  onAddVariant,
  onEditVariant,
  onDeleteVariant,
}) => {
  const columns: ColumnsType<ProductVariant> = [
    {
      title: "Variant Name",
      dataIndex: "variantName",
      key: "variantName",
      render: (text) => (
        <span className="text-sm font-semibold text-text-main">
          {text}
        </span>
      ),
    },
    {
      title: "Sizes",
      dataIndex: "sizes",
      key: "sizes",
      render: (sizes: string[]) => (
        <div className="flex flex-wrap gap-1">
          {sizes && sizes.length > 0 ? (
            sizes.map((size) => (
              <span
                key={size}
                className="px-2 py-0.5 bg-panel border border-card-border/80 rounded-md text-[11px] font-mono font-medium text-text-sub"
              >
                {size}
              </span>
            ))
          ) : (
            <span className="text-text-muted text-xs italic">No sizes</span>
          )}
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      align: "center",
      width: 100,
      render: (status: boolean) => (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
          status
            ? "bg-emerald-50 text-emerald-700 border-emerald-200/60"
            : "bg-panel text-text-muted border-card-border"
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${status ? "bg-emerald-500 animate-pulse" : "bg-text-muted"}`} />
          {status ? "ACTIVE" : "INACTIVE"}
        </span>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      align: "right",
      width: 90,
      render: (_, __, index) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => onEditVariant(index)}
            className="p-1.5 rounded-md hover:bg-panel text-text-muted hover:text-text-sub transition-colors cursor-pointer"
          >
            <IconEdit size={15} />
          </button>
          <button
            type="button"
            onClick={() => onDeleteVariant(index)}
            className="p-1.5 rounded-md hover:bg-red-50 text-text-muted hover:text-red-600 transition-colors cursor-pointer"
          >
            <IconTrash size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="mt-4 space-y-3">
      <div className="flex justify-between items-center">
        <h4 className="text-xs font-bold text-text-sub uppercase tracking-wider m-0 font-mono">
          Product Variants
        </h4>
        <button
          type="button"
          onClick={onAddVariant}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
        >
          <IconPlus size={14} />
          Add Variant
        </button>
      </div>

      <div className="bg-white border border-card-border/80 rounded-2xl shadow-xs overflow-hidden">
        <Table
          scroll={{ x: 'max-content' }}
          dataSource={variants}
          columns={columns}
          rowKey={(record) => record.variantId || Math.random().toString()}
          pagination={false}
          size="small"
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={<span className="text-text-muted text-xs">No variants added yet</span>}
              />
            ),
          }}
          className="[&_.ant-table]:!bg-transparent [&_.ant-table-thead>tr>th]:!bg-surface/80 [&_.ant-table-thead>tr>th]:[&_.ant-table-thead>tr>th]:!text-text-muted [&_.ant-table-thead>tr>th]:!font-bold [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-wider [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-card-border [&_.ant-table-thead>tr>th]:[&_.ant-table-tbody>tr]:hover:!bg-surface/60 [&_.ant-table-tbody>tr]:[&_.ant-table-tbody>tr>td]:!border-b [&_.ant-table-tbody>tr>td]:!border-card-border [&_.ant-table-tbody>tr>td]:[&_.ant-table-tbody>tr>td]:!py-3"
        />
      </div>
    </div>
  );
};

export default VariantList;
