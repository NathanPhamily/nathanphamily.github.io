// A Pokémon's real Pokédex entry, from PokeAPI (newest English one), kept for the visit.
// It never fails: offline or slow, it gives a fallback line instead
const FALLBACK = "Its Pokédex entry is out of reach right now.";
const kept = new Map();

export function dexEntry(id) {
  if (!kept.has(id)) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 4000);
    kept.set(id, fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}/`, { signal: stop.signal })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((d) => {
        const en = d.flavor_text_entries.filter((e) => e.language.name === "en").pop();
        if (!en) throw new Error("no entry");
        return en.flavor_text.replace(/­\s*/g, "").replace(/[\f\n\r\s]+/g, " ").trim();
      })
      .catch(() => { kept.delete(id); return FALLBACK; })
      .finally(() => clearTimeout(timer)));
  }
  return kept.get(id);
}
