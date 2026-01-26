export enum Role {
  USER = 'user',
  MODEL = 'model',
  SYSTEM = 'system',
}

export interface SearchResult {
  id?: string | number;
  name: string;
  url: string;
  snippet: string;
  siteName?: string;
  icon?: string;
  dateLastCrawled?: string;
}

// Import Step type from StepsIndicator
export interface StepSource {
  title: string;
  url: string;
  snippet?: string;
}

export interface Step {
  title: string;
  status: 'pending' | 'loading' | 'done' | 'error' | 'stopped';
  description?: string;
  timestamp?: number;
  duration?: number;
  sources?: StepSource[];
}

// --- Deep Research Types ---
export interface Project {
  completion_percentage: number;
  completion_status: 'running' | 'completed' | 'failed';
  created_at: string;
  description: string;
  error: string | null;
  goal: string;
  id: string;
  node_count: number;
  status: string;
  title: string;
  updated_at: string;
  has_saved_results?: boolean;
  last_saved?: string;
  max_steps?: number;
}

export interface ModelInfo {
  adapter_name: string;
  model_id: string;
  model_name: string;
  model_provider: string;
}

export interface ExecutionDetails {
  final_llm_input: string;
  model_info: ModelInfo;
  processing_completed: string | null;
  processing_started: string | null;
  success: boolean;
  system_prompt: string;
}

export interface Citation {
  title: string;
  url: string;
}

export interface FullResult {
  output_text?: string;
  citations?: Citation[];
  sub_tasks?: any[];
  reasoning_steps?: any;
}

export interface NodeData {
  agent_name: string | null;
  aux_data?: {
    execution_details?: ExecutionDetails;
    depends_on_indices?: number[];
    full_result?: FullResult | string;
  };
  error: string | null;
  goal: string;
  layer: number;
  node_type: string;
  output_summary: string | null;
  status: 'PENDING' | 'READY' | 'RUNNING' | 'PLAN_DONE' | 'AGGREGATING' | 'DONE' | 'FAILED' | 'NEEDS_REPLAN' | 'CANCELLED';
  task_id: string;
  task_type: string;
  timestamp_created: string;
  timestamp_updated: string;
  timestamp_completed: string | null;
}

export interface ImageMeta {
  url: string;
  alt?: string;
  originalAlt?: string;
  hostpageName?: string;
}

export interface AllNodes {
  [key: string]: NodeData;
}

export interface ProjectState {
  all_nodes: AllNodes;
  graphs: any;
  overall_project_goal: string;
  root_graph_id: string;
}

export interface ApiResponse {
  project: Project;
  state: ProjectState;
}

export interface StartRequest {
  goal: string;
  max_steps: number;
  config: AppConfig;
}

export interface AppConfig {
  llm: {
    provider: string;
    model: string;
    temperature: number;
    timeout: number;
    max_retries: number;
  };
  execution: {
    max_concurrent_nodes: number;
    max_execution_steps: number;
    max_recursion_depth: number;
    task_timeout_seconds: number;
  };
  cache: {
    enabled: boolean;
    ttl_seconds: number;
    max_size: number;
    cache_type: string;
  };
  project: {
    goal: string;
    max_steps: number;
  };
}

// ---------------------------

export interface Message {
  id: string;
  role: Role;
  content: string;
  mode?: string;
  timestamp: number;
  isStreaming?: boolean;
  meta?: {
    sourceCount?: number;
    responseTime?: string;
    searchResults?: SearchResult[];
    images?: Record<string, ImageMeta>;
    steps?: Step[];
    backendId?: string;
    taskId?: string;
    taskStatus?: string;
    stopReason?: string;
    researchState?: ApiResponse; // Store full research project state here
  };
  attachment?: {
    mimeType: string;
    data: string;
    fileName?: string;
    fileSize?: string;
  };
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
}
