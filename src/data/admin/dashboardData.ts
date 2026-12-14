import type {
  AdminMetric,
  RevenueDataPoint,
  UserGrowthPoint,
  PayingUsersStats,
  PaymentStatusStats,
  RecentActivity
} from '../../types/admin'

// 4 Chỉ số KPI cốt lõi
export const adminKpis: AdminMetric[] = [
  {
    id: 'revenue',
    label: 'TỔNG DOANH THU',
    value: '48.250.000 ₫',
    subValue: 'Tháng 11/2026',
    changePercent: '+18.4%',
    isPositive: true,
    tag: 'DOANH THU'
  },
  {
    id: 'users',
    label: 'TỔNG NGƯỜI DÙNG (USERS)',
    value: '1.842',
    subValue: '+142 tài khoản tuần này',
    changePercent: '+24.5%',
    isPositive: true,
    tag: 'NGƯỜI DÙNG'
  },
  {
    id: 'payingUsers',
    label: 'USER ĐÃ NẠP TIỀN',
    value: '428 users',
    subValue: 'Tỷ lệ nạp: 23.2% tổng user',
    changePercent: '+15.8%',
    isPositive: true,
    tag: 'TỶ LỆ NẠP'
  },
  {
    id: 'orders',
    label: 'GIAO DỊCH THÀNH CÔNG',
    value: '512 / 538 đơn',
    subValue: 'Tỷ lệ thanh toán: 95.2%',
    changePercent: '+12.1%',
    isPositive: true,
    tag: 'GIAO DỊCH'
  }
]

// 1. Biểu đồ doanh thu 7 ngày gần nhất
export const revenueWeeklyData: RevenueDataPoint[] = [
  { date: '18/11', day: 'T2', amount: 4800000, transactions: 34 },
  { date: '19/11', day: 'T3', amount: 5600000, transactions: 41 },
  { date: '20/11', day: 'T4', amount: 3900000, transactions: 28 },
  { date: '21/11', day: 'T5', amount: 7200000, transactions: 52 },
  { date: '22/11', day: 'T6', amount: 8900000, transactions: 63 },
  { date: '23/11', day: 'T7', amount: 10450000, transactions: 76 },
  { date: '24/11', day: 'CN', amount: 7400000, transactions: 48 },
]

// 2. Biểu đồ tăng trưởng số lượng User mới 7 ngày
export const userGrowthData: UserGrowthPoint[] = [
  { date: '18/11', day: 'T2', newUsers: 18, activeUsers: 310 },
  { date: '19/11', day: 'T3', newUsers: 24, activeUsers: 345 },
  { date: '20/11', day: 'T4', newUsers: 15, activeUsers: 290 },
  { date: '21/11', day: 'T5', newUsers: 32, activeUsers: 412 },
  { date: '22/11', day: 'T6', newUsers: 45, activeUsers: 530 },
  { date: '23/11', day: 'T7', newUsers: 58, activeUsers: 680 },
  { date: '24/11', day: 'CN', newUsers: 36, activeUsers: 520 },
]

// 3. Tỷ lệ User nạp tiền so với tổng User
export const payingUsersStats: PayingUsersStats = {
  totalUsers: 1842,
  payingUsers: 428,
  freeUsers: 1414,
  conversionRate: 23.2,
  arppu: 112733
}

// 4. Thanh toán gồm 4 trạng thái: success, pending, failed, cancel
export const paymentStatusStats: PaymentStatusStats[] = [
  { status: 'success', label: 'Thành công (Success)', count: 512, percentage: 93.4, color: '#10b981' },
  { status: 'pending', label: 'Đang chờ (Pending)', count: 18, percentage: 3.3, color: '#38bdf8' },
  { status: 'failed', label: 'Thất bại (Failed)', count: 12, percentage: 2.2, color: '#ef4444' },
  { status: 'cancel', label: 'Admin hủy (Cancel)', count: 6, percentage: 1.1, color: '#f97316' }
]

