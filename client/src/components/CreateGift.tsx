import { useState } from 'react'
import { useGiftStore } from '@/stores/giftStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'

interface CreateGiftProps {
  onSuccess?: () => void
}

export function CreateGift({ onSuccess }: CreateGiftProps) {
  const { isCreating, createProject } = useGiftStore()
  
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [contents, setContents] = useState('')
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!title.trim()) {
      toast.error('请输入标题')
      return
    }
    
    const priceNum = parseInt(price, 10)
    if (isNaN(priceNum) || priceNum < 1) {
      toast.error('价格必须大于0')
      return
    }
    
    const contentList = contents
      .split('\n')
      .map(c => c.trim())
      .filter(c => c.length > 0)
    
    if (contentList.length === 0) {
      toast.error('请输入至少一个礼盒内容')
      return
    }
    
    const success = await createProject(
      title.trim(),
      description.trim() || null,
      priceNum,
      contentList
    )
    
    if (success) {
      // Reset form
      setTitle('')
      setDescription('')
      setPrice('')
      setContents('')
      onSuccess?.()
    }
  }
  
  const contentCount = contents
    .split('\n')
    .map(c => c.trim())
    .filter(c => c.length > 0).length
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>🎁 发布礼盒</CardTitle>
        <CardDescription>
          创建一个礼盒项目，每行一个兑换码或内容
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">标题 *</Label>
            <Input
              id="title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="例如：Steam 游戏兑换码"
              maxLength={100}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">描述</Label>
            <Textarea
              id="description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="可选，描述礼盒内容"
              maxLength={500}
              rows={2}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="price">价格 (积分) *</Label>
            <Input
              id="price"
              type="number"
              value={price}
              onChange={e => setPrice(e.target.value)}
              placeholder="每个礼盒的价格"
              min={1}
              max={10000}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="contents">
              礼盒内容 * <span className="text-muted-foreground">({contentCount} 个)</span>
            </Label>
            <Textarea
              id="contents"
              value={contents}
              onChange={e => setContents(e.target.value)}
              placeholder="每行一个兑换码或内容&#10;例如：&#10;XXXXX-XXXXX-XXXXX&#10;YYYYY-YYYYY-YYYYY"
              rows={6}
              className="font-mono"
            />
            <p className="text-xs text-muted-foreground">
              每行一个内容，将创建 {contentCount} 个礼盒
            </p>
          </div>
          
          <Button type="submit" className="w-full" disabled={isCreating}>
            {isCreating ? '创建中...' : '创建项目'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
