/**
 * Gift Routes
 * 
 * Handles gift box marketplace - creating, browsing, and purchasing gifts.
 */

import { Router, Context, RouterContext } from "../deps.ts";
import type { AuthState } from "../middleware/auth.ts";
import { requireAuth } from "../middleware/auth.ts";
import {
  createProject,
  getProject,
  getMarketplaceProjects,
  getMyProjects,
  closeProject,
  purchaseGift,
  getMyPurchases,
} from "../services/gift_service.ts";
import { getUserById, getProjectPurchaseRecords } from "../db/queries.ts";
import { hasValidPow } from "../services/pow_service.ts";

const router = new Router<AuthState>();

/**
 * GET /api/gifts
 * Get active gift projects for marketplace
 */
router.get("/", async (ctx: Context<AuthState>) => {
  const url = ctx.request.url;
  const limit = parseInt(url.searchParams.get("limit") || "50", 10);
  const offset = parseInt(url.searchParams.get("offset") || "0", 10);
  
  const projects = getMarketplaceProjects(Math.min(limit, 100), offset);
  
  // Add creator usernames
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
 * GET /api/gifts/my/projects
 * Get current user's created projects
 */
router.get("/my/projects", requireAuth, (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  const projects = getMyProjects(userId);
  
  ctx.response.body = {
    projects: projects.map(p => ({
      id: p.id,
      title: p.title,
      description: p.description,
      price: p.price,
      totalCount: p.total_count,
      remainingCount: p.remaining_count,
      status: p.status,
      createdAt: p.created_at,
    })),
  };
});

/**
 * GET /api/gifts/my/purchases
 * Get current user's purchased gifts
 */
router.get("/my/purchases", requireAuth, (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  const purchases = getMyPurchases(userId);
  
  ctx.response.body = {
    purchases: purchases.map(p => ({
      id: p.id,
      projectId: p.project_id,
      projectTitle: p.project_title,
      projectPrice: p.project_price,
      content: p.content,
      purchasedAt: p.purchased_at,
    })),
  };
});

/**
 * GET /api/gifts/:id
 * Get a specific gift project
 */
router.get("/:id", (ctx: RouterContext<"/:id", { id: string }, AuthState>) => {
  const id = ctx.params.id;
  
  if (!id) {
    ctx.response.status = 400;
    ctx.response.body = { error: "缺少项目ID", code: "MISSING_ID" };
    return;
  }
  
  const project = getProject(id);
  
  if (!project) {
    ctx.response.status = 404;
    ctx.response.body = { error: "项目不存在", code: "NOT_FOUND" };
    return;
  }
  
  const creator = getUserById(project.creator_id);
  
  ctx.response.body = {
    project: {
      id: project.id,
      creatorId: project.creator_id,
      creatorUsername: creator?.username || "未知用户",
      title: project.title,
      description: project.description,
      price: project.price,
      totalCount: project.total_count,
      remainingCount: project.remaining_count,
      status: project.status,
      createdAt: project.created_at,
    },
  };
});

/**
 * POST /api/gifts
 * Create a new gift project
 */
router.post("/", requireAuth, async (ctx: Context<AuthState>) => {
  const userId = ctx.state.user!.id;
  
  let body;
  try {
    body = await ctx.request.body.json();
  } catch {
    ctx.response.status = 400;
    ctx.response.body = { error: "无效的请求体", code: "INVALID_JSON" };
    return;
  }
  
  const { title, description, price, contents } = body;
  
  // Validate
  if (!title || typeof title !== "string") {
    ctx.response.status = 400;
    ctx.response.body = { error: "标题不能为空", code: "INVALID_TITLE" };
    return;
  }
  
  if (typeof price !== "number" || price < 1) {
    ctx.response.status = 400;
    ctx.response.body = { error: "价格必须大于0", code: "INVALID_PRICE" };
    return;
  }
  
  if (!Array.isArray(contents) || contents.length === 0) {
    ctx.response.status = 400;
    ctx.response.body = { error: "至少需要一个礼盒内容", code: "INVALID_CONTENTS" };
    return;
  }
  
  const result = createProject(
    userId,
    title,
    description || null,
    price,
    contents
  );
  
  if (!result.success) {
    ctx.response.status = 400;
    ctx.response.body = { error: result.error, code: "CREATE_FAILED" };
    return;
  }
  
  ctx.response.status = 201;
  ctx.response.body = {
    message: "项目创建成功",
    project: {
      id: result.project!.id,
      title: result.project!.title,
      price: result.project!.price,
      totalCount: result.project!.total_count,
    },
  };
});

/**
 * POST /api/gifts/:id/purchase
 * Purchase a gift from a project
 */
router.post("/:id/purchase", requireAuth, async (ctx: RouterContext<"/:id/purchase", { id: string }, AuthState>) => {
  const userId = ctx.state.user!.id;
  const projectId = ctx.params.id;
  
  if (!projectId) {
    ctx.response.status = 400;
    ctx.response.body = { error: "缺少项目ID", code: "MISSING_ID" };
    return;
  }
  
  // Check PoW validation (15 minutes)
  if (!hasValidPow(userId)) {
    ctx.response.status = 403;
    ctx.response.body = { 
      error: "需要完成人机验证", 
      message: "请先完成人机验证后再购买礼盒。",
      code: "POW_REQUIRED" 
    };
    return;
  }
  
  const result = purchaseGift(projectId, userId);
  
  if (!result.success) {
    ctx.response.status = 400;
    ctx.response.body = { error: result.error, code: "PURCHASE_FAILED" };
    return;
  }
  
  ctx.response.body = {
    message: "购买成功",
    gift: {
      id: result.item!.id,
      content: result.item!.content,
      purchasedAt: result.item!.purchased_at,
    },
  };
});

/**
 * POST /api/gifts/:id/close
 * Close a gift project (creator only)
 */
router.post("/:id/close", requireAuth, async (ctx: RouterContext<"/:id/close", { id: string }, AuthState>) => {
  const userId = ctx.state.user!.id;
  const projectId = ctx.params.id;
  
  if (!projectId) {
    ctx.response.status = 400;
    ctx.response.body = { error: "缺少项目ID", code: "MISSING_ID" };
    return;
  }
  
  const result = closeProject(projectId, userId, false);
  
  if (!result.success) {
    ctx.response.status = 400;
    ctx.response.body = { error: result.error, code: "CLOSE_FAILED" };
    return;
  }
  
  ctx.response.body = { message: "项目已关闭" };
});

/**
 * GET /api/gifts/:id/records
 * Get purchase records for a project (creator only)
 */
router.get("/:id/records", requireAuth, (ctx: RouterContext<"/:id/records", { id: string }, AuthState>) => {
  const userId = ctx.state.user!.id;
  const projectId = ctx.params.id;
  
  if (!projectId) {
    ctx.response.status = 400;
    ctx.response.body = { error: "缺少项目ID", code: "MISSING_ID" };
    return;
  }
  
  // Check if user is the creator
  const project = getProject(projectId);
  if (!project) {
    ctx.response.status = 404;
    ctx.response.body = { error: "项目不存在", code: "NOT_FOUND" };
    return;
  }
  
  if (project.creator_id !== userId) {
    ctx.response.status = 403;
    ctx.response.body = { error: "无权查看此项目的领取记录", code: "FORBIDDEN" };
    return;
  }
  
  const records = getProjectPurchaseRecords(projectId);
  
  ctx.response.body = {
    records: records.map(r => ({
      id: r.id,
      buyerId: r.buyer_id,
      buyerUsername: r.buyer_username,
      purchasedAt: r.purchased_at,
    })),
  };
});

export default router;
