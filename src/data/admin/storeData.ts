import type {
  AdminOrder,
  AdminStoreItem,
  AdminBundleItem,
  StoreStatsSummary
} from '../../types/admin'
import { defaultStoreItems } from '../storeItems'

// =========================================================================
// Danh Sách Đơn Hàng & Giao Dịch PayOS (Chỉ Giao Dịch Skin Trang Phục)
// =========================================================================

export const adminOrdersList: AdminOrder[] = [
  {
    id: 'ORD-9405',
    orderCode: 108492041,
    userId: '670000000000000000008901',
    username: 'Root_Administrator',
    userEmail: 'admin@theemptyroom.com',
    itemKey: 'SKIN_PRIME_GOLD',
    itemName: 'Đồng Phục Hazmat Prime Mạ Vàng',
    itemType: 'skin',
    category: 'outfit',
    amount: 150000,
    paymentGateway: 'PayOS',
    paymentStatus: 'success',
    createdAt: '24/11/2026 21:30',
    paidAt: '24/11/2026 21:31',
    transactionRef: 'PAYOS_TXN_98471204',
    note: 'Thanh toán quét mã VietQR ngân hàng ACB thành công.'
  },
  {
    id: 'ORD-9404',
    orderCode: 108492040,
    userId: '670000000000000000009402',
    username: 'Survivor_Alex',
    userEmail: 'alex.k@gmail.com',
    itemKey: 'SKIN_INVESTIGATOR_TRENCH',
    itemName: 'Áo Măng-tô Thám Tử Thập Niên 90',
    itemType: 'skin',
    category: 'outfit',
    amount: 65000,
    paymentGateway: 'PayOS',
    paymentStatus: 'success',
    createdAt: '24/11/2026 20:50',
    paidAt: '24/11/2026 20:51',
    transactionRef: 'PAYOS_TXN_98471190',
    note: 'Giao dịch VietQR MB Bank thành công.'
  },
  {
    id: 'ORD-9403',
    orderCode: 108492039,
    userId: '670000000000000000009402',
    username: 'Survivor_Alex',
    userEmail: 'alex.k@gmail.com',
    itemKey: 'SKIN_URANIA_OPERATOR',
    itemName: 'Trang Phục Khảo Sát Tiền Tuyến Urania',
    itemType: 'skin',
    category: 'outfit',
    amount: 85000,
    paymentGateway: 'PayOS',
    paymentStatus: 'success',
    createdAt: '24/11/2026 20:15',
    paidAt: '24/11/2026 20:16',
    transactionRef: 'PAYOS_TXN_98471175',
    note: 'Đã kích hoạt trang phục vào tủ đồ người chơi.'
  },
  {
    id: 'ORD-9402',
    orderCode: 108492038,
    userId: '670000000000000000009397',
    username: 'GhostHunter_99',
    userEmail: 'ghost.hunter99@yahoo.com',
    itemKey: 'SKIN_TACTICAL_VEST',
    itemName: 'Áo Giáp Tác Chiến Dã Ngoại Level 29',
    itemType: 'skin',
    category: 'outfit',
    amount: 55000,
    paymentGateway: 'PayOS',
    paymentStatus: 'pending',
    status: 'pending',
    createdAt: new Date(Date.now() - 60 * 1000).toISOString(),
    expiryTime: new Date(Date.now() + 4 * 60 * 1000).toISOString(),
    note: 'Khách hàng đang trong phiên quét mã VietQR PayOS.'
  },
  {
    id: 'ORD-9401',
    orderCode: 108492037,
    userId: '670000000000000000009401',
    username: 'MinhTriet_TER',
    userEmail: 'triet.minh@outlook.com',
    itemKey: 'SKIN_ANOMALY_RUNNER',
    itemName: 'Trang Phục Thợ Săn Dị Thường (Anomalous Runner)',
    itemType: 'skin',
    category: 'outfit',
    amount: 180000,
    paymentGateway: 'PayOS',
    paymentStatus: 'success',
    createdAt: '24/11/2026 19:10',
    paidAt: '24/11/2026 19:11',
    transactionRef: 'PAYOS_TXN_98471150',
    note: 'Thanh toán thành công qua Techcombank.'
  },
  {
    id: 'ORD-9400',
    orderCode: 108492036,
    userId: '670000000000000000009395',
    username: 'BaoAn_Gamer',
    userEmail: 'baoan.pro@gmail.com',
    itemKey: 'SKIN_NIGHT_OPERATOR',
    itemName: 'Quân Phục Tác Chiến Ban Đêm',
    itemType: 'skin',
    category: 'outfit',
    amount: 40000,
    paymentGateway: 'PayOS',
    paymentStatus: 'failed',
    status: 'failed',
    createdAt: '2026-11-24T11:20:00.000Z',
    expiryTime: '2026-11-24T11:25:00.000Z',
    note: 'Giao dịch hết hạn sau 5 phút không thanh toán.'
  },
  {
    id: 'ORD-9399',
    orderCode: 108492035,
    userId: '670000000000000000009396',
    username: 'Survivor_Zero',
    userEmail: 'zero.survivor@gmail.com',
    itemKey: 'SKIN_HAZMAT_YELLOW',
    itemName: 'Đồng Phục Bảo Hộ Hazmat Vàng Cổ Điển',
    itemType: 'skin',
    category: 'outfit',
    amount: 45000,
    paymentGateway: 'PayOS',
    paymentStatus: 'success',
    createdAt: '24/11/2026 17:40',
    paidAt: '24/11/2026 17:41',
    transactionRef: 'PAYOS_TXN_98471112',
    note: 'Thanh toán Vietcombank thành công.'
  },
  {
    id: 'ORD-9398',
    orderCode: 108492034,
    userId: '670000000000000000009398',
    username: 'HoangLong_Backrooms',
    userEmail: 'long.hoang@gmail.com',
    itemKey: 'SKIN_RETRO_SURVIVOR',
    itemName: 'Bộ Đồ Kỹ Thuật Viên Cơ Khí 1998',
    itemType: 'skin',
    category: 'outfit',
    amount: 35000,
    paymentGateway: 'PayOS',
    paymentStatus: 'success',
    createdAt: '24/11/2026 16:30',
    paidAt: '24/11/2026 16:31',
    transactionRef: 'PAYOS_TXN_98471090',
    note: 'Xác thực thanh toán PayOS tự động.'
  },
  {
    id: 'ORD-9397',
    orderCode: 108492033,
    userId: '670000000000000000009392',
    username: 'ThanhBinh_FPS',
    userEmail: 'binh.thanh99@gmail.com',
    itemKey: 'SKIN_PRIME_GOLD',
    itemName: 'Đồng Phục Hazmat Prime Mạ Vàng',
    itemType: 'skin',
    category: 'outfit',
    amount: 150000,
    paymentGateway: 'PayOS',
    paymentStatus: 'success',
    createdAt: '24/11/2026 15:15',
    paidAt: '24/11/2026 15:16',
    transactionRef: 'PAYOS_TXN_98471072',
    note: 'Giao dịch qua Vietinbank.'
  },
  {
    id: 'ORD-9396',
    orderCode: 108492032,
    userId: '670000000000000000009394',
    username: 'Kaine_Follower',
    userEmail: 'kaine.backrooms@gmail.com',
    itemKey: 'SKIN_INVESTIGATOR_TRENCH',
    itemName: 'Áo Măng-tô Thám Tử Thập Niên 90',
    itemType: 'skin',
    category: 'outfit',
    amount: 65000,
    paymentGateway: 'PayOS',
    paymentStatus: 'cancel',
    status: 'cancel',
    createdAt: '2026-11-24T07:05:00.000Z',
    expiryTime: '2026-11-24T07:10:00.000Z',
    note: 'Admin hủy đơn hàng thủ công.'
  }
]

