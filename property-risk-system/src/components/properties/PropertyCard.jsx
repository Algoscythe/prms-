import { Link } from "react-router-dom";
import RiskBadge from "../ui/RiskBadge";

export default function PropertyCard({ property }) {
  return (
    <div className="rounded-xl border border-line bg-card p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-display font-semibold text-ink">{property.name}</p>
          <p className="text-xs text-ink/50">{property.location}</p>
        </div>
        <RiskBadge level={property.current_risk_level} score={Math.round(property.current_risk_score || 0)} />
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/50 font-mono">
        <span className="capitalize">{property.property_type}</span>
        {property.construction_year && <span>built {property.construction_year}</span>}
        {property.floor_area && <span>{property.floor_area} m²</span>}
        <span className="capitalize">{property.occupancy_status?.replace("_", " ")}</span>
      </div>

      <div className="flex gap-2 pt-1">
        <Link
          to={`/assessment?property=${property.id}`}
          className="text-xs font-medium rounded-lg border border-line px-3 py-1.5 hover:bg-paper"
        >
          Assess risk
        </Link>
        <Link
          to={`/incidents?property=${property.id}`}
          className="text-xs font-medium rounded-lg border border-line px-3 py-1.5 hover:bg-paper"
        >
          Report incident
        </Link>
      </div>
    </div>
  );
}
