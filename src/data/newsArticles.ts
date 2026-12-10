import type { NewsPost } from '../types/news'

export const defaultNewsPosts: NewsPost[] = [
  {
    id: 'patch-v1-0-4',
    title: 'Bản Cập Nhật v1.0.4: Mở Rộng Thang Máy Sang Tầng 29 & Nâng Cấp Hệ Thống Mạng .NET Core',
    category: 'patch',
    createdAt: '2026-11-20T10:00:00Z',
    author: 'Nhóm Phát Triển TER',
    authorRole: 'Core Engine Team',
    summary: 'Bản cập nhật v1.0.4 chính thức mang đến buồng thang máy hoàn chỉnh để người chơi di chuyển từ Level 0 xuống khu vực nguy hiểm Level 29. Đồng thời sửa lỗi đồng bộ đèn pin và cải thiện hiệu năng quái vật.',
    bodyText: '### 1. Hệ Thống Thang Máy Chuyển Tầng Hoạt Động\nBuồng thang máy trung tâm đã được kích hoạt hoàn chỉnh.'
  },
  {
    id: 'incident-the-watcher',
    title: 'Bản Cập Nhật Khẩn Cấp #082: Điều Chỉnh Thực Thể "The Watcher" Tại Sảnh Bắc',
    category: 'patch',
    createdAt: '2026-11-15T10:00:00Z',
    author: 'Nhà Nghiên Cứu Kaine',
    authorRole: 'Field Operative',
    summary: 'Các cảm biến tại sảnh Bắc Level 0 ghi nhận tín hiệu hình ảnh bị gián đoạn mỗi khi ánh đèn huỳnh quang tắt đột ngột. Một bóng đen với đôi mắt phản quang xuất hiện trên xà nhà, được đặt định danh là The Watcher.',
    imageUrl: '/images/news/the_watcher.jpg',
    bodyText: '### Báo Cáo Hiện Trường Sự Cố\nThực thể The Watcher không chủ động tấn công ngay lập tức mà duy trì khoảng cách cố định để gây hoảng loạn cho người chơi.'
  },
  {
    id: 'devlog-puzzles-liveordie',
    title: 'Nhật Ký Phát Triển #03: Đưa Bàn Cờ Vây AI & Buồng Sinh Tử Live Or Die Vào Game',
    category: 'devlog',
    createdAt: '2026-11-08T10:00:00Z',
    author: 'TDKhoa & Team TER',
    authorRole: 'Gameplay & Puzzle Lead',
    summary: 'Nhằm tránh sự lặp lại đơn điệu của các hành lang vô tận, chúng tôi đã tích hợp các minigame trí tuệ như Bàn cờ vây (Go Board AI), Đố rót nước (Pouring Puzzle) và căn phòng lục giác tử thần (Live or Die).',
    imageUrl: '/images/news/live_or_die_v2.jpg',
    bodyText: '### 1. Bàn Cờ Vây Đấu Trí Với AI\nNgười chơi sẽ phải giải một bài toán thế cờ vây nhanh để mở ngăn chứa thẻ nhớ cassette bí mật.'
  },
  {
    id: 'community-alpha-test',
    title: 'Thông Báo Mở Đợt Thử Nghiệm Alpha Test Co-op 4 Người',
    category: 'devlog',
    createdAt: '2026-10-30T10:00:00Z',
    author: 'Ban Quản Trị TER',
    authorRole: 'Community & Server Ops',
    summary: 'Đợt thử nghiệm Alpha khép kín chính thức mở cho các thành viên kiểm thử. Tải bản build Unity Standalone và kết nối thông qua hệ thống tài khoản tích hợp sẵn trên website.',
    bodyText: '### Quy Trình Tham Gia Thử Nghiệm\n1. Đăng ký tài khoản trên trang web.\n2. Tải bản cài đặt game client.\n3. Đăng nhập vào game bằng tài khoản đã tạo.'
  }
]