// =========================================================================
// Danh Sách Skin Trang Phục Nhân Vật (Admin Character Skins Data)
// =========================================================================

export const adminStoreItemsList: AdminStoreItem[] = defaultStoreItems.map((item, idx) => ({
  id: item.id,
  itemKey: item.itemKey,
  name: item.name,
  category: 'outfit',
  rarity: item.rarity,
  price: item.price,
  description: item.description,
  imageUrl: item.imageUrl,
  imagePlaceholderText: item.imagePlaceholderText,
  features: item.features,
  status: idx === defaultStoreItems.length - 1 ? 'hidden' : 'active',
  salesCount: Math.floor(20 + (idx * 9) % 45),
  revenue: item.price * Math.floor(20 + (idx * 9) % 45)
}))

// Giữ mảng rỗng để không phá vỡ import nếu có
export const adminBundlesList: AdminBundleItem[] = []

// =========================================================================
// Số Liệu Thống Kê Tổng Quan Cửa Hàng
// =========================================================================

export const adminStoreStats: StoreStatsSummary = {
  totalRevenue: adminOrdersList
    .filter(o => o.paymentStatus === 'success')
    .reduce((sum, o) => sum + o.amount, 0),
  successOrdersCount: adminOrdersList.filter(o => o.paymentStatus === 'success').length,
  pendingOrdersCount: adminOrdersList.filter(o => o.paymentStatus === 'pending').length,
  failedOrdersCount: adminOrdersList.filter(o => o.paymentStatus === 'failed').length,
  cancelledOrdersCount: adminOrdersList.filter(o => o.paymentStatus === 'cancel').length,
  activeProductsCount: adminStoreItemsList.filter(i => i.status === 'active').length
}
