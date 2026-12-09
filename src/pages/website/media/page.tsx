import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Button,
  Dropdown,
  Input,
  InputNumber,
  Modal,
  Select,
  Switch,
  Table,
} from "antd";
import type { MenuProps } from "antd";
import type { ColumnsType } from "antd/es/table";
import toast from "react-hot-toast";
import {
  IconDotsVertical,
  IconEdit,
  IconFilter,
  IconPhoto,
  IconPlus,
  IconReload,
  IconSearch,
  IconTrash,
  IconUpload,
  IconX,
} from "@tabler/icons-react";
import {
  createStorefrontMediaAction,
  deleteStorefrontMediaAction,
  getStorefrontMediaAction,
  updateStorefrontMediaAction,
} from "@/actions/settingActions";
import { useConfirmationDialog } from "@/contexts/ConfirmationDialogContext";
import { getUrlString, syncUrlParams } from "@/lib/urlFilters";
import PageContainer from "@/pages/components/container/PageContainer";
import Spinner from "@/pages/components/shared/Spinner";
import {
  compressImageUnderLimit,
  MAX_STOREFRONT_MEDIA_BYTES,
} from "@/utils/imageCompression";

type SlotType = "hero_slide" | "category_card" | "editorial_feature" | "banner";

interface StorefrontMediaItem {
  id: string;
  slot: SlotType;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  imageUrl: string;
  altText: string;
  fileName: string;
  order: number;
  isActive: boolean;
}

const SLOT_LABELS: Record<SlotType, string> = {
  hero_slide: "Hero Slide",
  category_card: "Category Card",
  editorial_feature: "Editorial Feature",
  banner: "Campaign Banner",
};

const SLOT_OPTIONS: { value: SlotType; label: string }[] = [
  { value: "hero_slide", label: SLOT_LABELS.hero_slide },
  { value: "category_card", label: SLOT_LABELS.category_card },
  { value: "editorial_feature", label: SLOT_LABELS.editorial_feature },
  { value: "banner", label: SLOT_LABELS.banner },
];

const EMPTY_FORM = {
  slot: "hero_slide" as SlotType,
  eyebrow: "",
  title: "",
  subtitle: "",
  ctaLabel: "",
  ctaHref: "",
  secondaryCtaLabel: "",
  secondaryCtaHref: "",
  altText: "",
  order: 1,
  isActive: true,
};

