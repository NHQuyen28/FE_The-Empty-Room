export type LiveRoomStatus = 'WAITING' | 'IN_GAME'

export type RoomEndReason = 'CLOSED_BY_HOST' | 'TIMED_OUT'

export interface LiveRoomPlayer {
  userId?: string | null
  username: string
  characterKey?: string | null
  isHost: boolean
  joinedAtUtc: string
}

export interface LiveRoomState {
  roomId: string
  lobbyCode: string
  roomName: string
  hostUserId: string
  hostUsername: string
  hasPassword: boolean
  maxPlayers: number
  isLoadedFromSave: boolean
  status: LiveRoomStatus
  currentScene: string
  players: LiveRoomPlayer[]
  createdAtUtc: string
  matchStartedAtUtc?: string | null
  lastHeartbeatAtUtc: string
}

export interface LiveRoomKpis {
  totalRooms: number
  waitingRooms: number
  inGameRooms: number
  totalPlayers: number
}

export interface AdminLiveRoomsSnapshotResponse {
  rooms: LiveRoomState[]
  kpis: LiveRoomKpis
  serverTimeUtc: string
}

export interface RoomSessionHistoryItem {
  id?: string
  roomId: string
  lobbyCode: string
  roomName: string
  hostUserId?: string
  hostUsername: string
  peakPlayerCount: number
  finalScene: string
  isLoadedFromSave: boolean
  createdAtUtc: string
  matchStartedAtUtc?: string | null
  endedAtUtc: string
  durationSeconds: number
  endReason: RoomEndReason | string
  participantUsernames: string[]
}

export interface RoomSessionHistoryPagedResponse {
  items: RoomSessionHistoryItem[]
  page: number
  pageSize?: number
  limit?: number
  totalItems: number
  totalPages: number
}

export type LiveRoomWsEventType = 'SNAPSHOT' | 'ROOM_UPSERTED' | 'ROOM_REMOVED' | 'PONG'

export interface LiveRoomWsMessage {
  type: LiveRoomWsEventType
  rooms?: LiveRoomState[]
  room?: LiveRoomState
  roomId?: string
  kpis?: LiveRoomKpis
  serverTimeUtc?: string
}

