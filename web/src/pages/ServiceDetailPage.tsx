import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { formatCurrency } from "../config/theme";
import { api } from "../lib/api";
import type { ServiceDetail } from "../types/salon";

export function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [service, setService] = useState<ServiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getServiceDetail(Number(id))
      .then(setService)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-20">
        <div className="h-[460px] rounded-3xl bg-[#F3EFE8] animate-pulse" />
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-editorial text-3xl">Treatment Not Found</h1>
        <p className="text-sm text-[#57534E]">{error || "This service may no longer be active."}</p>
        <Link to="/services" className="inline-block text-xs uppercase tracking-widest underline">
          Back to Services
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-10 py-12 lg:py-20 animate-editorial-enter">
      <Link
        to="/services"
        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#57534E] hover:text-[#1C1917] mb-10"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Services
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        <div className="lg:col-span-6">
          <div className="aspect-[4/4.6] rounded-3xl overflow-hidden border border-[#E6DFD5] bg-[#F3EFE8]">
            <img
              src={service.image_url || "/images/service-hair.jpg"}
              alt={service.name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-6 space-y-8">
          <div className="space-y-3">
            <span className="text-xs uppercase tracking-[0.2em] text-[#9A7B56] font-medium">
              {service.category} Ritual
            </span>
            <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#1C1917]">
              {service.name}
            </h1>
            <p className="text-lg text-[#1C1917] font-medium pt-1">
              From {formatCurrency(service.price)}{" "}
              <span className="text-[#57534E] font-normal">· {service.duration_minutes} min</span>
            </p>
          </div>

          <p className="text-base text-[#57534E] leading-relaxed">{service.description}</p>

          <div className="bg-[#F3EFE8] border border-[#E6DFD5] rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2.5 text-sm text-[#1C1917]">
              <Clock className="w-4 h-4 text-[#9A7B56]" />
              <span>Dedicated {service.duration_minutes}-minute private suite session</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm text-[#1C1917]">
              <ShieldCheck className="w-4 h-4 text-[#9A7B56]" />
              <span>Hospital-grade sterilization & clean botanical formulations</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm text-[#1C1917]">
              <CheckCircle2 className="w-4 h-4 text-[#9A7B56]" />
              <span>Server-verified pricing with zero hidden studio fees</span>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-xs uppercase tracking-[0.18em] text-[#57534E] font-medium">
              Assigned Specialists ({service.stylists.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {service.stylists.map((stylist) => (
                <Link
                  key={stylist.id}
                  to={`/book?service=${service.id}&stylist=${stylist.id}`}
                  className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-[#E6DFD5] hover:border-[#9A7B56] transition-colors"
                >
                  <img
                    src={stylist.avatar_url || "/images/stylist-1.jpg"}
                    alt={stylist.name}
                    className="w-12 h-12 rounded-full object-cover object-top border border-[#E6DFD5]"
                  />
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-[#1C1917] truncate">{stylist.name}</p>
                    <p className="text-xs text-[#57534E] truncate">{stylist.specialty}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-2">
            <Link
              to={`/book?service=${service.id}`}
              className="inline-flex items-center gap-2.5 bg-[#1C1917] hover:bg-[#9A7B56] text-[#FAF8F5] text-xs font-medium uppercase tracking-[0.14em] px-8 py-4 rounded-full transition-colors"
            >
              Book Now
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/consultation"
              className="inline-flex items-center gap-2 border border-[#1C1917]/30 hover:border-[#9A7B56] text-xs font-medium uppercase tracking-[0.14em] px-7 py-4 rounded-full transition-colors"
            >
              Personalize via Quiz
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
