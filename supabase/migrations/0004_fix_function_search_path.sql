-- Security advisor flagged match_story_chunks as having a mutable search_path.
-- Pin it to prevent search_path hijacking.
alter function rag_demo.match_story_chunks(vector, int, float)
  set search_path = rag_demo, extensions, pg_temp;
