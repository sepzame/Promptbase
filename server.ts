import express, { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json());

// Initialize GoogleGenAI SDK according to skill requirements
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export interface PromptVariable {
  name: string;
  label: string;
  description?: string;
  defaultValue?: string;
  placeholder?: string;
}

export interface PromptItem {
  id: string;
  title: string;
  description: string;
  promptTemplate: string;
  category: string;
  tags: string[];
  author: string;
  platforms: string[];
  variables: PromptVariable[];
  upvotes: number;
  downvotes: number;
  testCount: number;
  createdAt: string;
}

function formatLabel(name: string): string {
  return name
    .replace(/[_-]/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

function extractVariables(template: string): PromptVariable[] {
  if (!template) return [];
  const found = new Map<string, PromptVariable>();
  const regex = /(?:\{\{|\<|\[)([a-zA-Z0-9_ -]{2,50})(?:\}\}|\>|\])/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    const rawKey = match[1].trim();
    if (!rawKey || /^[0-9]+$/.test(rawKey)) continue;

    const normalized = rawKey.replace(/\s+/g, '_').toLowerCase();
    if (!found.has(normalized)) {
      found.set(normalized, {
        name: rawKey,
        label: formatLabel(rawKey),
        placeholder: `Enter ${formatLabel(rawKey).toLowerCase()}...`,
        defaultValue: '',
      });
    }
  }
  return Array.from(found.values());
}

// Initial seed prompts library
let promptsDatabase: PromptItem[] = [
  {
    id: 'p-1',
    title: 'Senior Staff Code Review & Security Hardening',
    description: 'Thorough production-level review analyzing algorithmic complexity, subtle edge cases, OWASP vulnerabilities, and modern idiomatic patterns.',
    promptTemplate: `You are a Principal Software Engineer and Security Specialist reviewing this {{language}} implementation.

Code to inspect:
\`\`\`{{language}}
{{code_snippet}}
\`\`\`

Primary review goals: {{focus_areas}}
Production requirements: Zero runtime panics, sub-50ms latency tolerance, idiomatic error propagation.

Deliver your analysis in this structured format:
1. Executive Summary: Architecture & logic integrity evaluation
2. Security & Edge Case Audit: Concrete failure modes and mitigation
3. Refactored Implementation: Clean, idiomatic, fully commented code with zero placeholders
4. Performance & Big-O Benchmark analysis`,
    category: 'Coding',
    tags: ['refactoring', 'clean-code', 'security', 'performance'],
    author: 'Elena Vance (Staff SRE)',
    platforms: ['Gemini', 'Claude', 'ChatGPT'],
    variables: [
      { name: 'language', label: 'Language', defaultValue: 'TypeScript', placeholder: 'e.g. TypeScript, Python, Go, Rust' },
      { name: 'code_snippet', label: 'Code Snippet', defaultValue: `async function fetchUserData(userId: string) {\n  const res = await fetch('/api/user/' + userId);\n  const data = await res.json();\n  localStorage.setItem('user_' + userId, JSON.stringify(data));\n  return data;\n}`, placeholder: 'Paste code here...' },
      { name: 'focus_areas', label: 'Focus Areas', defaultValue: 'Error handling, input sanitization, caching strategy, TypeScript strictness', placeholder: 'Key objectives...' }
    ],
    upvotes: 342,
    downvotes: 11,
    testCount: 1890,
    createdAt: '2026-03-12T10:00:00Z',
  },
  {
    id: 'p-2',
    title: 'Cinematic Hyperrealistic Midjourney v6 Prompt Architect',
    description: 'Generates detailed camera specs, volumetric lighting, volumetric haze, atmospheric color grading, and aspect ratio tags for image generators.',
    promptTemplate: `Generate a high-detail Midjourney v6 prompt based on the following vision:

Subject: {{subject}}
Mood & Atmosphere: {{mood}}
Cinematography & Lens: {{camera_lens}}
Artistic Influences & Lighting: {{lighting_style}}

Output requirements:
- Single continuous command ready to copy into Midjourney
- Include specific camera gear (e.g. Hasselblad H6D-100c, Cooke Anamorphic /i Prime, 35mm film grain)
- Specify exact color grading, environmental particulate, volumetric lighting
- End with appropriate technical flags (--v 6.0 --ar {{aspect_ratio}} --style raw --q 2)`,
    category: 'Image Gen',
    tags: ['midjourney', 'cinematography', 'photorealism', 'lighting', 'visual-art'],
    author: 'Kaelen Vance',
    platforms: ['Midjourney', 'Gemini'],
    variables: [
      { name: 'subject', label: 'Subject', defaultValue: 'An elderly botanical archivist examining bioluminescent ferns in an abandoned Victorian glasshouse', placeholder: 'Describe main subject...' },
      { name: 'mood', label: 'Mood', defaultValue: 'Melancholic, serene, nostalgic golden twilight', placeholder: 'e.g. Cyberpunk gritty, ethereal dream' },
      { name: 'camera_lens', label: 'Camera Lens', defaultValue: 'Leica Summilux-M 35mm f/1.4, shallow depth of field, gentle bokeh', placeholder: 'e.g. Hasselblad 80mm, 50mm anamorphic' },
      { name: 'lighting_style', label: 'Lighting Style', defaultValue: 'Dappled golden hour rays piercing through dusty shattered stained glass, subtle motes of pollen', placeholder: 'e.g. Chiaroscuro, rim neon backlight' },
      { name: 'aspect_ratio', label: 'Aspect Ratio', defaultValue: '16:9', placeholder: 'e.g. 16:9, 4:5, 21:9' }
    ],
    upvotes: 289,
    downvotes: 8,
    testCount: 1420,
    createdAt: '2026-03-14T14:30:00Z',
  },
  {
    id: 'p-3',
    title: 'Eisenhower & Chronotype Energy-Aligned Day Planner',
    description: 'Transforms a chaotic brain-dump of tasks into an execution blueprint matching your biological peak energy windows and quadrant priorities.',
    promptTemplate: `You are an elite executive productivity strategist. Organize this disorganized list of tasks into an uncompromising high-leverage daily schedule.

Raw Commitments & Tasks:
{{raw_tasks}}

Constraints & Schedule:
- Available deep work hours: {{available_hours}}
- Peak cognitive energy window: {{peak_energy_window}}
- Energy dips / low friction slots: {{low_energy_window}}

Produce:
1. Quadrant Matrix:
   - Q1: Urgent & Important (Fire-fighting)
   - Q2: Non-Urgent & Important (Strategic compounders - MUST be scheduled during peak energy)
   - Q3: Delegate / Automate
   - Q4: Eliminate
2. Chronotype Time-Blocked Agenda: Hourly breakdown with realistic buffer intervals
3. Single "Lead Domino" Task: The 1 task that renders others easier or irrelevant`,
    category: 'Time Management',
    tags: ['productivity', 'eisenhower-matrix', 'time-blocking', 'focus', 'executive'],
    author: 'Devon Peak',
    platforms: ['Gemini', 'Claude', 'ChatGPT'],
    variables: [
      { name: 'raw_tasks', label: 'Raw Tasks', defaultValue: '- Finish Q3 budget deck\n- Reply to 47 unread client emails\n- Code review pull request #114\n- Call dental clinic for reschedule\n- Draft architecture RFC for database sharding\n- Weekly team 1:1 prep notes', placeholder: 'Paste your unorganized to-do list...' },
      { name: 'available_hours', label: 'Available Hours', defaultValue: '9:00 AM - 5:30 PM (with 45 min lunch)', placeholder: 'e.g. 8:00 AM - 4:00 PM' },
      { name: 'peak_energy_window', label: 'Peak Energy Window', defaultValue: '9:30 AM - 12:00 PM', placeholder: 'e.g. Mornings 9-11am' },
      { name: 'low_energy_window', label: 'Low Energy Window', defaultValue: '2:00 PM - 3:30 PM (Post-lunch slump)', placeholder: 'e.g. Mid-afternoon' }
    ],
    upvotes: 215,
    downvotes: 6,
    testCount: 980,
    createdAt: '2026-03-16T08:15:00Z',
  },
  {
    id: 'p-4',
    title: 'High-Response B2B Cold Outreach with Pain-Point Hook',
    description: 'Generates concise, non-salesy cold emails that reference verifiable company triggers, identify specific friction, and propose a low-friction dialogue.',
    promptTemplate: `Draft a 3-part cold outreach email sequence tailored to this target persona.

Prospect Persona:
- Title & Company: {{prospect_title_and_company}}
- Recent Company Event / Trigger: {{company_trigger}}
- Core Operational Bottleneck: {{operational_friction}}
- Our Distinct Capability: {{our_solution_differentiator}}

Rules:
- Keep email 1 under 95 words. Absolutely no generic openings like "I hope this email finds you well".
- Frame the problem from their perspective with zero marketing jargon.
- Soft call-to-action: low-friction interest question, NOT asking for a 30-minute demo.
- Provide Email 1 (The Trigger Hook), Email 2 (Case proof bump 3 days later), Email 3 (Polite break-up).`,
    category: 'Writing',
    tags: ['copywriting', 'sales', 'email', 'b2b', 'growth'],
    author: 'Maya Sterling',
    platforms: ['ChatGPT', 'Claude', 'Gemini'],
    variables: [
      { name: 'prospect_title_and_company', label: 'Prospect Title & Company', defaultValue: 'Head of Engineering at Series B Fintech Startup', placeholder: 'e.g. VP of Product at ScaleUp Corp' },
      { name: 'company_trigger', label: 'Company Trigger', defaultValue: 'Just expanded engineering team by 40 engineers and announced European expansion', placeholder: 'Recent news, hiring sprint, funding...' },
      { name: 'operational_friction', label: 'Operational Friction', defaultValue: 'CI/CD pipeline build times creeping over 45 minutes, stalling daily deployment velocity', placeholder: 'What pain keeps them awake?' },
      { name: 'our_solution_differentiator', label: 'Our Solution', defaultValue: 'Deterministic distributed caching engine cutting pipeline duration to under 4 minutes', placeholder: 'What is your core leverage?' }
    ],
    upvotes: 194,
    downvotes: 14,
    testCount: 840,
    createdAt: '2026-03-18T16:20:00Z',
  },
  {
    id: 'p-5',
    title: 'Production Outage Post-Mortem & Blameless RCA',
    description: 'Converts raw incident logs, Slack channel dumps, and metrics into a blameless post-mortem report with 5-Whys and preventive action items.',
    promptTemplate: `You are a Principal Site Reliability Engineer compiling an official blameless post-mortem for an outage.

Incident Details:
- Impacted Services: {{impacted_services}}
- Total Duration & User Impact: {{duration_and_impact}}
- Chronological Incident Notes:
{{incident_timeline}}

Generate the formal document containing:
1. Executive Summary (MTTD, MTTR, customer blast radius)
2. Detailed Root Cause Analysis (incorporate 5-Whys analysis digging beyond human error down to architectural resilience)
3. What Went Well vs Where We Got Lucky
4. Concrete Action Items categorized by P0 (Immediate preventer), P1 (Observability gaps), and P2 (Process enhancements) with explicit owners and timeline targets.`,
    category: 'System Design',
    tags: ['sre', 'devops', 'post-mortem', 'distributed-systems', 'reliability'],
    author: 'Dave O\'Connor',
    platforms: ['Claude', 'Gemini', 'ChatGPT', 'DeepSeek'],
    variables: [
      { name: 'impacted_services', label: 'Impacted Services', defaultValue: 'Auth-Gateway and Payment Processing Microservice', placeholder: 'Affected systems...' },
      { name: 'duration_and_impact', label: 'Duration & Impact', defaultValue: '42 minutes; 12.4% of checkout requests failed with HTTP 504', placeholder: 'Time down, revenue loss, user percentage...' },
      { name: 'incident_timeline', label: 'Incident Timeline', defaultValue: '14:02 UTC: DB connection pool exhausted after unexpected cache eviction storm\n14:08 UTC: Alert fired on P99 latency > 3500ms\n14:15 UTC: On-call restarted web pods; connection storm hammered read-replicas\n14:31 UTC: Rate-limiter circuit breaker manually engaged\n14:44 UTC: Normal traffic restored after warm cache pre-filled', placeholder: 'Paste raw Slack or incident log timestamps...' }
    ],
    upvotes: 178,
    downvotes: 4,
    testCount: 710,
    createdAt: '2026-03-19T11:45:00Z',
  },
  {
    id: 'p-6',
    title: 'Feynman Technique Deep-Dive Explainer',
    description: 'Explains complex multi-layered technical, mathematical, or scientific concepts using intuitive physical analogies, pinpointing jargon traps.',
    promptTemplate: `Act as Richard Feynman explaining {{concept}} to {{audience_level}}.

Domain context: {{domain_context}}

Structure your explanation:
1. The Core Intuition: Explain the fundamental problem this concept solves in 3 plain sentences without a single piece of jargon.
2. The Physical Analogy: Use an everyday real-world metaphor (e.g. water pipes, libraries, postal systems, crowded rooms) to mirror the exact mechanics.
3. Common Misconceptions: What do 90% of beginners get backwards?
4. Interactive Thought Experiment: Walk the reader through a scenario where they predict the outcome to prove genuine comprehension.`,
    category: 'Education',
    tags: ['feynman-technique', 'learning', 'mental-models', 'pedagogy'],
    author: 'Prof. Marcus Vance',
    platforms: ['Gemini', 'Claude', 'DeepSeek'],
    variables: [
      { name: 'concept', label: 'Concept', defaultValue: 'Zero-Knowledge Proofs (zk-SNARKs)', placeholder: 'Concept name...' },
      { name: 'audience_level', label: 'Audience Level', defaultValue: 'A smart high school student who knows basic algebra', placeholder: 'e.g. 10 year old, junior programmer, non-technical CEO' },
      { name: 'domain_context', label: 'Domain Context', defaultValue: 'Cryptographic privacy and decentralized verification', placeholder: 'Field or application...' }
    ],
    upvotes: 310,
    downvotes: 5,
    testCount: 1650,
    createdAt: '2026-03-20T09:10:00Z',
  },
  {
    id: 'p-7',
    title: 'Zero-Shot TypeScript Generic Utility Type Crafter',
    description: 'Builds complex, type-safe TypeScript conditional and mapped types with distributive behavior, deep keypaths, and infer extraction.',
    promptTemplate: `You are a TypeScript compiler expert. Craft a strict, type-level TypeScript utility type for the following requirement:

Desired Utility Type: {{utility_name}}
Input Data Structure / Shape:
\`\`\`ts
{{input_interface}}
\`\`\`

Expected Output Behavior:
{{expected_behavior}}

Constraints:
- Strictly compile-time with no runtime footprint
- Handle optional fields, readonly properties, and deeply nested objects
- Include comprehensive negative and positive test assertions using \`type Assert<T extends true> = T;\``,
    category: 'Coding',
    tags: ['typescript', 'generics', 'type-level', 'developer-tools'],
    author: 'Kenji Takahashi',
    platforms: ['Gemini', 'Claude', 'ChatGPT'],
    variables: [
      { name: 'utility_name', label: 'Utility Name', defaultValue: 'DeepFlattenKeys<T>', placeholder: 'e.g. DeepPartial<T>, StrictOmit<T, K>' },
      { name: 'input_interface', label: 'Input Interface', defaultValue: `interface UserProfile {\n  user: {\n    id: string;\n    settings: {\n      theme: 'dark' | 'light';\n      notifications: boolean;\n    };\n  };\n  active: boolean;\n}`, placeholder: 'Sample interface...' },
      { name: 'expected_behavior', label: 'Expected Behavior', defaultValue: 'Should produce union of dot-separated string paths: "user" | "user.id" | "user.settings" | "user.settings.theme" | "user.settings.notifications" | "active"', placeholder: 'Describe desired output...' }
    ],
    upvotes: 245,
    downvotes: 7,
    testCount: 1120,
    createdAt: '2026-03-21T18:00:00Z',
  },
  {
    id: 'p-8',
    title: 'SaaS Product Positioning & Competitor Tear-down',
    description: 'Deconstructs competing products to pinpoint undefended market wedges, category creation angles, and counter-positioning hooks.',
    promptTemplate: `You are a Principal Product Marketing Strategist. Analyze positioning against legacy competitors.

Our Product: {{our_product_description}}
Incumbent / Rival Competitors: {{incumbent_competitors}}
Target Buyer ICP: {{ideal_customer_profile}}

Deliver an actionable counter-positioning teardown:
1. Competitor Flaw Mapping: What structural weakness does the competitor have that they CANNOT fix without destroying their own business model?
2. The Wedge Narrative: 2-sentence positioning anchor defining our category.
3. "Anti-Feature" Manifesto: 3 things we proudly refuse to build that incumbents clutter their UI with.
4. Landing Page Hero Copy: 1 Headline, 1 Subhead, and 1 Value Hook.`,
    category: 'Marketing',
    tags: ['product-marketing', 'positioning', 'saas', 'strategy'],
    author: 'Chloe Dupont',
    platforms: ['Gemini', 'Claude', 'ChatGPT'],
    variables: [
      { name: 'our_product_description', label: 'Our Product', defaultValue: 'A zero-setup, local-first internal database tool that connects directly to Postgres without shipping data to third-party clouds', placeholder: 'What do you offer?' },
      { name: 'incumbent_competitors', label: 'Incumbent Competitors', defaultValue: 'Retool and Airtable', placeholder: 'Who are you competing against?' },
      { name: 'ideal_customer_profile', label: 'Target ICP', defaultValue: 'Security-conscious FinTech & HealthTech engineering leads who fail SOC2 audits on SaaS vendor access', placeholder: 'Who is writing the check?' }
    ],
    upvotes: 167,
    downvotes: 9,
    testCount: 620,
    createdAt: '2026-03-22T13:40:00Z',
  },
];

// In-memory / file persistence helper
const PERSIST_FILE = path.join(__dirname, 'prompts_data.json');
try {
  if (fs.existsSync(PERSIST_FILE)) {
    const saved = JSON.parse(fs.readFileSync(PERSIST_FILE, 'utf-8'));
    if (Array.isArray(saved) && saved.length > 0) {
      promptsDatabase = saved;
    }
  }
} catch (e) {
  console.warn('Could not read existing prompts file, using defaults');
}

function saveDatabase() {
  try {
    fs.writeFileSync(PERSIST_FILE, JSON.stringify(promptsDatabase, null, 2));
  } catch (e) {
    console.error('Failed to persist prompts to disk:', e);
  }
}

// GET /api/prompts
app.get('/api/prompts', (req: Request, res: Response) => {
  const { search, category, platform, tag, sort } = req.query;

  let results = [...promptsDatabase];

  if (category && typeof category === 'string' && category !== 'All') {
    results = results.filter(
      (p) => p.category.toLowerCase() === category.toLowerCase()
    );
  }

  if (platform && typeof platform === 'string' && platform !== 'All') {
    results = results.filter((p) =>
      p.platforms.some((pl) => pl.toLowerCase() === platform.toLowerCase())
    );
  }

  if (tag && typeof tag === 'string') {
    results = results.filter((p) =>
      p.tags.some((t) => t.toLowerCase() === tag.toLowerCase())
    );
  }

  if (search && typeof search === 'string' && search.trim() !== '') {
    const q = search.toLowerCase().trim();
    results = results.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q) ||
        p.promptTemplate.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  // Sorting
  const sortOption = (sort as string) || 'trending';
  if (sortOption === 'trending') {
    // Trending = combination of high upvotes, high test runs, and recency
    results.sort((a, b) => {
      const scoreA = (a.upvotes - a.downvotes * 1.5) + a.testCount * 0.1;
      const scoreB = (b.upvotes - b.downvotes * 1.5) + b.testCount * 0.1;
      return scoreB - scoreA;
    });
  } else if (sortOption === 'top_rated') {
    results.sort((a, b) => {
      const netA = a.upvotes - a.downvotes;
      const netB = b.upvotes - b.downvotes;
      return netB - netA;
    });
  } else if (sortOption === 'newest') {
    results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } else if (sortOption === 'most_useful') {
    results.sort((a, b) => {
      const totalA = a.upvotes + a.downvotes;
      const ratioA = totalA > 0 ? a.upvotes / totalA : 0;
      const totalB = b.upvotes + b.downvotes;
      const ratioB = totalB > 0 ? b.upvotes / totalB : 0;
      return ratioB - ratioA;
    });
  }

  res.json({
    prompts: results,
    total: results.length,
  });
});

// POST /api/prompts
app.post('/api/prompts', (req: Request, res: Response) => {
  const {
    title,
    description,
    promptTemplate,
    category,
    tags,
    author,
    platforms,
    variables: customVars,
  } = req.body;

  if (!title || !description || !promptTemplate) {
    res.status(400).json({ error: 'Title, description, and prompt text are required.' });
    return;
  }

  const detectedVars = extractVariables(promptTemplate);
  // Merge custom variable descriptions or default values if provided
  const mergedVars: PromptVariable[] = detectedVars.map((v) => {
    const existing = (customVars as PromptVariable[])?.find(
      (cv) => cv.name.toLowerCase() === v.name.toLowerCase()
    );
    return existing ? { ...v, ...existing } : v;
  });

  const cleanedTags = Array.isArray(tags)
    ? tags.map((t: string) => t.trim().toLowerCase().replace(/^[#\s]+/, '')).filter(Boolean)
    : [];

  const newPrompt: PromptItem = {
    id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: title.trim(),
    description: description.trim(),
    promptTemplate: promptTemplate.trim(),
    category: category || 'Coding',
    tags: cleanedTags.length > 0 ? cleanedTags : ['community', category.toLowerCase()],
    author: author?.trim() || 'Anonymous Contributor',
    platforms: Array.isArray(platforms) && platforms.length > 0 ? platforms : ['Gemini', 'ChatGPT', 'Claude'],
    variables: mergedVars,
    upvotes: 1, // Author's automatic first upvote
    downvotes: 0,
    testCount: 0,
    createdAt: new Date().toISOString(),
  };

  promptsDatabase.unshift(newPrompt);
  saveDatabase();

  res.status(201).json({ prompt: newPrompt });
});

// POST /api/prompts/:id/vote
app.post('/api/prompts/:id/vote', (req: Request, res: Response) => {
  const { id } = req.params;
  const { delta } = req.body; // +1 for thumbs up (useful), -1 for thumbs down (not useful)

  const prompt = promptsDatabase.find((p) => p.id === id);
  if (!prompt) {
    res.status(404).json({ error: 'Prompt not found' });
    return;
  }

  if (delta === 1) {
    prompt.upvotes += 1;
  } else if (delta === -1) {
    prompt.downvotes += 1;
  } else {
    res.status(400).json({ error: 'Invalid delta. Must be 1 or -1.' });
    return;
  }

  saveDatabase();
  res.json({
    id: prompt.id,
    upvotes: prompt.upvotes,
    downvotes: prompt.downvotes,
  });
});

// POST /api/generate
// Test prompt instantly with LLM using server-side Gemini SDK
app.post('/api/generate', async (req: Request, res: Response) => {
  const { prompt, model, systemInstruction, platformPersona, temperature } = req.body;

  if (!prompt || typeof prompt !== 'string') {
    res.status(400).json({ error: 'Prompt text is required' });
    return;
  }

  const startTime = Date.now();

  try {
    // Determine system instructions based on target platform persona or explicit instructions
    let sysInstruction = systemInstruction || 'You are an exceptionally skilled, insightful AI assistant.';

    if (platformPersona) {
      if (platformPersona.toLowerCase().includes('midjourney')) {
        sysInstruction = `You are Midjourney v6 Prompt Synthesizer. The user has provided an image prompt or variables. Refine and structure the complete, evocative prompt using optimal Midjourney syntax, camera settings, lighting cues, and aspect ratios. Then provide a brief breakdown of why each descriptor enhances image coherence.`;
      } else if (platformPersona.toLowerCase().includes('claude')) {
        sysInstruction = `You are an AI assistant emulating Claude 3.7 Sonnet: highly articulate, step-by-step rigorous, candid, and deeply analytical. Format code cleanly and provide reasoned explanations.`;
      } else if (platformPersona.toLowerCase().includes('chatgpt') || platformPersona.toLowerCase().includes('gpt-4o')) {
        sysInstruction = `You are an AI assistant emulating GPT-4o: direct, crisp, structured with markdown tables and bullet points where helpful, highly action-oriented.`;
      } else if (platformPersona.toLowerCase().includes('deepseek')) {
        sysInstruction = `You are an AI assistant emulating DeepSeek R1: thorough reasoning, thoughtful mathematical or logical breakdowns, and unambiguous clarity.`;
      }
    }

    // Attempt generation with retry for temporary 503 upstream congestion
    let successfulResponse: any = null;
    let modelUsedName = 'gemini-3.8-flash';
    let lastErrorMessage = '';

    const modelsToTry = ['gemini-3.8-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];

    for (const modelName of modelsToTry) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              systemInstruction: sysInstruction,
              temperature: typeof temperature === 'number' ? temperature : 0.7,
            },
          });
          if (response && response.text) {
            successfulResponse = response;
            modelUsedName = modelName;
            break;
          }
        } catch (err: any) {
          lastErrorMessage = err?.message || String(err);
          // Wait briefly before retry if 503
          if (attempt === 0 && lastErrorMessage.includes('503')) {
            await new Promise((r) => setTimeout(r, 400));
          }
        }
      }
      if (successfulResponse) break;
    }

    if (!successfulResponse) {
      // Provide a clean user-friendly response if all upstream models are currently congested
      const durationMs = Date.now() - startTime;
      res.status(503).json({
        error: 'The AI model service is currently experiencing high demand. Please wait a few seconds and try clicking "Run Prompt" again.',
        durationMs,
      });
      return;
    }

    const durationMs = Date.now() - startTime;
    const textOutput = successfulResponse.text || 'No response text returned.';
    const estimatedTokens = Math.round((prompt.length + textOutput.length) / 4);

    res.json({
      result: textOutput,
      durationMs,
      tokensEstimate: estimatedTokens,
      modelUsed: platformPersona ? `${modelUsedName} (${platformPersona})` : modelUsedName,
    });
  } catch (error: any) {
    console.error('Gemini generateContent error:', error);
    res.status(500).json({
      error: error?.message || 'Failed to generate response from Gemini API.',
      durationMs: Date.now() - startTime,
    });
  }
});

// Vite middleware in dev, static files in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist/index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PromptLoom server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
