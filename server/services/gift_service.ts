/**
 * Gift Service
 * 
 * Manages gift box projects and purchases.
 */

import {
  createGiftProject,
  getGiftProject,
  getActiveGiftProjects,
  getGiftProjectsByCreator,
  getAllGiftProjects,
  updateGiftProjectStatus,
  purchaseGiftItem,
  getUserPurchasedGifts,
  type GiftProject,
  type GiftItem,
} from "../db/queries.ts";

/**
 * Generate a unique project ID
 */
function generateProjectId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `gift_${timestamp}_${random}`;
}

/**
 * Create a new gift project
 */
export function createProject(
  creatorId: string,
  title: string,
  description: string | null,
  price: number,
  contents: string[]
): { success: boolean; project?: GiftProject; error?: string } {
  // Validation
  if (!title || title.trim().length === 0) {
    return { success: false, error: "标题不能为空" };
  }
  
  if (title.length > 100) {
    return { success: false, error: "标题不能超过100个字符" };
  }
  
  if (description && description.length > 500) {
    return { success: false, error: "描述不能超过500个字符" };
  }
  
  if (price < 1) {
    return { success: false, error: "价格必须大于0" };
  }
  
  if (price > 10000) {
    return { success: false, error: "价格不能超过10000" };
  }
  
  if (!contents || contents.length === 0) {
    return { success: false, error: "至少需要一个礼盒内容" };
  }
  
  if (contents.length > 1000) {
    return { success: false, error: "礼盒数量不能超过1000个" };
  }
  
  // Check for empty contents
  const validContents = contents.filter(c => c && c.trim().length > 0);
  if (validContents.length !== contents.length) {
    return { success: false, error: "礼盒内容不能为空" };
  }
  
  try {
    const id = generateProjectId();
    const project = createGiftProject(
      id,
      creatorId,
      title.trim(),
      description?.trim() || null,
      price,
      validContents
    );
    
    return { success: true, project };
  } catch (error) {
    console.error("Failed to create gift project:", error);
    return { success: false, error: "创建项目失败" };
  }
}

/**
 * Get project details
 */
export function getProject(id: string): GiftProject | null {
  return getGiftProject(id);
}

/**
 * Get active projects for marketplace
 */
export function getMarketplaceProjects(limit: number = 50, offset: number = 0): GiftProject[] {
  return getActiveGiftProjects(limit, offset);
}

/**
 * Get projects created by a user
 */
export function getMyProjects(userId: string): GiftProject[] {
  return getGiftProjectsByCreator(userId);
}

/**
 * Get all projects (admin)
 */
export function getAllProjects(limit: number = 100, offset: number = 0): GiftProject[] {
  return getAllGiftProjects(limit, offset);
}

/**
 * Close a project (creator or admin)
 */
export function closeProject(
  projectId: string,
  userId: string,
  isAdmin: boolean = false
): { success: boolean; error?: string } {
  const project = getGiftProject(projectId);
  
  if (!project) {
    return { success: false, error: "项目不存在" };
  }
  
  if (!isAdmin && project.creator_id !== userId) {
    return { success: false, error: "无权操作此项目" };
  }
  
  if (project.status === "closed") {
    return { success: false, error: "项目已关闭" };
  }
  
  const updated = updateGiftProjectStatus(projectId, "closed");
  return { success: updated };
}

/**
 * Purchase a gift from a project
 */
export function purchaseGift(
  projectId: string,
  buyerId: string
): { success: boolean; item?: GiftItem; error?: string } {
  const project = getGiftProject(projectId);
  
  if (!project) {
    return { success: false, error: "项目不存在" };
  }
  
  // Prevent buying own gifts
  if (project.creator_id === buyerId) {
    return { success: false, error: "不能购买自己的礼盒" };
  }
  
  return purchaseGiftItem(projectId, buyerId);
}

/**
 * Get gifts purchased by a user
 */
export function getMyPurchases(userId: string): (GiftItem & { project_title: string; project_price: number })[] {
  return getUserPurchasedGifts(userId);
}

/**
 * Get project with creator info for display
 */
export interface ProjectWithCreator extends GiftProject {
  creator_username?: string;
}

export function getProjectsWithCreatorInfo(projects: GiftProject[]): ProjectWithCreator[] {
  // For now, just return projects as-is
  // Could be enhanced to join with users table
  return projects;
}
