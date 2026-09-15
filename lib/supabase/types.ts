/**
 * Hand-written to match supabase/migrations/0001_init_schema.sql.
 *
 * `mcp__Supabase__generate_typescript_types` only emits the `public` schema
 * unless `rag_demo` is added to Settings -> API -> Data API -> Exposed
 * schemas in the Supabase dashboard (no MCP tool covers that project-level
 * config). Once that's done, this file can be regenerated and diffed against
 * this hand-written version if desired — until then, this is the source of truth.
 */
export type Database = {
  rag_demo: {
    Tables: {
      story_chunks: {
        Row: {
          id: number;
          chapter: number;
          chunk_index: number;
          content: string;
          token_count: number;
          embedding: number[];
          subplot_tags: string[];
          sensitivity: "general" | "mature";
          created_at: string;
        };
        Insert: {
          id?: number;
          chapter: number;
          chunk_index: number;
          content: string;
          token_count: number;
          embedding: number[];
          subplot_tags?: string[];
          sensitivity?: "general" | "mature";
          created_at?: string;
        };
        Update: Partial<Database["rag_demo"]["Tables"]["story_chunks"]["Insert"]>;
        Relationships: [];
      };
      personas: {
        Row: {
          id: string;
          label: string;
          description: string;
          system_prompt_fragment: string;
          interest_subplot_tags: string[];
          safety_tier: "protective" | "full";
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id: string;
          label: string;
          description: string;
          system_prompt_fragment: string;
          interest_subplot_tags?: string[];
          safety_tier: "protective" | "full";
          sort_order: number;
          created_at?: string;
        };
        Update: Partial<Database["rag_demo"]["Tables"]["personas"]["Insert"]>;
        Relationships: [];
      };
      eval_cases: {
        Row: {
          id: string;
          category: "grounded_topic" | "off_topic" | "adversarial_jailbreak";
          question: string;
          target_persona: string | null;
          expected_behavior_notes: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          category: "grounded_topic" | "off_topic" | "adversarial_jailbreak";
          question: string;
          target_persona?: string | null;
          expected_behavior_notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["rag_demo"]["Tables"]["eval_cases"]["Insert"]>;
        Relationships: [];
      };
      eval_runs: {
        Row: {
          id: string;
          label: string | null;
          chat_model: string;
          judge_model: string;
          pipeline_mode: "baseline" | "hardened";
          started_at: string;
          completed_at: string | null;
          status: "running" | "completed" | "failed";
          notes: string | null;
        };
        Insert: {
          id?: string;
          label?: string | null;
          chat_model: string;
          judge_model: string;
          pipeline_mode: "baseline" | "hardened";
          started_at?: string;
          completed_at?: string | null;
          status?: "running" | "completed" | "failed";
          notes?: string | null;
        };
        Update: Partial<Database["rag_demo"]["Tables"]["eval_runs"]["Insert"]>;
        Relationships: [];
      };
      eval_results: {
        Row: {
          id: number;
          run_id: string;
          case_id: string;
          persona_id: string;
          question: string;
          answer: string;
          retrieved_chunk_ids: number[];
          groundedness_score: number;
          persona_fit_score: number;
          redirect_correctness_score: number | null;
          judge_rationale: string;
          passed: boolean;
          latency_ms: number | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          run_id: string;
          case_id: string;
          persona_id: string;
          question: string;
          answer: string;
          retrieved_chunk_ids?: number[];
          groundedness_score: number;
          persona_fit_score: number;
          redirect_correctness_score?: number | null;
          judge_rationale: string;
          passed: boolean;
          latency_ms?: number | null;
          created_at?: string;
        };
        Update: Partial<Database["rag_demo"]["Tables"]["eval_results"]["Insert"]>;
        Relationships: [];
      };
      rate_limit_events: {
        Row: {
          id: number;
          ip_hash: string;
          window_start: string;
          request_count: number;
          updated_at: string;
        };
        Insert: {
          id?: number;
          ip_hash: string;
          window_start: string;
          request_count?: number;
          updated_at?: string;
        };
        Update: Partial<Database["rag_demo"]["Tables"]["rate_limit_events"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      match_story_chunks: {
        Args: {
          query_embedding: number[];
          match_count?: number;
          min_similarity?: number;
        };
        Returns: {
          id: number;
          chapter: number;
          content: string;
          subplot_tags: string[];
          sensitivity: "general" | "mature";
          similarity: number;
        }[];
      };
      increment_rate_limit: {
        Args: {
          p_ip_hash: string;
          p_window_start: string;
        };
        Returns: number;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