// HOẠT ĐỘNG GẦN ĐÂY (RECENT ACTIVITIES)
export const recentActivities: RecentActivity[] = [
  {
    id: 'ACT-1094',
    type: 'order',
    actor: 'User_Kaine',
    actorEmail: 'kaine.user@gmail.com',
    action: 'Thanh toán đơn hàng #ORD-2026-9402',
    detail: 'Mua thành công Gói Combo Sinh Tồn (Đặc Biệt)',
    amount: 320000,
    paymentStatus: 'success',
    statusText: 'Thành công',
    statusType: 'success',
    timestamp: '24/11/2026 20:45',
    targetRoute: '/admin/store',
    targetLabel: 'Xem trong Cửa Hàng & Đơn Hàng'
  },
  {
    id: 'ACT-1093',
    type: 'user',
    actor: 'User_TuanRecon',
    actorEmail: 'tuan.recon2026@gmail.com',
    action: 'Đăng ký tài khoản mới',
    detail: 'Đã kích hoạt và xác minh email thành công',
    statusText: 'User mới',
    statusType: 'info',
    timestamp: '24/11/2026 20:30',
    targetRoute: '/admin/users',
    targetLabel: 'Xem trong Danh Sách Người Dùng'
  },
  {
    id: 'ACT-1092',
    type: 'order',
    actor: 'User_Minh99',
    actorEmail: 'minh.recon@gmail.com',
    action: 'Thanh toán đơn hàng #ORD-2026-9401',
    detail: 'Mua thành công Trang Phục Hazmat Vàng',
    amount: 150000,
    paymentStatus: 'success',
    statusText: 'Thành công',
    statusType: 'success',
    timestamp: '24/11/2026 20:12',
    targetRoute: '/admin/store',
    targetLabel: 'Xem trong Cửa Hàng & Đơn Hàng'
  },
  {
    id: 'ACT-1091',
    type: 'user',
    actor: 'Admin',
    action: 'Khóa tài khoản [SpeedRunner99]',
    detail: 'Khóa vĩnh viễn do sử dụng phần mềm can thiệp trái phép',
    statusText: 'Đã khóa',
    statusType: 'danger',
    timestamp: '24/11/2026 19:40',
    targetRoute: '/admin/users/670000000000000000009400',
    targetLabel: 'Xem Hồ Sơ Vi Phạm [#9400]'
  },
  {
    id: 'ACT-1090',
    type: 'order',
    actor: 'User_Ghost',
    actorEmail: 'ghost.hunter99@yahoo.com',
    action: 'Tạo đơn hàng #ORD-2026-9400',
    detail: 'Đơn hàng: Đèn Pin Hợp Kim Quân Dụng 1998 (Đang chờ thanh toán)',
    amount: 80000,
    paymentStatus: 'pending',
    statusText: 'Chờ thanh toán',
    statusType: 'pending',
    timestamp: '24/11/2026 19:55',
    targetRoute: '/admin/store',
    targetLabel: 'Xem Đơn Chờ Trong Cửa Hàng'
  },
  {
    id: 'ACT-1089',
    type: 'system',
    actor: 'Admin',
    action: 'Cập nhật giá sản phẩm',
    detail: 'Điều chỉnh giá Gói Tiếp Tế Khẩn Cấp Cấp 1: 320.000₫',
    statusText: 'Cập nhật giá',
    statusType: 'warning',
    timestamp: '24/11/2026 20:15',
    targetRoute: '/admin/store',
    targetLabel: 'Xem Danh Mục Cửa Hàng'
  },
  {
    id: 'ACT-1088',
    type: 'order',
    actor: 'User_AnNguyen',
    actorEmail: 'an.nguyen@gmail.com',
    action: 'Thanh toán đơn hàng #ORD-2026-9399',
    detail: 'Mua thành công Mặt Nạ Phòng Độc Cổ GP-5',
    amount: 60000,
    paymentStatus: 'success',
    statusText: 'Thành công',
    statusType: 'success',
    timestamp: '24/11/2026 19:30',
    targetRoute: '/admin/store',
    targetLabel: 'Xem trong Cửa Hàng & Đơn Hàng'
  },
  {
    id: 'ACT-1087',
    type: 'system',
    actor: 'Admin',
    action: 'Xuất bản bài viết bản tin',
    detail: 'Đăng tải DEVLOG #04: Cải thiện hiệu năng game và ánh sáng thể tích',
    statusText: 'Xuất bản tin',
    statusType: 'info',
    timestamp: '24/11/2026 18:10',
    targetRoute: '/admin/news',
    targetLabel: 'Xem Quản Trị Bản Tin CMS'
  },
  {
    id: 'ACT-1086',
    type: 'order',
    actor: 'User_Zero',
    actorEmail: 'zero.user@gmail.com',
    action: 'Giao dịch thất bại #ORD-2026-9398',
    detail: 'Đơn hàng Đèn Chiếu Tia Cực Tím UV hết hạn thanh toán sau 5 phút',
    amount: 95000,
    paymentStatus: 'failed',
    statusText: 'Thất bại',
    statusType: 'danger',
    timestamp: '24/11/2026 18:40',
    targetRoute: '/admin/store',
    targetLabel: 'Xem Đơn Thất Bại Trong Cửa Hàng'
  },
  {
    id: 'ACT-1086B',
    type: 'order',
    actor: 'Kaine_Follower',
    actorEmail: 'kaine.backrooms@gmail.com',
    action: 'Admin hủy đơn hàng #ORD-2026-9396',
    detail: 'Quản trị viên hủy thủ công đơn Áo Măng-tô Thám Tử Thập Niên 90',
    amount: 65000,
    paymentStatus: 'cancel',
    statusText: 'Đã hủy',
    statusType: 'warning',
    timestamp: '24/11/2026 18:25',
    targetRoute: '/admin/store',
    targetLabel: 'Xem Đơn Admin Hủy Trong Cửa Hàng'
  },
  {
    id: 'ACT-1085',
    type: 'user',
    actor: 'Survivor_Alex',
    actorEmail: 'alex.k@gmail.com',
    action: 'Cập nhật hồ sơ khảo sát viên',
    detail: 'Thay đổi mật hiệu liên lạc và ghi chú tiền tuyến',
    statusText: 'Cập nhật',
    statusType: 'info',
    timestamp: '24/11/2026 17:15',
    targetRoute: '/admin/users/670000000000000000009402',
    targetLabel: 'Xem Hồ Sơ Survivor_Alex [#9402]'
  },
  {
    id: 'ACT-1084',
    type: 'order',
    actor: 'ThanhBinh_FPS',
    actorEmail: 'binh.thanh99@gmail.com',
    action: 'Thanh toán đơn hàng #ORD-2026-9397',
    detail: 'Kích hoạt thành công Gói Khảo Sát Tiền Trạm Cấp Tốc',
    amount: 250000,
    paymentStatus: 'success',
    statusText: 'Thành công',
    statusType: 'success',
    timestamp: '24/11/2026 15:15',
    targetRoute: '/admin/store',
    targetLabel: 'Xem trong Cửa Hàng & Đơn Hàng'
  },
  {
    id: 'ACT-1083',
    type: 'system',
    actor: 'Root_Administrator',
    action: 'Kiểm tra máy chủ chuyển tầng Level 29',
    detail: 'Đã đồng bộ hóa 12 nút dữ liệu bản đồ The Empty Room',
    statusText: 'Bảo trì hệ thống',
    statusType: 'warning',
    timestamp: '24/11/2026 14:00',
    targetRoute: '/admin/dashboard',
    targetLabel: 'Xem Bảng Điều Khiển Tổng Quan'
  }
]

