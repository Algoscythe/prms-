import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import PropertyForm from "../components/properties/PropertyForm";
import PropertyCard from "../components/properties/PropertyCard";

export default function Properties() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("properties")
      .select("*")
      .order("created_at", { ascending: false });
    setProperties(data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Properties</h1>
          <p className="text-sm text-ink/50">Your registered portfolio</p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg bg-brand text-white text-sm font-medium px-3 py-2 hover:bg-brand-dark"
        >
          <Plus size={16} /> Add property
        </button>
      </div>

      {showForm && (
        <PropertyForm
          onClose={() => setShowForm(false)}
          onCreated={(p) => {
            setProperties([p, ...properties]);
            setShowForm(false);
          }}
        />
      )}

      {loading ? (
        <p className="text-sm text-ink/40">Loading properties…</p>
      ) : properties.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center">
          <p className="text-sm text-ink/50">No properties yet. Register your first one to start tracking risk.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {properties.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      )}
    </div>
  );
}
