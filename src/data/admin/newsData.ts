import type { AdminNewsPost, NewsStatsSummary } from '../../types/admin'
import { defaultNewsPosts } from '../newsArticles'

// =========================================================================
// Danh Sách Bản Tin Quản Trị (Admin News Articles Data)
// =========================================================================

export const adminNewsList: AdminNewsPost[] = [
  ...defaultNewsPosts.map((post, idx) => ({
    id: post.id,
    title: post.title,
    category: post.category,
    author: post.author,
    authorRole: post.authorRole,
    summary: post.summary,
    imageUrl: post.imageUrl,
    bodyText: post.bodyText || '',
    status: (idx === 0 ? 'pinned' : 'published') as 'pinned' | 'published',
    pinned: idx === 0,
    viewsCount: Math.floor(1250 - idx * 280),
    createdAt: post.createdAt || '2026-11-20T10:00:00Z',
    updatedAt: idx === 0 ? '2026-11-24T21:15:00Z' : undefined
  })),
  {
    id: 'draft-soundtrack-ost',
    title: 'Nhật Ký Âm Nhạc: Thu Âm Tiếng Băng Cassette & Tiếng Đèn Huỳnh Quang Bí Hiểm',
    category: 'devlog',
    author: 'Audio Designer K.',
    authorRole: 'Sound & Foley Lead',
    summary: 'Chia sẻ về cách thu âm tiếng bước chân trên thảm ướt, tiếng rè của bóng đèn huỳnh quang và âm thanh nhiễu sóng radio cassette.',
    bodyText: 'Chúng tôi sử dụng máy ghi âm băng cối thật kết hợp bộ lọc hạ tần để tạo cảm giác ngột ngạt và cô độc cho người chơi khi di chuyển một mình giữa các bức tường vàng vô tận.',
    status: 'draft',
    pinned: false,
    viewsCount: 0,
    createdAt: '2026-11-24T16:30:00Z'
  }
]

export const adminNewsStats: NewsStatsSummary = {
  totalPosts: adminNewsList.length,
  publishedCount: adminNewsList.filter(p => p.status === 'published' || p.status === 'pinned').length,
  draftCount: adminNewsList.filter(p => p.status === 'draft').length,
  pinnedCount: adminNewsList.filter(p => p.pinned || p.status === 'pinned').length,
  totalViews: adminNewsList.reduce((sum, p) => sum + p.viewsCount, 0)
}

