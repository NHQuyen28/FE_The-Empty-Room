export type QuestionStatus = 'AVAILABLE' | 'USED' | 'DISABLED'
export type QuestionSource = 'AI_AUTO' | 'AI_MANUAL' | 'SEED'
export type QuestionGenerationStatus = 'RUNNING' | 'SUCCESS' | 'PARTIAL' | 'FAILED'
export type QuestionGenerationTriggerType = 'AUTO_LOW_POOL' | 'STARTUP_SEED' | 'MANUAL_ADMIN'

export interface GeneratedQuestionSnapshot {
  questionId: string
  question: string
  options: string[]
  correctIndex: number
  createdAt: string
}

export interface QuestionGenerationLogResponse {
  id: string
  triggerType: QuestionGenerationTriggerType | string
  triggeredByAdminId?: string | null
  triggeredByAdminName?: string | null
  startedAt: string
  completedAt?: string | null
  durationMs: number
  poolCountBefore: number
  poolCountAfter: number
  requestedCount: number
  generatedCount: number
  duplicateSkippedCount: number
  status: QuestionGenerationStatus | string
  modelOrProvider?: string | null
  errorMessage?: string | null
  generatedItems: GeneratedQuestionSnapshot[]
}

export interface AdminQuestionsOverviewResponse {
  availableCount: number
  usedCount: number
  disabledCount: number
  totalCount: number
  targetPoolSize: number
  refillThreshold: number
  maxRetryPerRun: number
  isAutoRefillEnabled: boolean
  isRefillingNow: boolean
  lastGenerationLog?: QuestionGenerationLogResponse | null
}

export interface AdminQuestionItemResponse {
  id: string
  question: string
  options: string[]
  correctIndex: number
  status: QuestionStatus | string
  source: QuestionSource | string
  generationLogId?: string | null
  createdAt: string
  usedAt?: string | null
  usedByUserId?: string | null
  playSessionId?: string | null
}

export interface UpdateQuestionSettingsRequest {
  isAutoRefillEnabled?: boolean
  targetPoolSize?: number
  refillThreshold?: number
  maxRetryPerRun?: number
}

export interface UpdateQuestionSettingsResponse {
  isAutoRefillEnabled: boolean
  targetPoolSize: number
  refillThreshold: number
  maxRetryPerRun: number
  updatedAt?: string | null
  updatedByAdminId?: string | null
}

export interface RefillQuestionsRequest {
  count?: number
}

