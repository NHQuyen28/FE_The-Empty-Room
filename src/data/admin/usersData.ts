import type { AdminUser } from '../../types/admin'

// =========================================================================
// Danh Sách Người Dùng (Admin User Management Data) - 100% Skin Trang Phục
// =========================================================================

export const adminUsersList: AdminUser[] = [
  {
    id: '670000000000000000008901',
    username: 'Root_Administrator',
    displayName: 'Quản Trị Viên Hệ Thống',
    email: 'admin@theemptyroom.com',
    bio: 'Quản trị viên vận hành hệ thống máy chủ và kiểm soát an ninh buồng chuyển tầng The Empty Room.',
    role: 'admin',
    status: 'ACTIVE',
    totalSpent: 1250000,
    orderCount: 5,
    ownedItemKeys: ['SKIN_PRIME_GOLD', 'SKIN_HAZMAT_YELLOW', 'SKIN_URANIA_OPERATOR', 'SKIN_NIGHT_OPERATOR'],
    joinedDate: '15/10/2026',
    lastLogin: '24/11/2026 21:45'
  },
  {
    id: '670000000000000000009402',
    username: 'Survivor_Alex',
    displayName: 'Alex K. - Tiền Tuyến Level 0',
    email: 'alex.k@gmail.com',
    bio: 'Khảo sát viên độc lập mắc kẹt tại Level 0. Đang tìm kiếm lối thoát qua buồng thang máy chuyển tầng Level 29.',
    role: 'user',
    status: 'ACTIVE',
    totalSpent: 850000,
    orderCount: 3,
    ownedItemKeys: ['SKIN_INVESTIGATOR_TRENCH', 'SKIN_TACTICAL_VEST', 'SKIN_ANOMALY_RUNNER'],
    joinedDate: '01/11/2026',
    lastLogin: '24/11/2026 21:14'
  },
  {
    id: '670000000000000000009401',
    username: 'MinhTriet_TER',
    displayName: 'Minh Triết - Trinh Sát Ánh Sáng',
    email: 'triet.minh@outlook.com',
    bio: 'Chuyên gia thu thập nguồn sáng và điều tra các vết dị thường thảm vàng.',
    role: 'user',
    status: 'ACTIVE',
    totalSpent: 420000,
    orderCount: 2,
    ownedItemKeys: ['SKIN_URANIA_OPERATOR', 'SKIN_RETRO_SURVIVOR'],
    joinedDate: '03/11/2026',
    lastLogin: '24/11/2026 20:30'
  },
  {
    id: '670000000000000000009400',
    username: 'SpeedRunner99',
    email: 'hacker.speed@tempmail.com',
    role: 'user',
    status: 'BANNED',
    totalSpent: 0,
    orderCount: 0,
    ownedItemKeys: [],
    joinedDate: '10/11/2026',
    lastLogin: '24/11/2026 20:15',
    banInfo: {
      reason: 'Sử dụng phần mềm can thiệp bộ nhớ (Speedhack / Noclip)',
      duration: 'permanent',
      durationText: 'Vĩnh viễn',
      bannedAt: '24/11/2026 20:15',
      note: 'Hệ thống tự động phát hiện dị thường tốc độ di chuyển vượt quá ngưỡng.'
    }
  },
  {
    id: '670000000000000000009399',
    username: 'AnNguyen_92',
    email: 'an.nguyen@gmail.com',
    role: 'user',
    status: 'ACTIVE',
    totalSpent: 240000,
    orderCount: 2,
    ownedItemKeys: ['SKIN_TACTICAL_VEST', 'SKIN_ANOMALY_RUNNER'],
    joinedDate: '12/11/2026',
    lastLogin: '24/11/2026 19:30'
  },
  {
    id: '670000000000000000009398',
    username: 'Shadow_Walker',
    email: 'shadow.ter@yahoo.com',
    role: 'user',
    status: 'ACTIVE',
    totalSpent: 620000,
    orderCount: 3,
    ownedItemKeys: ['SKIN_NIGHT_OPERATOR', 'SKIN_PRIME_GOLD'],
    joinedDate: '14/11/2026',
    lastLogin: '24/11/2026 17:50'
  },
  {
    id: '670000000000000000009397',
    username: 'FraudUser_X',
    email: 'scam.chargeback@fake.net',
    role: 'user',
    status: 'BANNED',
    totalSpent: 180000,
    orderCount: 1,
    ownedItemKeys: ['SKIN_HAZMAT_YELLOW'],
    joinedDate: '18/11/2026',
    lastLogin: '23/11/2026 14:10',
    banInfo: {
      reason: 'Gian lận thanh toán / Hoàn tiền trái phép (Dispute Chargeback)',
      duration: 'permanent',
      durationText: 'Vĩnh viễn',
      bannedAt: '23/11/2026 15:00',
      note: 'Yêu cầu ngân hàng hoàn tiền sau khi đã nhận skin trang phục.'
    }
  },
  {
    id: '670000000000000000009396',
    username: 'HoangLong_Gamer',
    email: 'long.hoang@gmail.com',
    role: 'user',
    status: 'ACTIVE',
    totalSpent: 0,
    orderCount: 0,
    ownedItemKeys: [],
    joinedDate: '20/11/2026',
    lastLogin: '24/11/2026 16:20'
  },
  {
    id: '670000000000000000009395',
    username: 'ToxicPlayer_01',
    email: 'toxic.ter@gmail.com',
    role: 'user',
    status: 'BANNED',
    totalSpent: 50000,
    orderCount: 1,
    ownedItemKeys: ['SKIN_RETRO_SURVIVOR'],
    joinedDate: '21/11/2026',
    lastLogin: '24/11/2026 12:00',
    banInfo: {
      reason: 'Sử dụng ngôn từ xúc phạm / Quấy rối người chơi khác trong phòng chờ',
      duration: '7d',
      durationText: '7 Ngày',
      bannedAt: '24/11/2026 12:30',
      bannedUntil: '01/12/2026 12:30',
      note: 'Nhận được 4 báo cáo từ người chơi cùng phiên.'
    }
  },
  {
    id: '670000000000000000009394',
    username: 'Kaine_Follower',
    email: 'kaine.backrooms@gmail.com',
    role: 'user',
    status: 'ACTIVE',
    totalSpent: 120000,
    orderCount: 1,
    ownedItemKeys: ['SKIN_INVESTIGATOR_TRENCH'],
    joinedDate: '22/11/2026',
    lastLogin: '24/11/2026 15:40'
  },
  {
    id: '670000000000000000009393',
    username: 'NewComer_Vn',
    email: 'newbie.test@fpt.edu.vn',
    role: 'user',
    status: 'PENDING',
    totalSpent: 0,
    orderCount: 0,
    ownedItemKeys: [],
    joinedDate: '24/11/2026',
    lastLogin: '24/11/2026 10:15'
  },
  {
    id: '670000000000000000009392',
    username: 'ThanhBinh_FPS',
    email: 'binh.thanh99@gmail.com',
    role: 'user',
    status: 'ACTIVE',
    totalSpent: 350000,
    orderCount: 2,
    ownedItemKeys: ['SKIN_ANOMALY_RUNNER', 'SKIN_HAZMAT_YELLOW'],
    joinedDate: '23/11/2026',
    lastLogin: '24/11/2026 18:25'
  }
]
