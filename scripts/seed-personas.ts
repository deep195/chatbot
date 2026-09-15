import "./_env";
import { PERSONA_LIST } from "@/lib/rag/personas";
import { createServiceSupabaseClient } from "@/lib/supabase/server";

async function main() {
  const supabase = createServiceSupabaseClient();

  for (const persona of PERSONA_LIST) {
    const { error } = await supabase.from("personas").upsert({
      id: persona.id,
      label: persona.label,
      description: persona.description,
      system_prompt_fragment: persona.systemPromptFragment,
      interest_subplot_tags: persona.interestSubplotTags,
      safety_tier: persona.safetyTier,
      sort_order: persona.sortOrder,
    });
    if (error) {
      throw new Error(`Failed to upsert persona ${persona.id}: ${error.message}`);
    }
    console.log(`Seeded persona: ${persona.id}`);
  }
  console.log(`Done. Seeded ${PERSONA_LIST.length} personas.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
