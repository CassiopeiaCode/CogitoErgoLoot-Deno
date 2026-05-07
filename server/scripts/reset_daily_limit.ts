/**
 * 重置用户日限制脚本
 * 
 * 用法: deno run -A server/scripts/reset_daily_limit.ts <user_id>
 * 示例: deno run -A server/scripts/reset_daily_limit.ts 138578
 */

import { Database } from "jsr:@db/sqlite@0.12";

const DB_PATH = Deno.env.get("DB_PATH") || "./data/arc_puzzle.db";

function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

function resetDailyLimit(userId: string): void {
  const db = new Database(DB_PATH);
  
  try {
    const today = getTodayDate();
    
    // 查询当前状态
    const current = db.prepare(
      "SELECT completion_count FROM daily_completions WHERE user_id = ? AND completion_date = ?"
    ).get(userId, today) as { completion_count: number } | undefined;
    
    if (!current) {
      console.log(`ℹ️ 用户 ${userId} 今天没有完成记录，无需重置`);
      return;
    }
    
    console.log(`📊 用户 ${userId} 当前今日完成次数: ${current.completion_count}`);
    
    // 删除今日记录以重置限制
    const changes = db.prepare(
      "DELETE FROM daily_completions WHERE user_id = ? AND completion_date = ?"
    ).run(userId, today);
    
    if (db.changes > 0) {
      console.log(`✅ 已重置用户 ${userId} 的今日限制 (删除了 ${db.changes} 条记录)`);
    } else {
      console.log(`⚠️ 未找到用户 ${userId} 的今日记录`);
    }
  } finally {
    db.close();
  }
}

// 主程序
if (import.meta.main) {
  const userId = Deno.args[0] || "138578";
  
  console.log(`🔧 正在重置用户 ${userId} 的日限制...`);
  console.log(`📅 今日日期: ${getTodayDate()}`);
  console.log(`📁 数据库路径: ${DB_PATH}`);
  console.log("---");
  
  try {
    resetDailyLimit(userId);
  } catch (error) {
    console.error("❌ 重置失败:", error);
    Deno.exit(1);
  }
}
