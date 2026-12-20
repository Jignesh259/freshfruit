import { dbConnect } from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";
import ReturnRequest from "@/models/ReturnRequest";

export async function getAdminAnalytics() {
  await dbConnect();
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalOrders,
    pendingOrders,
    deliveredRevenueAgg,
    totalCustomers,
    lowStockProducts,
    pendingReturns,
    dailySales,
    topProducts,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ status: { $in: ["pending", "confirmed", "packed", "out_for_delivery"] } }),
    Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      { $group: { _id: null, revenue: { $sum: "$totalAmount" }, count: { $sum: 1 } } },
    ]),
    User.countDocuments({ role: "customer" }),
    Product.countDocuments({
      isActive: true,
      variants: { $elemMatch: { stock: { $lte: 5 } } },
    }),
    ReturnRequest.countDocuments({ status: "requested" }),
    Order.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo }, status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          revenue: { $sum: "$totalAmount" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Product.find({ isActive: true })
      .sort({ soldCount: -1 })
      .limit(5)
      .select("name soldCount ratingAvg images variants")
      .lean(),
  ]);

  return {
    kpis: {
      totalRevenue: deliveredRevenueAgg[0]?.revenue || 0,
      totalOrders,
      pendingOrders,
      totalCustomers,
      lowStockProducts,
      pendingReturns,
    },
    dailySales: dailySales.map((d: { _id: string; revenue: number; orders: number }) => ({
      date: d._id,
      revenue: d.revenue,
      orders: d.orders,
    })),
    topProducts,
  };
}
