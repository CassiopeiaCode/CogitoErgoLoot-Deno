/**
 * Admin Routes
 * 
 * Backend management system with ENV-based authentication.
 */

import { Router, Context, RouterContext } from "../deps.ts";
import {
  isAdminConfigured,
  validateAdminCredentials,
  createAdminSession,
  invalidateAdminSession,
  requireAdmin,
  type AdminAuthState,
} from "../middleware/admin_auth.ts";
import {
  getAllUsers,
  getUserCount,
  getUserPoints,
  adminAdjustPoints,
  getAllGiftProjects,
  updateGiftProjectStatus,
  getGiftProject,
  createAdminLog,
  getAdminLogs,
  getSystemStats,
  getUserById,
} from "../db/queries.ts";

const router = new Router<AdminAuthState>();

/**
 * GET /api/admin/status
 * Check if admin is configured
 */
router.get("/status", (ctx: Context<AdminAuthState>) => {
  ctx.response.body = {
    configured: isAdminConfigured(),
  };
});

/**
 * POST /api/admin/login
 * Admin login with username/password
 */
router.post("/login", async (ctx: Context<AdminAuthState>) => {
  if (!isAdminConfigured()) {
    ctx.response.status = 503;
    ctx.response.body = {
      error: "管理功能未配置",
      message: "请在环境变量中配置 ADMIN_USERNAME 和 ADMIN_PASSWORD",
      code: "ADMIN_NOT_CONFIGURED",
    };
    return;
  }
  
  let body;
  try {
    body = await ctx.request.body.json();
  } catch {
    ctx.response.status = 400;
    ctx.response.body = { error: "无效的请求体", code: "INVALID_JSON" };
    return;
  }
  
  const { username, password } = body;
  
  if (!username || !password) {
    ctx.response.status = 400;
    ctx.response.body = { error: "用户名和密码不能为空", code: "MISSING_CREDENTIALS" };
    return;
  }
  
  if (!validateAdminCredentials(username, password)) {
    ctx.response.status = 401;
    ctx.response.body = { error: "用户名或密码错误", code: "INVALID_CREDENTIALS" };
    return;
  }
  
  const token = createAdminSession();
  
  // Log admin login
  createAdminLog("admin_login", undefined, undefined, { username });
  
  ctx.response.body = {
    message: "登录成功",
    token,
  };
});

/**
 * POST /api/admin/logout
 * Admin logout
 */
router.post("/logout", (ctx: Context<AdminAuthState>) => {
  const authHeader = ctx.request.headers.get("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    invalidateAdminSession(token);
  }
  
  ctx.response.body = { message: "已退出登录" };
});

/**
 * GET /api/admin/stats
 * Get system statistics
 */
router.get("/stats", requireAdmin(), (ctx: Context<AdminAuthState>) => {
  const stats = getSystemStats();
  
  ctx.response.body = {
    stats: {
      totalUsers: stats.totalUsers,
      totalPoints: stats.totalPoints,
      totalProjects: stats.totalProjects,
      totalPurchases: stats.totalPurchases,
    },
  };
});

/**
 * GET /api/admin/users
 * Get all users
 */
router.get("/users", requireAdmin(), (ctx: Context<AdminAuthState>) => {
  const url = ctx.request.url;
  const limit = parseInt(url.searchParams.get("limit") || "50", 10);
  const offset = parseInt(url.searchParams.get("offset") || "0", 10);
  
  const users = getAllUsers(Math.min(limit, 100), offset);
  const total = getUserCount();
  
  // Add points info
  const usersWithPoints = users.map(u => {
    const points = getUserPoints(u.id);
    return {
      id: u.id,
      username: u.username,
      createdAt: u.created_at,
      lastLoginAt: u.last_login_at,
      pointsBalance: points?.balance ?? 0,
      totalEarned: points?.total_earned ?? 0,
    };
  });
  
  ctx.response.body = {
    users: usersWithPoints,
    total,
    limit,
    offset,
  };
});

/**
 * POST /api/admin/points/adjust
 * Adjust user points
 */
