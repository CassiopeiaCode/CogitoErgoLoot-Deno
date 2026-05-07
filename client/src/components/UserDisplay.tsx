/**
 * UserDisplay - 显示用户名和 linux.do ID
 */

interface UserDisplayProps {
  username: string
  userId: string
  className?: string
}

export function UserDisplay({ username, userId, className }: UserDisplayProps) {
  return (
    <span className={className}>
      {username} <span className="text-muted-foreground">(ID: {userId})</span>
    </span>
  )
}

/**
 * Format user display string
 */
export function formatUser(username: string, userId: string): string {
  return `${username} (ID: ${userId})`
}
