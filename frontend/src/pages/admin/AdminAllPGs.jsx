import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/DashboardLayout";
import { adminService } from "@/services/adminService";
import { getPGImageUrl } from "@/utils/pgImage";
import { BedDouble, LayoutDashboard, MapPinned, Trash2, Users, Eye, CheckCircle, Clock } from "lucide-react";

const MENU = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/all-pgs", label: "All PGs", icon: BedDouble },
  { to: "/admin/homepage-cities", label: "Homepage Cities", icon: MapPinned },
];

export default function AdminAllPGs() {
  const [pgs, setPgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const loadPGs = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filter !== "all") params.status = filter;
      if (search.trim()) params.city = search.trim();
      const response = await adminService.getAllPGs(params);
      setPgs(response?.data?.pgs || []);
    } catch (error) {
      const message = error?.message || error?.response?.data?.message || "Failed to load PGs";
      toast.error(message);
      setPgs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPGs();
  }, [filter]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadPGs();
  };

  const deletePG = async (pg) => {
    if (!window.confirm(`Are you sure you want to delete "${pg.title}"? This action cannot be undone.`)) return;
    try {
      await adminService.deletePG(pg._id);
      toast.success(`PG "${pg.title}" deleted`);
      setPgs((prev) => prev.filter((p) => p._id !== pg._id));
    } catch (error) {
      const message = error?.message || error?.response?.data?.message || "Failed to delete PG";
      toast.error(message);
    }
  };

  const approvedCount = pgs.filter((p) => p.isApproved).length;
  const pendingCount = pgs.filter((p) => !p.isApproved).length;

  return (
    <DashboardLayout
      title="All PG Listings"
      subtitle="View and manage all PGs listed on MessDekho."
      menu={MENU}
      testId="admin-all-pgs"
    >
      {/* Stats */}
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-soft">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <BedDouble className="h-5 w-5" />
          </div>
          <div className="mt-4 text-xs uppercase tracking-widest text-gray-400">Total PGs</div>
          <div className="mt-1 font-heading text-2xl font-bold text-gray-900">{pgs.length}</div>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-soft">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-700">
            <CheckCircle className="h-5 w-5" />
          </div>
          <div className="mt-4 text-xs uppercase tracking-widest text-gray-400">Approved</div>
          <div className="mt-1 font-heading text-2xl font-bold text-gray-900">{approvedCount}</div>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-soft">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
            <Clock className="h-5 w-5" />
          </div>
          <div className="mt-4 text-xs uppercase tracking-widest text-gray-400">Pending</div>
          <div className="mt-1 font-heading text-2xl font-bold text-gray-900">{pendingCount}</div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-full border border-gray-200 bg-white p-1">
          {[
            ["all", "All"],
            ["approved", "Approved"],
            ["pending", "Pending"],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                filter === key ? "bg-emerald-700 text-white" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search by city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-full border border-gray-200 bg-white px-4 py-1.5 text-xs text-gray-700 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/30"
          />
          <button type="submit" className="rounded-full bg-gray-100 px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-200">
            Search
          </button>
        </form>
      </div>

      {/* PG Table */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-soft">
        <table className="w-full text-sm" data-testid="admin-all-pgs-table">
          <thead className="bg-gray-50 text-xs uppercase tracking-widest text-gray-500">
            <tr>
              <th className="px-4 py-3 text-left">PG</th>
              <th className="px-4 py-3 text-left">Owner</th>
              <th className="px-4 py-3 text-left">City</th>
              <th className="px-4 py-3 text-left">Rent</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={6} className="p-10 text-center text-gray-500">Loading PGs...</td></tr>
            ) : pgs.length === 0 ? (
              <tr><td colSpan={6} className="p-10 text-center text-gray-500">No PGs found.</td></tr>
            ) : pgs.map((pg) => (
              <tr key={pg._id} className="hover:bg-gray-50" data-testid={`pg-row-${pg._id}`}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img src={getPGImageUrl(pg)} alt="" className="h-10 w-14 rounded-lg object-cover" />
                    <div className="font-semibold text-gray-900">{pg.title}</div>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600">{pg.owner?.name || "N/A"}</td>
                <td className="px-4 py-3 text-gray-600">{pg.city}</td>
                <td className="px-4 py-3 font-semibold text-gray-900">₹{pg.price?.toLocaleString("en-IN")}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    pg.isApproved ? "bg-green-50 text-green-700" : "bg-orange-50 text-orange-700"
                  }`}>
                    {pg.isApproved ? "Approved" : "Pending"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => navigate(`/pg/${pg._id}`)}
                      className="flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      <Eye className="h-3 w-3" /> View
                    </button>
                    <button
                      onClick={() => deletePG(pg)}
                      className="flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}