router.post("/points/adjust", requireAdmin(), async (ctx: Context<AdminAuthState>) => {
  let body;
  try {
    body = await ctx.request.body.json();
  } catch {
    ctx.response.status = 400;
    ctx.response.body = { error: "无效的请求体", code: "INVALID_JSON" };
    return;
  }
  
  const { userId, amount, reason } = body;
  
  if (!userId || typeof userId !== "string") {
    ctx.response.status = 400;
    ctx.response.body = { error: "用户ID不能为空", code: "MISSING_USER_ID" };
    return;
  }
  
  if (typeof amount !== "number" || amount === 0) {
    ctx.response.status = 400;
    ctx.response.body = { error: "调整数量必须是非零数字", code: "INVALID_AMOUNT" };
    return;
  }
  
  // Check user exists
  const user = getUserById(userId);
  if (!user) {
    ctx.response.status = 404;
    ctx.response.body = { error: "用户不存在", code: "USER_NOT_FOUND" };
    return;
  }
  
  const description = reason || `管理员调整: ${amount > 0 ? "+" : ""}${amount}`;
  const points = adminAdjustPoints(userId, amount, description);
  
  // Log action
  createAdminLog("adjust_points", "user", userId, { amount, reason, newBalance: points.balance });
  
  ctx.response.body = {
    message: "积分调整成功",
    user: {
      id: user.id,
      username: user.username,
    },
    points: {
      balance: points.balance,
      totalEarned: points.total_earned,
    },
  };
});

/**
 * GET /api/admin/projects
 * Get all gift projects
 */
router.get("/projects", requireAdmin(), (ctx: Context<AdminAuthState>) => {
  const url = ctx.request.url;
  const limit = parseInt(url.searchParams.get("limit") || "50", 10);
  const offset = parseInt(url.searchParams.get("offset") || "0", 10);
  
  const projects = getAllGiftProjects(Math.min(limit, 100), offset);
  
  // Add creator info
  const projectsWithCreators = projects.map(p => {
    const creator = getUserById(p.creator_id);
    return {
      id: p.id,
      creatorId: p.creator_id,
      creatorUsername: creator?.username || "未知用户",
      title: p.title,
      description: p.description,
      price: p.price,
      totalCount: p.total_count,
      remainingCount: p.remaining_count,
      status: p.status,
      createdAt: p.created_at,
    };
  });
  
  ctx.response.body = { projects: projectsWithCreators };
});

/**
 * POST /api/admin/projects/:id/close
 * Close a gift project (admin)
 */
router.post("/projects/:id/close", requireAdmin(), (ctx: RouterContext<"/projects/:id/close", { id: string }, AdminAuthState>) => {
  const projectId = ctx.params.id;
  
  if (!projectId) {
    ctx.response.status = 400;
    ctx.response.body = { error: "缺少项目ID", code: "MISSING_ID" };
    return;
  }
  
  const project = getGiftProject(projectId);
  if (!project) {
    ctx.response.status = 404;
    ctx.response.body = { error: "项目不存在", code: "NOT_FOUND" };
    return;
  }
  
  if (project.status === "closed") {
    ctx.response.status = 400;
    ctx.response.body = { error: "项目已关闭", code: "ALREADY_CLOSED" };
    return;
  }
  
  updateGiftProjectStatus(projectId, "closed");
  
  // Log action
  createAdminLog("close_project", "project", projectId, { title: project.title });
  
  ctx.response.body = { message: "项目已关闭" };
});

/**
 * GET /api/admin/logs
 * Get admin operation logs
 */
router.get("/logs", requireAdmin(), (ctx: Context<AdminAuthState>) => {
  const url = ctx.request.url;
  const limit = parseInt(url.searchParams.get("limit") || "100", 10);
  
  const logs = getAdminLogs(Math.min(limit, 500));
  
  ctx.response.body = {
    logs: logs.map(l => ({
      id: l.id,
      action: l.action,
      targetType: l.target_type,
      targetId: l.target_id,
      details: l.details ? JSON.parse(l.details) : null,
      createdAt: l.created_at,
    })),
  };
});

export default router;
