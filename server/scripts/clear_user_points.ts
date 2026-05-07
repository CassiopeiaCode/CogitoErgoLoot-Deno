/**
 * 清除用户积分脚本
 * 
 * 用法: deno run -A server/scripts/clear_user_points.ts <user_id>
 * 示例: deno run -A server/scripts/clear_user_points.ts 138578
 */

import { Database } from "jsr:@db/sqlite@0.12";

const DB_PATH = Deno.env.get("DB_PATH") || "./data/arc_puzzle.db";

interface UserPoints {
  user_id: string;
  balance: number;
  total_earned: number;
  updated_at: string;
}

function clearUserPoints(userId: string): void {
  const db = new Database(DB_PATH);
  
  try {
    // 查询当前积分
    const current = db.prepare(
      "SELECT user_id, balance, total_earned, updated_at FROM user_points WHERE user_id = ?"
    ).get(userId) as UserPoints | undefined;
    
    if (!current) {
      console.log(`ℹ️ 用户 ${userId} 没有积分记录`);
      return;
    }
    
    console.log(`📊 用户 ${userId} 当前积分: ${current.balance}`);
    console.log(`📊 用户 ${userId} 累计获得: ${current.total_earned}`);
    
    if (current.balance === 0) {
      console.log(`ℹ️ 用户 ${userId} 积分已经为 0，无需清除`);
      return;
    }
    
    // 记录清除操作到交易记录
    db.prepare(`
      INSERT INTO point_transactions (user_id, amount, type, reference_id, description, created_at)
      VALUES (?, ?, 'admin_clear', NULL, ?, datetime('now'))
    `).run(userId, -current.balance, `管理员清除积分 (原余额: ${current.balance})`);
    
    // 清除积分
    db.prepare(`
      UPDATE user_points 
      SET balance = 0, updated_at = datetime('now')
      WHERE user_id = ?
    `).run(userId);
    
    console.log(`✅ 已清除用户 ${userId} 的积分 (${current.balance} -> 0)`);
    
    // 验证结果
    const updated = db.prepare(
      "SELECT balance FROM user_points WHERE user_id = ?"
    ).get(userId) as { balance: number } | undefined;
    
    console.log(`📊 清除后余额: ${updated?.balance ?? 0}`);
  } finally {
    db.close();
  }
}

// 主程序
if (import.meta.main) {
  const userId = Deno.args[0];
  
  if (!userId) {
    console.error("❌ 请提供用户 ID");
    console.log("用法: deno run -A server/scripts/clear_user_points.ts <user_id>");
    console.log("示例: deno run -A server/scripts/clear_user_points.ts 138578");
    Deno.exit(1);
  }
  
  console.log(`🔧 正在清除用户 ${userId} 的积分...`);
  console.log(`📁 数据库路径: ${DB_PATH}`);
  console.log("---");
  
  try {
    clearUserPoints(userId);
  } catch (error) {
    console.error("❌ 清除失败:", error);
    Deno.exit(1);
  }
}