export default function StorefrontMediaPage({ embedded = false }: { embedded?: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<StorefrontMediaItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState(() =>
    embedded ? "" : getUrlString(searchParams, "search", ""),
  );
  const [search, setSearch] = useState(() =>
    embedded ? "" : getUrlString(searchParams, "search", ""),
  );
  const [slotFilter, setSlotFilter] = useState(() =>
    embedded ? "all" : getUrlString(searchParams, "slot", "all"),
  );
  const [statusFilter, setStatusFilter] = useState(() =>
    embedded ? "all" : getUrlString(searchParams, "status", "all"),
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<StorefrontMediaItem | null>(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [compressing, setCompressing] = useState(false);
  const { showConfirmation } = useConfirmationDialog();

  const fetchMedia = async () => {
    try {
      setLoading(true);
      const res = await getStorefrontMediaAction();
      setItems(Array.isArray(res) ? res : []);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to load media";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, []);

  const persistFilters = (nextSearch: string, nextSlot: string, nextStatus: string) => {
    if (embedded) return;
    syncUrlParams(
      setSearchParams,
      {
        search: nextSearch.trim(),
        slot: nextSlot,
        status: nextStatus,
      },
      { slot: "all", status: "all" },
    );
  };

  const handleApplyFilters = () => {
    const trimmed = searchInput.trim();
    setSearch(trimmed);
    persistFilters(trimmed, slotFilter, statusFilter);
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setSearch("");
    setSlotFilter("all");
    setStatusFilter("all");
    persistFilters("", "all", "all");
  };

  const visibleItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      if (slotFilter !== "all" && item.slot !== slotFilter) return false;
      if (statusFilter === "active" && !item.isActive) return false;
      if (statusFilter === "hidden" && item.isActive) return false;
      if (!term) return true;
      return (
        item.title?.toLowerCase().includes(term) ||
        item.eyebrow?.toLowerCase().includes(term) ||
        item.subtitle?.toLowerCase().includes(term) ||
        item.ctaHref?.toLowerCase().includes(term)
      );
    });
  }, [items, search, slotFilter, statusFilter]);

  const openCreateModal = () => {
    setEditing(null);
    setFormState({
      ...EMPTY_FORM,
      slot: slotFilter !== "all" ? (slotFilter as SlotType) : "hero_slide",
      order: items.length + 1,
    });
    setFile(null);
    setPreviewUrl("");
    setModalOpen(true);
  };

  const openEditModal = (item: StorefrontMediaItem) => {
    setEditing(item);
    setFormState({
      slot: item.slot,
      eyebrow: item.eyebrow || "",
      title: item.title || "",
      subtitle: item.subtitle || "",
      ctaLabel: item.ctaLabel || "",
      ctaHref: item.ctaHref || "",
      secondaryCtaLabel: item.secondaryCtaLabel || "",
      secondaryCtaHref: item.secondaryCtaHref || "",
      altText: item.altText || "",
      order: item.order ?? 1,
      isActive: Boolean(item.isActive),
    });
    setFile(null);
    setPreviewUrl(item.imageUrl);
    setModalOpen(true);
  };

  const handleFileSelect = async (nextFile?: File) => {
    if (!nextFile) return;
    try {
      setCompressing(true);
      const result = await compressImageUnderLimit(nextFile, {
        maxBytes: MAX_STOREFRONT_MEDIA_BYTES,
        maxDimension: 1600,
      });
      if (result.file.size > MAX_STOREFRONT_MEDIA_BYTES) {
        toast.error("Please select a smaller image");
        return;
      }
      setFile(result.file);
      setPreviewUrl(URL.createObjectURL(result.file));
      toast.success("Image ready");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to prepare image";
      toast.error(msg);
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async () => {
    const title = formState.title.trim();
    if (!title) {
      toast.error("Headline title is required");
      return;
    }
    if (!editing && !file) {
      toast.error("Please select an image");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        ...formState,
        title,
        altText: formState.altText.trim() || title,
      };
      const fd = new FormData();
      fd.append("data", JSON.stringify(payload));
      if (file) {
        fd.append("image", file);
      }

      if (editing) {
        await updateStorefrontMediaAction(editing.id, fd);
        toast.success("Media updated");
      } else {
        await createStorefrontMediaAction(fd);
        toast.success("Media added");
      }
      setModalOpen(false);
      await fetchMedia();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to save media";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: StorefrontMediaItem) => {
    showConfirmation({
      title: "DELETE MEDIA?",
      message: `Remove "${item.title}" from the storefront? This action cannot be undone.`,
      variant: "danger",
      confirmText: "Delete",
      onSuccess: async () => {
        try {
          await deleteStorefrontMediaAction(item.id);
          setItems((prev) => prev.filter((x) => x.id !== item.id));
          toast.success("Media deleted");
        } catch (e: unknown) {
          const msg = e instanceof Error ? e.message : "Failed to delete media";
          toast.error(msg);
        }
      },
    });
  };

  const renderStatusPill = (isActive: boolean) => (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono border ${
        isActive
          ? "bg-emerald-50 text-emerald-700 border-emerald-200/60"
          : "bg-panel text-text-muted border-card-border"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isActive ? "bg-emerald-500 animate-pulse" : "bg-text-muted"
        }`}
      />
      {isActive ? "ACTIVE" : "HIDDEN"}
    </span>
  );

  const columns: ColumnsType<StorefrontMediaItem> = [
    {
      title: "Media",
      key: "media",
      render: (_, record) => (
        <div className="flex items-center gap-3 min-w-[260px]">
          <img
            src={record.imageUrl}
            alt={record.altText || record.title}
            className="w-20 h-12 rounded-lg object-cover border border-card-border bg-panel shrink-0"
          />
          <div className="min-w-0">
            {record.eyebrow && (
              <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted block truncate">
                {record.eyebrow}
              </span>
            )}
            <div className="text-sm font-semibold text-text-main truncate">
              {record.title}
            </div>
            {record.subtitle && (
              <div className="text-xs text-text-sub truncate max-w-[360px]">
                {record.subtitle}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Placement",
      dataIndex: "slot",
      key: "slot",
      width: 170,
      render: (slot: SlotType) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-panel text-text-main border border-card-border">
          {SLOT_LABELS[slot] || slot}
        </span>
      ),
    },
    {
      title: "Link",
      dataIndex: "ctaHref",
      key: "ctaHref",
      width: 220,
      ellipsis: true,
      render: (href: string) => (
        <span className="text-xs font-mono text-text-sub">{href || "\u2014"}</span>
      ),
    },
    {
      title: "Order",
      dataIndex: "order",
      key: "order",
      width: 90,
      align: "center",
      sorter: (a, b) => (a.order ?? 0) - (b.order ?? 0),
      render: (order: number) => (
        <span className="text-xs font-mono font-semibold text-text-main">
          #{order ?? 0}
        </span>
      ),
    },
    {
      title: "Status",
      dataIndex: "isActive",
      key: "isActive",
      width: 120,
      align: "center",
      render: (isActive: boolean) => renderStatusPill(isActive),
    },
    {
      title: "",
      key: "actions",
      width: 56,
      align: "center",
      render: (_, record) => {
        const menuItems: MenuProps["items"] = [
          {
            key: "edit",
            icon: <IconEdit size={14} />,
            label: "Edit",
            onClick: () => openEditModal(record),
          },
          { type: "divider" },
          {
            key: "delete",
            icon: <IconTrash size={14} />,
            label: "Delete",
            danger: true,
            onClick: () => handleDelete(record),
          },
        ];
        return (
          <Dropdown menu={{ items: menuItems }} trigger={["click"]} placement="bottomRight">
            <button
              type="button"
              className="p-1.5 rounded-md hover:bg-panel text-text-muted hover:text-text-sub transition-colors cursor-pointer border-none bg-transparent"
              aria-label={`Actions for ${record.title}`}
            >
              <IconDotsVertical size={16} />
            </button>
          </Dropdown>
        );
      },
    },
  ];

  const isHero = formState.slot === "hero_slide";
  const isBanner = formState.slot === "banner";
  const showSubtitle = isHero || formState.slot === "editorial_feature";

  const content = (
    <div className="w-full space-y-6">
      {/* Header (standalone page matches ERP header standard) */}
      {!embedded && (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-1 h-8 bg-brand rounded-full shrink-0" />
            <div>
              <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-text-sub leading-none mb-1 font-mono block">
                Storefront CMS
              </span>
              <div className="flex items-center gap-2 font-mono">
                <h2 className="text-2xl font-bold font-display text-text-main tracking-tight leading-none m-0">
                  Media Management
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-panel text-text-sub border border-card-border">
                  {visibleItems.length} Total
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={fetchMedia}
              aria-label="Refresh media"
              className="p-2.5 rounded-xl border border-card-border bg-card hover:bg-panel text-text-sub transition-colors cursor-pointer"
            >
              <IconReload size={16} />
            </button>
            <Button
              type="primary"
              icon={<IconPlus size={16} />}
              onClick={openCreateModal}
              className="bg-brand hover:bg-brand-hover border-none h-10 px-4 rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-2"
            >
              New Media
            </Button>
          </div>
        </div>
      )}

      {/* Filter Panel */}
      <div className="bg-card border border-card-border rounded-xl p-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <Input
            prefix={<IconSearch size={15} className="text-text-sub" />}
            placeholder="Search media by title, eyebrow, or link..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onPressEnter={handleApplyFilters}
            allowClear
            onClear={() => {
              setSearchInput("");
              setSearch("");
              persistFilters("", slotFilter, statusFilter);
            }}
            className="rounded-xl h-10 flex-1"
          />
          <Select
            value={slotFilter}
            onChange={(val) => {
              setSlotFilter(val);
              persistFilters(search, val, statusFilter);
            }}
            className="w-full md:w-44 h-10"
            options={[{ value: "all", label: "All Placements" }, ...SLOT_OPTIONS]}
          />
          <Select
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              persistFilters(search, slotFilter, val);
            }}
            className="w-full md:w-36 h-10"
            options={[
              { value: "all", label: "All Status" },
              { value: "active", label: "Active" },
              { value: "hidden", label: "Hidden" },
            ]}
          />
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="primary"
              icon={<IconFilter size={15} />}
              onClick={handleApplyFilters}
              className="bg-brand hover:bg-brand-hover border-none h-10 px-4 rounded-xl text-xs font-bold cursor-pointer"
            >
              Filter
            </Button>
            <Button
              icon={<IconX size={15} />}
              onClick={handleClearFilters}
              className="h-10 px-4 rounded-xl border-card-border text-text-sub text-xs font-medium cursor-pointer"
            >
              Clear
            </Button>
            {embedded && (
              <Button
                type="primary"
                icon={<IconPlus size={16} />}
                onClick={openCreateModal}
                className="bg-brand hover:bg-brand-hover border-none h-10 px-4 rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-2"
              >
                New Media
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="bg-card border border-card-border rounded-2xl p-8 flex justify-center">
            <Spinner />
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="bg-card border border-card-border rounded-2xl p-6 text-center text-xs text-text-sub font-mono">
            No Storefront Media Found
          </div>
        ) : (
          visibleItems.map((record) => (
            <div
              key={record.id}
              className="bg-card border border-card-border rounded-2xl p-4 shadow-xs space-y-3"
            >
              <div className="flex items-start gap-3">
                <img
                  src={record.imageUrl}
                  alt={record.altText || record.title}
                  className="w-20 h-14 rounded-lg object-cover border border-card-border bg-panel shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wider">
                      {SLOT_LABELS[record.slot] || record.slot}
                    </span>
                    {renderStatusPill(record.isActive)}
                  </div>
                  <div className="font-bold text-sm text-text-main truncate mt-0.5">
                    {record.title}
                  </div>
                  <div className="text-[11px] font-mono text-text-sub truncate">
                    #{record.order ?? 0} &middot; {record.ctaHref || "\u2014"}
                  </div>
                </div>
              </div>
              <div className="pt-2 border-t border-card-border flex items-center justify-end gap-2">
                <Button size="small" icon={<IconEdit size={14} />} onClick={() => openEditModal(record)}>
                  Edit
                </Button>
                <Button size="small" danger icon={<IconTrash size={14} />} onClick={() => handleDelete(record)}>
                  Delete
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table Container */}
      <div className="hidden md:block bg-card border border-card-border rounded-2xl shadow-xs overflow-hidden">
        <div className="[&_.ant-table]:!bg-transparent [&_.ant-table-thead>tr>th]:!bg-surface/80 [&_.ant-table-thead>tr>th]:!text-text-sub [&_.ant-table-thead>tr>th]:!font-bold [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-wider [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-card-border [&_.ant-table-tbody>tr]:hover:!bg-surface/60 [&_.ant-table-tbody>tr>td]:!border-b [&_.ant-table-tbody>tr>td]:!border-card-border [&_.ant-table-tbody>tr>td]:!py-3.5">
          <Table
            scroll={{ x: "max-content" }}
            columns={columns}
            dataSource={visibleItems}
            loading={{ spinning: loading, indicator: <Spinner size="small" /> }}
            rowKey="id"
            pagination={{ pageSize: 10, showSizeChanger: true, position: ["bottomRight"] }}
          />
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={saving}
        title={
          <span className="text-base font-bold text-text-main">
            {editing ? "Edit Media" : "New Media"}
          </span>
        }
        okText="Save Media"
        maskClosable={false}
        width={600}
      >
        <div className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-text-sub block mb-1">
                Placement
              </label>
              <Select
                value={formState.slot}
                onChange={(val) => setFormState((s) => ({ ...s, slot: val }))}
                options={SLOT_OPTIONS}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-text-sub block mb-1">
                Display Order
              </label>
              <InputNumber
                min={0}
                value={formState.order}
                onChange={(v) => setFormState((s) => ({ ...s, order: Number(v || 0) }))}
                className="w-full"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-text-sub block mb-1">
              Image {editing ? "(optional)" : "*"}
            </label>
            <label className="flex flex-col items-center justify-center border border-dashed border-border-strong rounded-xl p-4 bg-surface hover:border-text-main cursor-pointer transition-colors">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="max-h-40 rounded-lg object-cover mb-2"
                />
              ) : (
                <IconPhoto size={26} className="text-text-muted mb-1.5" />
              )}
              <span className="text-xs font-semibold text-text-main flex items-center gap-1.5">
                <IconUpload size={14} />
                {compressing
                  ? "Preparing image..."
                  : file
                    ? file.name
                    : "Click to select image"}
              </span>
              <input
                type="file"
                accept="image/*"
                disabled={compressing}
                className="hidden"
                onChange={(e) => {
                  void handleFileSelect(e.target.files?.[0]);
                }}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className={isBanner ? "sm:col-span-2" : ""}>
              <label className="text-xs font-semibold text-text-sub block mb-1">
                Headline Title *
              </label>
              <Input
                value={formState.title}
                onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                placeholder="Curated for Every Day."
                className="rounded-xl"
              />
            </div>
            {!isBanner && (
              <div>
                <label className="text-xs font-semibold text-text-sub block mb-1">
                  Eyebrow
                </label>
                <Input
                  value={formState.eyebrow}
                  onChange={(e) => setFormState((s) => ({ ...s, eyebrow: e.target.value }))}
                  placeholder="FOOTWEAR ARCHIVE"
                  className="rounded-xl"
                />
              </div>
            )}
          </div>

          {showSubtitle && (
            <div>
              <label className="text-xs font-semibold text-text-sub block mb-1">
                Subtitle
              </label>
              <Input.TextArea
                rows={2}
                value={formState.subtitle}
                onChange={(e) => setFormState((s) => ({ ...s, subtitle: e.target.value }))}
                placeholder="Short description displayed with the visual"
                className="rounded-xl"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!isBanner && (
              <div>
                <label className="text-xs font-semibold text-text-sub block mb-1">
                  Button Label
                </label>
                <Input
                  value={formState.ctaLabel}
                  onChange={(e) => setFormState((s) => ({ ...s, ctaLabel: e.target.value }))}
                  placeholder="Shop New Arrivals"
                  className="rounded-xl"
                />
              </div>
            )}
            <div className={isBanner ? "sm:col-span-2" : ""}>
              <label className="text-xs font-semibold text-text-sub block mb-1">
                Destination Link
              </label>
              <Input
                value={formState.ctaHref}
                onChange={(e) => setFormState((s) => ({ ...s, ctaHref: e.target.value }))}
                placeholder="/collections/new-arrivals"
                className="rounded-xl"
              />
            </div>
            {isHero && (
              <>
                <div>
                  <label className="text-xs font-semibold text-text-sub block mb-1">
                    Secondary Button Label
                  </label>
                  <Input
                    value={formState.secondaryCtaLabel}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, secondaryCtaLabel: e.target.value }))
                    }
                    placeholder="Explore All"
                    className="rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-text-sub block mb-1">
                    Secondary Link
                  </label>
                  <Input
                    value={formState.secondaryCtaHref}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, secondaryCtaHref: e.target.value }))
                    }
                    placeholder="/collections/products"
                    className="rounded-xl"
                  />
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-text-sub block mb-1">
                Alt Text
              </label>
              <Input
                value={formState.altText}
                onChange={(e) => setFormState((s) => ({ ...s, altText: e.target.value }))}
                placeholder="Defaults to headline title"
                className="rounded-xl"
              />
            </div>
            <div className="flex items-center justify-between pt-5">
              <span className="text-xs font-semibold text-text-sub">Status</span>
              <Switch
                checked={formState.isActive}
                checkedChildren="ACTIVE"
                unCheckedChildren="HIDDEN"
                onChange={(val) => setFormState((s) => ({ ...s, isActive: val }))}
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <PageContainer title="Media Management" description="Storefront Media Management">
      {content}
    </PageContainer>
  );
}
