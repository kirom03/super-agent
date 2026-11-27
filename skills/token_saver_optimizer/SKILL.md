# Token Saver & Context Optimizer Skill

## Mission Objective
Optimize LLM context utilization, reduce API costs, eliminate redundant token consumption, and preserve critical conversation state while preventing context buffer overflow.

## Core Optimization Strategies
1. **Atomic Turn Sliding Window**:
   - Always preserve index 0 (Master System Prompt) and index 1 (Initial User Directive).
   - Group subsequent messages into complete atomic turns (`assistant` message with all paired `tool` response payloads).
   - Prune oldest non-essential intermediate turns when context exceeds configured window limit, avoiding orphan tool results that trigger API 400 errors.

2. **Tool Output Body Compression**:
   - Truncate repetitive verbose logs, large JSON payloads, or stack traces (> 1500 chars).
   - Extract only relevant keys, summary statistics, or head/tail lines rather than dumping 50KB data blobs.

3. **Prompt Deduplication & Anti-Fluff Enforcement**:
   - Strip conversational filler, boilerplate polite greetings, repetitive apologies, and self-referential commentary.
   - Replace long markdown descriptions with concise structured bullet points.

4. **Dynamic Model Routing & Tier Selection**:
   - Use high-speed, cost-efficient models (`ag/gemini-3.8-flash-low`, `free-combo`) for routine queries, summaries, and tool dispatching.
   - Escalate to reasoning/heavy models (`ag/claude-sonnet-4-6`, `ag/claude-opus-4-6-thinking`) exclusively for complex software architecture or critical security analysis.

5. **Local Caching of Static Knowledge**:
   - Reuse pre-indexed local facts and system metrics instead of making redundant internet search calls for already-resolved parameters.
