import React, { useEffect, useState } from "react";
import { Button, Input, InputNumber, Modal, Select, Switch, Tag } from "antd";
import {
  getStorefrontMediaAction,
  createStorefrontMediaAction,
  updateStorefrontMediaAction,
  deleteStorefrontMediaAction,
} from "@/actions/settingActions";
import {
  compressImageUnderLimit,
  MAX_STOREFRONT_MEDIA_BYTES,
} from "@/utils/imageCompression";
import { useConfirmationDialog } from "@/contexts/ConfirmationDialogContext";
import EmptyState from "@/components/EmptyState";
import Spinner from "@/pages/components/shared/Spinner";
import toast from "react-hot-toast";
import {
  IconPhoto,
  IconPlus,
  IconEdit,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react";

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

const SLOT_OPTIONS: { value: SlotType; label: string }[] = [
  { value: "hero_slide", label: "Hero Carousel Slide" },
  { value: "category_card", label: "Category Showcase Card" },
  { value: "editorial_feature", label: "Editorial Feature Block" },
  { value: "banner", label: "Full-Bleed Campaign Banner" },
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

export default function StorefrontMediaPage() {
  const [items, setItems] = useState<StorefrontMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [slotFilter, setSlotFilter] = useState<string>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<StorefrontMediaItem | null>(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [compressing, setCompressing] = useState(false);
  const [compressionStats, setCompressionStats] = useState<string>("");
  const { showConfirmation } = useConfirmationDialog();

  const fetchMedia = async () => {
    try {
      setLoading(true);
      const res = await getStorefrontMediaAction();
      setItems(Array.isArray(res) ? res : []);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to load storefront media";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, []);

  const openCreateModal = () => {
    setEditing(null);
    setFormState({
      ...EMPTY_FORM,
      slot: slotFilter !== "all" ? (slotFilter as SlotType) : "hero_slide",
      order: items.length + 1,
    });
    setFile(null);
    setPreviewUrl("");
    setCompressionStats("");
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
    setCompressionStats("");
    setModalOpen(true);
  };

  const formatKb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

  const handleFileSelect = async (nextFile?: File) => {
    if (!nextFile) return;
    try {
      setCompressing(true);
      const result = await compressImageUnderLimit(nextFile, {
        maxBytes: MAX_STOREFRONT_MEDIA_BYTES,
        maxDimension: 1600,
      });
      if (result.file.size > MAX_STOREFRONT_MEDIA_BYTES) {
        toast.error("Compressed image still exceeds 200 KB limit");
        return;
      }
      setFile(result.file);
      setPreviewUrl(URL.createObjectURL(result.file));
      setCompressionStats(
        `${formatKb(result.originalSize)} -> ${formatKb(result.compressedSize)} (${result.width}x${result.height})`,
      );
      toast.success(`Compressed to ${formatKb(result.compressedSize)} (<= 200 KB)`);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Image compression failed";
      toast.error(msg);
      setCompressionStats("");
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async () => {
    if (!formState.title.trim()) {
      toast.error("Headline title is required");
      return;
    }
    if (!editing && !file) {
      toast.error("Please select an image to upload to R2");
      return;
    }
    if (file && file.size > MAX_STOREFRONT_MEDIA_BYTES) {
      toast.error("Media file exceeds 200 KB limit");
      return;
    }

    try {
      setSaving(true);
      const fd = new FormData();
      fd.append("data", JSON.stringify(formState));
      if (file) {
        fd.append("image", file);
      }

      if (editing) {
        await updateStorefrontMediaAction(editing.id, fd);
        toast.success("Storefront media updated");
      } else {
        await createStorefrontMediaAction(fd);
        toast.success("Image uploaded to R2 and saved to database");
      }
      setModalOpen(false);
      await fetchMedia();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to save storefront media";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: StorefrontMediaItem) => {
    showConfirmation({
      title: "Delete Storefront Media?",
      message: `Remove "${item.title}" from the database and Cloudflare R2 storage?`,
      variant: "danger",
      confirmText: "Delete",
      onSuccess: async () => {
        try {
          await deleteStorefrontMediaAction(item.id);
          setItems((prev) => prev.filter((x) => x.id !== item.id));
          toast.success("Media deleted");
        } catch (e: unknown) {
          const msg = e instanceof Error ? e.message : "Delete failed";
          toast.error(msg);
        }
      },
    });
  };

  const visibleItems =
    slotFilter === "all" ? items : items.filter((i) => i.slot === slotFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-text-main m-0">
            Media Management (Storefront R2 + MySQL)
          </h3>
          <p className="text-xs text-text-sub m-0 mt-1">
            Curate hero slides, category showcase cards, editorial visuals &amp; campaign banners (auto-compressed &le; 200 KB before upload).
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Select
            value={slotFilter}
            onChange={setSlotFilter}
            className="min-w-[180px]"
            options={[
              { value: "all", label: "All Slots" },
              ...SLOT_OPTIONS,
            ]}
          />
          <Button
            type="primary"
            icon={<IconPlus size={16} />}
            onClick={openCreateModal}
          >
            Upload Media
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <Spinner />
        </div>
      ) : visibleItems.length === 0 ? (
        <EmptyState
          title="No Storefront Media"
          subtitle="Upload hero, category, or editorial visuals to render dynamically on neverbe.lk."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleItems.map((item) => (
            <div
              key={item.id}
              className="bg-card dark:bg-card-dark border border-card-border dark:border-card-border-dark rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs"
            >
              <div>
                <div className="relative aspect-[16/10] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={item.altText || item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <Tag color="#0a0a0a" className="m-0 font-mono text-[10px] uppercase">
                      {item.slot}
                    </Tag>
                    {!item.isActive && (
                      <Tag color="default" className="m-0 font-mono text-[10px] uppercase">
                        Hidden
                      </Tag>
                    )}
                  </div>
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-text-sub truncate">
                      {item.eyebrow || item.id}
                    </span>
                    <span className="text-[10px] font-mono text-text-sub">
                      #{item.order}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-text-main m-0">
                    {item.title}
                  </h4>
                  {item.subtitle && (
                    <p className="text-xs text-text-sub line-clamp-2 m-0">
                      {item.subtitle}
                    </p>
                  )}
                </div>
              </div>
              <div className="px-4 py-3 border-t border-card-border dark:border-card-border-dark bg-slate-50/80 dark:bg-slate-800/50 flex items-center justify-between">
                <span className="text-[11px] font-mono text-text-sub truncate max-w-[160px]">
                  {item.ctaHref || "/"}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    size="small"
                    type="text"
                    icon={<IconEdit size={15} />}
                    onClick={() => openEditModal(item)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="small"
                    type="text"
                    danger
                    icon={<IconTrash size={15} />}
                    onClick={() => handleDelete(item)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={saving}
        title={editing ? `Edit ${editing.id}` : "Upload Storefront Media"}
        okText={editing ? "Save Changes" : "Upload to R2 & Save"}
        width={640}
      >
        <div className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold block mb-1">Slot</label>
              <Select
                value={formState.slot}
                onChange={(val) => setFormState((s) => ({ ...s, slot: val }))}
                options={SLOT_OPTIONS}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Sort Order</label>
              <InputNumber
                min={0}
                value={formState.order}
                onChange={(v) => setFormState((s) => ({ ...s, order: Number(v || 0) }))}
                className="w-full"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">
              Campaign Image {editing ? "(optional replacement)" : "(required)"}
            </label>
            <label className="flex flex-col items-center justify-center border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 bg-slate-50 dark:bg-slate-800/40 hover:border-slate-900 cursor-pointer transition-colors">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="max-h-44 rounded-lg object-cover mb-2"
                />
              ) : (
                <IconPhoto size={28} className="text-text-sub mb-1.5" />
              )}
              <span className="text-xs font-semibold text-text-main flex items-center gap-1.5">
                <IconUpload size={14} />
                {compressing
                  ? "Compressing image to <= 200 KB..."
                  : file
                    ? `${file.name} (${formatKb(file.size)})`
                    : "Click to select image (Auto-compressed to <= 200 KB)"}
              </span>
              {compressionStats && (
                <span className="text-[11px] font-mono text-emerald-700 mt-1">
                  {compressionStats}
                </span>
              )}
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
            <div>
              <label className="text-xs font-semibold block mb-1">Eyebrow Tag</label>
              <Input
                value={formState.eyebrow}
                onChange={(e) => setFormState((s) => ({ ...s, eyebrow: e.target.value }))}
                placeholder="e.g. FOOTWEAR ARCHIVE"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Headline Title *</label>
              <Input
                value={formState.title}
                onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                placeholder="e.g. Curated for Every Day."
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">Subtitle / Description</label>
            <Input.TextArea
              rows={2}
              value={formState.subtitle}
              onChange={(e) => setFormState((s) => ({ ...s, subtitle: e.target.value }))}
              placeholder="Short editorial description shown in hero or feature card"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Primary CTA Label</label>
              <Input
                value={formState.ctaLabel}
                onChange={(e) => setFormState((s) => ({ ...s, ctaLabel: e.target.value }))}
                placeholder="Shop New Arrivals"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Primary CTA Link</label>
              <Input
                value={formState.ctaHref}
                onChange={(e) => setFormState((s) => ({ ...s, ctaHref: e.target.value }))}
                placeholder="/collections/new-arrivals"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Secondary CTA Label</label>
              <Input
                value={formState.secondaryCtaLabel}
                onChange={(e) => setFormState((s) => ({ ...s, secondaryCtaLabel: e.target.value }))}
                placeholder="Explore All"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Secondary CTA Link</label>
              <Input
                value={formState.secondaryCtaHref}
                onChange={(e) => setFormState((s) => ({ ...s, secondaryCtaHref: e.target.value }))}
                placeholder="/collections/products"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold block mb-1">Image Alt Text</label>
              <Input
                value={formState.altText}
                onChange={(e) => setFormState((s) => ({ ...s, altText: e.target.value }))}
                placeholder="Accessible description of the photo"
              />
            </div>
            <div className="flex items-center justify-between pt-5">
              <span className="text-xs font-semibold">Active on Site</span>
              <Switch
                checked={formState.isActive}
                onChange={(val) => setFormState((s) => ({ ...s, isActive: val }))}
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
