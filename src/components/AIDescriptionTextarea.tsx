import React, { useState } from "react";
import { Button, Spin, Input } from "antd";
import { IconSparkles } from "@tabler/icons-react";
import {
  generateProductDescription,
  type GenerateDescriptionInput,
} from "@/actions/aiActions";
import toast from "react-hot-toast";

interface AIDescriptionTextareaProps {
  value?: string;
  onChange?: (value: string) => void;
  aiContext: GenerateDescriptionInput;
  contextTitle?: string;
  disabled?: boolean;
  rows?: number;
  placeholder?: string;
  className?: string;
  maxLength?: number;
}

const AIDescriptionTextarea: React.FC<AIDescriptionTextareaProps> = ({
  value = "",
  onChange,
  aiContext,
  disabled,
  rows = 4,
  placeholder = "Write a description, or click ✨ Smart Generate...",
  className,
  maxLength,
}) => {
  const [generating, setGenerating] = useState(false);

  const handleGenerateAI = async () => {
    if (!aiContext.name) {
      toast.error("Please fill in the name field first");
      return;
    }
    setGenerating(true);
    try {
      const desc = await generateProductDescription({
        ...aiContext,
        maxLength: maxLength ?? aiContext.maxLength,
      });

      // Optional: Clean up markdown from the response if the LLM still returns some
      // For plain text areas, we might want to strip **, #, etc.
      let plainDesc = desc;
      // Remove bold tags
      plainDesc = plainDesc.replace(/\*\*(.*?)\*\*/g, "$1");
      // Remove italic tags
      plainDesc = plainDesc.replace(/_(.*?)_/g, "$1");
      // Remove headings
      plainDesc = plainDesc.replace(/^#+\s+/gm, "");
      // Remove unordered lists
      plainDesc = plainDesc.replace(/^[*\-]\s+/gm, "");

      plainDesc = plainDesc.trim();
      if (maxLength && plainDesc.length > maxLength) {
        plainDesc = plainDesc.slice(0, maxLength).trimEnd();
      }
      onChange?.(plainDesc);
      toast.success("Description generated!");
    } catch (e: unknown) {
      const err = e as { message?: string };
      toast.error(err.message ?? "Failed to generate description");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div
      className={`border border-border-strong rounded-lg overflow-hidden focus-within:border-blue-500 transition-colors ${className || ""}`}
    >
      {/* Toolbar */}
      <div className="flex items-center justify-end px-2 py-1.5 bg-surface border-b border-card-border">
        <Button
          type="primary"
          size="small"
          icon={generating ? <Spin size="small" /> : <IconSparkles size={13} />}
          onClick={handleGenerateAI}
          disabled={disabled || generating}
          className="flex items-center gap-1 text-xs font-black uppercase tracking-widest bg-green-600 hover:bg-green-700 border-none shadow-lg shadow-green-100 h-8 px-4 rounded-xl transition-all hover:scale-[1.02]"

        >
          {generating ? "ORCHESTRATING..." : "Smart Generate"}
        </Button>
      </div>

      {/* Textarea */}
      <Input.TextArea
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled || generating}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        className="w-full px-3 py-2.5 text-sm text-text-main bg-white resize-none outline-none disabled:bg-surface disabled:text-text-muted placeholder:text-text-muted border-none"
        style={{
          lineHeight: 1.5,
          boxShadow: "none",
        }}
        variant="borderless"
      />

      {/* Footer hint */}
      <div className="px-3 py-1.5 bg-surface border-t border-card-border flex items-center justify-end">
        <span
          className={`text-[10px] ${
            maxLength && (value?.length ?? 0) > maxLength
              ? "text-red-600 font-semibold"
              : "text-text-muted"
          }`}
        >
          {value?.length ?? 0}
          {maxLength ? ` / ${maxLength}` : ""} chars
        </span>
      </div>
    </div>
  );
};

export default AIDescriptionTextarea;
