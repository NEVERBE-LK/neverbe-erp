import { PopularItem } from "@/model/PopularItem";

const PopularItemCard = ({ item }: { item: PopularItem }) => {
  return (
    <div className="min-w-[200px] w-[200px] sm:min-w-[220px] sm:w-[220px] bg-card rounded-xl shadow-sm border border-card-border relative group select-none overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all duration-300">
      {/* Image Container */}
      <div className="relative h-[160px] sm:h-[180px] w-full overflow-hidden bg-panel">
        <img
          src={item.item.thumbnail.url}
          alt={item.item.name}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 pointer-events-none"
        />
        {/* Manufacturer Badge */}
        {item.item.brand && (
          <div className="absolute top-2 left-2 z-10 bg-brand/90 backdrop-blur-md rounded-md px-2.5 py-1 shadow-sm">
            <span className="text-[10px] font-bold text-white uppercase tracking-wider leading-none block">
              {item.item.brand}
            </span>
          </div>
        )}
      </div>

      {/* Details */}
      <div className="p-3 sm:p-4 text-left">
        <h5 className="font-semibold text-sm text-text-main truncate tracking-tight mb-3">
          {item.item.name}
        </h5>

        {/* Technical Spec Label for Sales */}
        <div className="flex items-center justify-between bg-panel border border-card-border rounded-lg px-3 py-2">
          <span className="text-[9px] font-semibold text-text-sub uppercase tracking-wider">
            Units Sold
          </span>
          <span className="text-sm font-semibold text-brand">
            {item.soldCount}
          </span>
        </div>
      </div>
    </div>
  );
};

export default PopularItemCard;
