import React, { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Table, Empty } from "antd";
import { parseToDayjs } from "@/utils/dateUtils";
import {
  IconEdit,
  IconRuler,
  IconPhoto,
} from "@tabler/icons-react";
import api from "@/lib/api";
import { Product } from "@/model/Product";
import PageContainer from "@/pages/components/container/PageContainer";
import { useAppSelector } from "@/lib/hooks";
import type { ColumnsType } from "antd/es/table";
import { ProductVariant } from "@/model/ProductVariant";
import { InventoryItem } from "@/model/InventoryItem";

const ProductViewPage = () => {
  const params = useParams();
  const navigate = useNavigate();
  const id = params.productId as string;
  const { currentUser } = useAppSelector((state) => state.authSlice);

  const [product, setProduct] = useState<Product | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);

  useEffect(() => {
    if (!id || !currentUser) return;
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [productRes, inventoryRes] = await Promise.all([
          api.get(`/api/v1/erp/master/products/${id}`),
          api.get(`/api/v1/erp/inventory?productId=${id}&size=100`),
        ]);

        if (productRes.data) {
          const prod: Product = productRes.data;
          setProduct(prod);
          setActiveImage(prod.thumbnail?.url || null);
        } else {
          setError("Product not found.");
        }

        if (inventoryRes.data && inventoryRes.data.dataList) {
          setInventory(inventoryRes.data.dataList);
        }
      } catch (err) {
        console.error("Error fetching data:", err);
        setError("Failed to load product details.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, currentUser]);

  const allImages = product
    ? [
        ...(product.thumbnail ? [product.thumbnail] : []),
        ...(product.variants?.flatMap((v) => v.images || []) || []),
      ]
    : [];

  const variantColumns: ColumnsType<ProductVariant> = [
    {
      title: "Variant Name",
      dataIndex: "variantName",
      key: "variantName",
      render: (text: string) => (
        <span className="font-semibold text-text-main text-xs">{text}</span>
      ),
    },
    {
      title: "Variant ID",
      dataIndex: "variantId",
      key: "variantId",
      render: (text: string) => (
        <span className="font-mono text-[11px] text-text-muted">{text}</span>
      ),
    },
    {
      title: "Sizes",
      dataIndex: "sizes",
      key: "sizes",
      render: (sizes: string[]) => (
        <div className="flex flex-wrap gap-1">
          {sizes?.map((s) => (
            <span
              key={s}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono bg-panel text-text-sub border border-card-border/80"
            >
              {s}
            </span>
          ))}
        </div>
      ),
    },
    {
      title: "Available Stock",
      key: "stock",
      render: (_, record) => {
        const variantStock = inventory
          .filter((inv) => inv.variantId === record.variantId)
          .reduce((sum, item) => sum + item.quantity, 0);

        return (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
            variantStock > 0
              ? "bg-emerald-50 text-emerald-700 border-emerald-200/60"
              : "bg-rose-50 text-rose-700 border-rose-200/60"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${variantStock > 0 ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
            {variantStock} Units
          </span>
        );
      },
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (v: boolean) => (
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
          v
            ? "bg-emerald-50 text-emerald-700 border-emerald-200/60"
            : "bg-panel text-text-muted border-card-border"
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${v ? "bg-emerald-500" : "bg-text-muted"}`} />
          {v ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      title: "Images",
      dataIndex: "images",
      key: "images",
      render: (imgs: { url: string }[]) => (
        <div className="flex gap-1">
          {imgs?.slice(0, 3).map((img, i) => (
            <img
              key={i}
              src={img.url}
              className="w-7 h-7 rounded-lg object-cover border border-card-border"
              alt=""
            />
          ))}
          {(imgs?.length || 0) > 3 && (
            <span className="text-[10px] font-bold text-text-muted flex items-center">
              +{imgs.length - 3}
            </span>
          )}
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <PageContainer
        title="Loading Product..."
        loading
        loadingTip="Loading product details..."
      />
    );
  }

  if (error || !product) {
    return (
      <PageContainer title="Product Not Found">
        <Empty description={<span className="text-text-muted text-sm">{error || "Product not found"}</span>} className="mt-20">
          <Link to="/master/products">
            <button className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold cursor-pointer">
              Back to Products
            </button>
          </Link>
        </Empty>
      </PageContainer>
    );
  }

  const costPrice = product.buyingPrice || 0;
  const sellingPrice = product.sellingPrice || 0;
  const profit = sellingPrice - costPrice;
  const marginPercentage = sellingPrice > 0 ? Math.round((profit / sellingPrice) * 100) : 0;
  const totalStock = product.totalStock || 0;
  const totalInventoryValue = costPrice * totalStock;
  const potentialRevenue = sellingPrice * totalStock;

  return (
    <PageContainer
      title={product.name}
      description={`Details for ${product.name}`}
    >
      <div className="space-y-6">
        {/* Header Toolbar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-card-border/80">
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-8 bg-brand rounded-full" />
            <h1 className="text-2xl font-bold font-display text-text-main tracking-tight leading-none m-0">
              {product.name}
            </h1>
          </div>

          <button
            onClick={() => navigate(`/master/products`)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-semibold shadow-xs transition-all cursor-pointer w-full sm:w-auto"
          >
            <IconEdit size={16} />
            Edit Product
          </button>
        </div>

        {/* Top 2-Column Balanced Grid: Gallery & Product Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column (5 Cols): Media Gallery */}
          <div className="lg:col-span-5 flex flex-col space-y-4">
            <div className="bg-white border border-card-border/80 rounded-2xl p-4 shadow-xs space-y-3 flex-1 flex flex-col justify-between">
              <div className="aspect-square flex items-center justify-center rounded-xl overflow-hidden bg-surface border border-card-border/80 relative group max-h-[350px]">
                {activeImage ? (
                  <img
                    src={activeImage}
                    alt={product.name}
                    className="w-full h-full object-contain p-3 transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex flex-col items-center text-text-muted gap-2">
                    <IconPhoto size={56} stroke={1} />
                    <span className="text-xs font-bold uppercase tracking-wider font-mono">
                      No image available
                    </span>
                  </div>
                )}
              </div>

              {allImages.length > 1 && (
                <div className="grid grid-cols-5 gap-2 pt-1">
                  {allImages.slice(0, 5).map((img, i) => (
                    <div
                      key={i}
                      onClick={() => setActiveImage(img.url)}
                      className={`aspect-square rounded-lg overflow-hidden cursor-pointer border-2 transition-all duration-200 ${
                        activeImage === img.url
                          ? "border-text-main shadow-xs"
                          : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={img.url}
                        className="w-full h-full object-cover"
                        alt=""
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column (7 Cols): Single Product Details Card */}
          <div className="lg:col-span-7 flex flex-col space-y-4">
            <div className="bg-white border border-card-border/80 rounded-2xl p-5 shadow-xs flex-1 space-y-6">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-4 bg-brand rounded-full" />
                <span className="text-xs font-bold uppercase tracking-widest text-text-muted font-mono">
                  Product Details
                </span>
              </div>

              {/* Group 1: General Classification & Identity */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted font-mono">
                  General Classification & Identity
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-surface/70 p-3.5 rounded-xl border border-card-border/60">
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">SKU</div>
                    <div className="text-xs font-bold font-mono text-text-main">{product.productId}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Brand</div>
                    <div className="text-xs font-semibold text-text-main">{product.brand || "—"}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Category</div>
                    <div className="text-xs font-semibold text-text-main">{product.category || "—"}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Status</div>
                    <div>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        product.status
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200/60"
                          : "bg-panel text-text-muted border-card-border"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${product.status ? "bg-emerald-500 animate-pulse" : "bg-text-muted"}`} />
                        {product.status ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Listing</div>
                    <div>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        product.listing
                          ? "bg-blue-50 text-blue-700 border border-blue-200/60"
                          : "bg-panel text-text-muted border border-card-border"
                      }`}>
                        {product.listing ? "Listed" : "Unlisted"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Unit Weight</div>
                    <div className="text-xs font-semibold text-text-main">{product.weight ? `${product.weight} g` : "N/A"}</div>
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <div className="text-[10px] text-text-muted font-medium">Created On</div>
                    <div className="text-xs font-semibold text-text-main font-mono">
                      {(() => {
                        const parsed = parseToDayjs(product.createdAt);
                        return parsed ? parsed.format("DD MMM YYYY, HH:mm A") : "N/A";
                      })()}
                    </div>
                  </div>
                </div>
              </div>

              {/* Group 2: Financials & Pricing */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted font-mono">
                  Pricing & Profitability
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface/70 p-3.5 rounded-xl border border-card-border/60">
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Buying Price</div>
                    <div className="text-xs font-bold font-mono text-text-main">
                      LKR {costPrice.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Selling Price</div>
                    <div className="text-xs font-bold font-mono text-text-main">
                      LKR {sellingPrice.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Unit Margin</div>
                    <div className="text-xs font-bold font-mono text-emerald-600">
                      {marginPercentage}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Market Price</div>
                    <div className="text-xs font-bold font-mono text-text-sub">
                      {product.marketPrice ? `LKR ${product.marketPrice.toLocaleString()}` : "N/A"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Group 3: Inventory & Valuation */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-text-muted font-mono">
                  Stock & Valuation
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface/70 p-3.5 rounded-xl border border-card-border/60">
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Inventory Status</div>
                    <div className="text-xs font-bold text-text-main">
                      <span className={product.inStock ? "text-emerald-600" : "text-rose-500"}>
                        {product.inStock ? "In Stock" : "Out of Stock"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Total Stock Units</div>
                    <div className="text-xs font-bold font-mono text-text-main">
                      {totalStock} Units
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Inventory Value</div>
                    <div className="text-xs font-bold font-mono text-text-main">
                      LKR {totalInventoryValue.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-text-muted font-medium">Potential Revenue</div>
                    <div className="text-xs font-bold font-mono text-text-main">
                      LKR {potentialRevenue.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Section: Product Narrative Description */}
        <div className="bg-white border border-card-border/80 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1.5 h-4 bg-brand rounded-full" />
            <span className="text-xs font-bold uppercase tracking-widest text-text-muted font-mono">
              Product Narrative & Description
            </span>
          </div>
          <div
            className="text-sm text-text-sub leading-relaxed font-medium markdown-content"
            style={{ whiteSpace: "pre-wrap" }}
          >
            {product.description ? (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw]}
              >
                {product.description}
              </ReactMarkdown>
            ) : (
              <span className="italic text-text-muted">
                No description provided.
              </span>
            )}
          </div>
        </div>

        {/* Full-Width Section: Product Variants Table */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <IconRuler size={18} className="text-text-muted" />
              <span className="text-xs font-bold uppercase tracking-widest text-text-muted font-mono">
                Product Variants ({product.variants?.length || 0})
              </span>
            </div>
          </div>
          <div className="bg-white border border-card-border/80 rounded-2xl shadow-xs overflow-hidden">
            <Table
              scroll={{ x: 600 }}
              columns={variantColumns}
              dataSource={product.variants || []}
              rowKey="variantId"
              pagination={false}
              size="small"
              className="[&_.ant-table]:!bg-transparent [&_.ant-table-thead>tr>th]:!bg-surface/80 [&_.ant-table-thead>tr>th]:[&_.ant-table-thead>tr>th]:!text-text-muted [&_.ant-table-thead>tr>th]:!font-bold [&_.ant-table-thead>tr>th]:!text-[11px] [&_.ant-table-thead>tr>th]:!uppercase [&_.ant-table-thead>tr>th]:!tracking-wider [&_.ant-table-thead>tr>th]:!border-b [&_.ant-table-thead>tr>th]:!border-card-border [&_.ant-table-thead>tr>th]:[&_.ant-table-tbody>tr]:hover:!bg-surface/60 [&_.ant-table-tbody>tr]:[&_.ant-table-tbody>tr>td]:!border-b [&_.ant-table-tbody>tr>td]:!border-card-border [&_.ant-table-tbody>tr>td]:[&_.ant-table-tbody>tr>td]:!py-3"
            />
          </div>
        </div>
      </div>

      <style>{`
        .markdown-content strong {
          font-weight: 700;
        }
        .markdown-content p {
          margin-bottom: 0.5em;
        }
        .markdown-content ul {
          list-style-type: disc;
          padding-left: 1.5em;
          margin-bottom: 1em;
        }
      `}</style>
    </PageContainer>
  );
};

export default ProductViewPage;
