import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, Search } from "lucide-react";
import { formatCurrency } from "../config/theme";
import { api } from "../lib/api";
import type { Service } from "../types/salon";

const CATEGORIES = ["All", "Hair", "Skin", "Nails", "Makeup"];

export function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getServices()
      .then(setServices)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return services.filter((s) => {
      const catMatch = category === "All" || s.category.toLowerCase() === category.toLowerCase();
      const q = query.trim().toLowerCase();
      const textMatch =
        !q || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [services, category, query]);

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20 animate-editorial-enter">
      <div className="max-w-2xl space-y-3 mb-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
          Full Treatment Directory
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#1C1917]">
          Services & Rituals
        </h1>
        <p className="text-base text-[#57534E]">
          Every session includes a bespoke diagnostic consultation and tailored aftercare guidance.
        </p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-[#E6DFD5] mb-10">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-5 py-2.5 rounded-full text-xs font-medium uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                category === cat
                  ? "bg-[#1C1917] text-[#FAF8F5]"
                  : "bg-[#F3EFE8] text-[#57534E] hover:bg-[#E6DFD5] hover:text-[#1C1917]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#9A7B56] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search treatments..."
            className="w-full bg-white border border-[#E6DFD5] rounded-full pl-11 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#9A7B56]"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-96 rounded-2xl bg-[#F3EFE8] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 bg-[#F3EFE8] rounded-3xl border border-[#E6DFD5]">
          <p className="font-editorial text-2xl text-[#1C1917]">No treatments match your filter</p>
          <p className="text-sm text-[#57534E] mt-2">Try clearing your search or selecting All.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((service) => (
            <div
              key={service.id}
              className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden editorial-card-hover flex flex-col"
            >
              <Link to={`/services/${service.id}`} className="block aspect-[16/11] overflow-hidden bg-[#F3EFE8]">
                <img
                  src={service.image_url || "/images/service-hair.jpg"}
                  alt={service.name}
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                />
              </Link>
              <div className="p-7 flex-1 flex flex-col justify-between space-y-5">
                <div>
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[#9A7B56] font-medium">
                    <span>{service.category}</span>
                    <span className="flex items-center gap-1 text-[#57534E]">
                      <Clock className="w-3.5 h-3.5 text-[#9A7B56]" />
                      {service.duration_minutes} min
                    </span>
                  </div>
                  <Link to={`/services/${service.id}`}>
                    <h2 className="font-editorial text-2xl font-medium text-[#1C1917] mt-2 hover:text-[#9A7B56] transition-colors">
                      {service.name}
                    </h2>
                  </Link>
                  <p className="text-sm text-[#57534E] mt-2.5 leading-relaxed">{service.description}</p>
                </div>

                <div className="pt-4 border-t border-[#E6DFD5] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#57534E]">Starting from</p>
                    <p className="text-lg font-medium text-[#1C1917]">{formatCurrency(service.price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/services/${service.id}`}
                      className="text-xs font-medium uppercase tracking-[0.12em] px-4 py-2.5 rounded-full border border-[#E6DFD5] hover:border-[#9A7B56] transition-colors"
                    >
                      Details
                    </Link>
                    <Link
                      to={`/book?service=${service.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] px-5 py-2.5 rounded-full bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] transition-colors"
                    >
                      Book Now
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
