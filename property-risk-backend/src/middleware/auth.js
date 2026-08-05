import { supabaseAdmin } from "../lib/supabaseAdmin.js";

// Verifies the bearer token issued by Supabase Auth (the frontend sends the
// user's session access_token), then attaches { id, email, role } to req.user.
// Because routes use the service-role client (which bypasses RLS), every
// route MUST use req.user / requireProperty below to enforce access itself.
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Missing bearer token" });
  }

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", data.user.id)
    .single();

  req.user = {
    id: data.user.id,
    email: data.user.email,
    role: profile?.role || "owner",
    fullName: profile?.full_name || null,
  };

  next();
}

// Loads a property and ensures the caller is its owner, its manager, or an
// admin. Attaches it to req.property. Use for any route scoped to :propertyId.
export function requireProperty(paramName = "propertyId") {
  return async function (req, res, next) {
    const propertyId = req.params[paramName];
    const { data: property, error } = await supabaseAdmin
      .from("properties")
      .select("*")
      .eq("id", propertyId)
      .single();

    if (error || !property) {
      return res.status(404).json({ error: "Property not found" });
    }

    const isOwner = property.owner_id === req.user.id;
    const isManager = property.manager_id === req.user.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isManager && !isAdmin) {
      return res.status(403).json({ error: "You don't have access to this property" });
    }

    req.property = property;
    next();
  };
}

// Returns a Postgres `or(...)` filter fragment restricting properties to
// ones the caller can see. Use with .or(scopeFilter(req.user)) on the
// properties table (or a join through property_id elsewhere).
export function scopeFilter(user) {
  if (user.role === "admin") return null; // no restriction
  return `owner_id.eq.${user.id},manager_id.eq.${user.id}`;
}
