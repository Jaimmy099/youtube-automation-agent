const { Logger } = require('./logger');
const { ProfitEngine } = require('./profit-engine');
const { NICHE_CATALOG, DISCLAIMERS, getNiche } = require('./monetization-knowledge');

const ROOTS = {
  personal_finance: ['Coin', 'Ledger', 'Penny', 'Budget', 'Vault', 'Wallet', 'Thrift', 'Mint', 'Nest', 'Cent'],
  investing: ['Ticker', 'Yield', 'Compound', 'Asset', 'Equity', 'Dividend', 'Index', 'Capital', 'Bull', 'Stake'],
  business: ['Venture', 'Founder', 'Hustle', 'Margin', 'Pitch', 'Profit', 'Scale', 'Market', 'Launch', 'Deal'],
  software_tutorials: ['Pixel', 'Macro', 'Script', 'Stack', 'Shortcut', 'Click', 'Syntax', 'Cell', 'Workflow', 'Code'],
  ai_tools: ['Neural', 'Prompt', 'Synth', 'Cortex', 'Vector', 'Logic', 'Circuit', 'Byte', 'Tensor', 'Robo'],
  real_estate: ['Brick', 'Keystone', 'Estate', 'Gable', 'Deed', 'Porch', 'Mortar', 'Acre', 'Lot', 'Home'],
  insurance_legal: ['Clause', 'Verdict', 'Shield', 'Fine Print', 'Docket', 'Policy', 'Statute', 'Claim', 'Counsel', 'Rights'],
  home_diy: ['Toolbox', 'Plank', 'Hammer', 'Workshop', 'Fixit', 'Bench', 'Rivet', 'Grain', 'Level', 'Craft'],
  health_fitness: ['Pulse', 'Vital', 'Stride', 'Core', 'Fuel', 'Rep', 'Thrive', 'Kinetic', 'Vigor', 'Motion'],
  tech_reviews: ['Gadget', 'Spec', 'Circuit', 'Byte', 'Pixel', 'Signal', 'Chip', 'Volt', 'Lens', 'Hertz'],
  automotive: ['Torque', 'Piston', 'Gear', 'Throttle', 'Axle', 'Drift', 'Chassis', 'Redline', 'Motor', 'Turbo'],
  education: ['Chalk', 'Scholar', 'Lesson', 'Study', 'Mentor', 'Quill', 'Syllabus', 'Campus', 'Notion', 'Primer'],
  psychology: ['Mind', 'Habit', 'Focus', 'Cortex', 'Insight', 'Neuron', 'Mindset', 'Psyche', 'Shift', 'Clarity'],
  science_space: ['Quark', 'Orbit', 'Cosmos', 'Nova', 'Atom', 'Photon', 'Nebula', 'Helix', 'Comet', 'Proton'],
  history: ['Relic', 'Chronicle', 'Archive', 'Empire', 'Epoch', 'Saga', 'Codex', 'Legacy', 'Ruins', 'Annals'],
  travel: ['Compass', 'Passport', 'Nomad', 'Atlas', 'Voyage', 'Wander', 'Route', 'Globe', 'Trail', 'Horizon'],
  cooking: ['Skillet', 'Spoon', 'Pantry', 'Simmer', 'Whisk', 'Crumb', 'Saffron', 'Ladle', 'Zest', 'Oven'],
  entertainment_facts: ['Curio', 'Oddity', 'Riddle', 'Enigma', 'Trivia', 'Wonder', 'Fact', 'Quirk', 'Mystery', 'Spark'],
  news_commentary: ['Brief', 'Context', 'Signal', 'Dispatch', 'Bulletin', 'Lens', 'Ledger', 'Wire', 'Angle', 'Pulse'],
  true_crime: ['Case', 'Alibi', 'Evidence', 'Motive', 'Cipher', 'Dossier', 'Clue', 'Verdict', 'Shadow', 'Witness'],
  pets_animals: ['Paw', 'Whisker', 'Tail', 'Fur', 'Burrow', 'Den', 'Critter', 'Hoof', 'Feather', 'Snout'],
  gaming: ['Pixel', 'Respawn', 'Quest', 'Combo', 'Loot', 'Boss', 'Arcade', 'Joystick', 'Level', 'Glitch'],
  kids: ['Sprout', 'Doodle', 'Giggle', 'Bubble', 'Puddle', 'Tumble', 'Kite', 'Pebble', 'Button', 'Sunny']
};
const PARTNERS = ['Compass', 'Lab', 'Atlas', 'Theory', 'Playbook', 'Blueprint', 'Decoded', 'Unpacked', 'Mechanics', 'Logic', 'Matters', 'Minute', 'Shift', 'Signal', 'Forge', 'Pilot', 'Lens', 'Craft', 'Quest', 'Method', 'Notes', 'Path'];
const SUFFIXES = ['ly', 'ify', 'io', 'wise', 'ology', 'ster'];
const GENERIC_WORDS = new Set(['tv', 'official', 'channel', 'hub', 'world', 'daily', 'best', 'top', 'videos', 'media', 'studio', 'studios', 'zone', 'central', 'online']);
const PROTECTED_TERMS = ['youtube', 'google', 'netflix', 'disney', 'marvel', 'pixar', 'nintendo', 'apple', 'iphone', 'tesla', 'nike', 'adidas', 'chatgpt', 'openai', 'microsoft', 'amazon', 'tiktok', 'instagram', 'facebook', 'meta', 'spotify', 'nasa', 'bbc', 'cnn', 'forbes', 'pokemon', 'lego', 'mrbeast', 'vevo'];

const LAUNCH_CONSTRAINTS = 'Every video must stay fully monetizable: original and never template-made, advertiser-friendly language, honest titles and thumbnails, no reused footage without rights, disclaimers on finance/health/legal topics, disclosed AI use and affiliate links, no AI avatar hosts on sensitive topics. Prefer topics advertisers pay well for and long-form lengths of 8+ minutes.';

function clamp(value, min = 0, max = 100) {
  return Math.min(max, Math.max(min, Number(value) || 0));
}

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function levenshtein(a, b) {
  const s = String(a);
  const t = String(b);
  const dp = Array.from({ length: s.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= t.length; j++) dp[0][j] = j;
  for (let i = 1; i <= s.length; i++) {
    for (let j = 1; j <= t.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1));
    }
  }
  return dp[s.length][t.length];
}

function compact(value) {
  return String(value || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
}

function nameSimilarity(a, b) {
  const x = compact(a);
  const y = compact(b);
  if (!x || !y) return 0;
  return 1 - levenshtein(x, y) / Math.max(x.length, y.length);
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * One-time channel launch: research the most profitable niche, invent a
 * catchy channel name, check YouTube that nobody already uses it, and turn
 * the result into the channel profile and strategy that drive every later
 * video. YouTube's API cannot create channels, so the owner creates the
 * channel in YouTube Studio with the name and launch kit this produces.
 */
class ChannelLaunchService {
  constructor(db, credentials = null, options = {}) {
    this.db = db;
    this.credentials = credentials;
    this.logger = options.logger || new Logger('ChannelLaunch');
    this.youtubeClientOverride = options.youtubeClient || null;
    this.aiTextService = options.aiTextService || null;
    this.profit = options.profitEngine || new ProfitEngine(db, { logger: this.logger });
    this.maxLiveNiches = Number(options.maxLiveNiches || 6);
    this.maxNameChecks = Number(options.maxNameChecks || 10);
  }

  getYouTubeClient() {
    if (this.youtubeClientOverride) return this.youtubeClientOverride;
    try {
      return this.credentials?.getYouTubeClient ? this.credentials.getYouTubeClient() : null;
    } catch (_error) {
      return null;
    }
  }

  aiAvailable() {
    return Boolean(this.aiTextService?.isAvailable && this.aiTextService.isAvailable());
  }

  async getStatus() {
    const latest = await this.db.getLatestChannelLaunch();
    const completed = await this.db.getSetting('channel_launch_completed') === 'true';
    return { completed, launch: latest, profile: completed ? await this.db.getLaunchProfile() : null };
  }

  // ---------------------------------------------------------------- niches

  interestFit(niche, interests = []) {
    if (!interests.length) return 50;
    const text = `${niche.name} ${niche.keywords.join(' ')} ${niche.pillars.join(' ')}`.toLowerCase();
    let hits = 0;
    for (const interest of interests) {
      const words = String(interest).toLowerCase().split(/[^a-z0-9]+/).filter(word => word.length > 2);
      if (words.some(word => text.includes(word))) hits++;
    }
    return Math.round(clamp(20 + (hits / interests.length) * 80));
  }

  async liveNicheSignals(niche, region) {
    const youtube = this.getYouTubeClient();
    if (!youtube) return null;
    const query = niche.keywords.slice(0, 2).join(' ');
    const publishedAfter = new Date(Date.now() - 180 * 86400000).toISOString();
    const search = await youtube.search.list({
      part: 'snippet', q: query, type: 'video', order: 'viewCount', maxResults: 25,
      publishedAfter, regionCode: region || process.env.YOUTUBE_REGION || 'US', relevanceLanguage: 'en'
    });
    const ids = (search.data?.items || []).map(item => item.id?.videoId).filter(Boolean);
    if (!ids.length) return { query, sampledVideos: 0 };
    const details = await youtube.videos.list({ part: 'statistics,snippet', id: ids.join(',') });
    const items = details.data?.items || [];
    const views = items.map(item => Number(item.statistics?.viewCount || 0));
    const channels = new Set(items.map(item => item.snippet?.channelId).filter(Boolean));
    const medianViews = median(views);
    // Demand: log-scaled median views of the top recent videos (10k -> ~40, 1M -> ~80).
    const demand = medianViews ? Math.round(clamp(Math.log10(medianViews) * 20 - 40)) : null;
    // Opportunity rises when the top results come from many different channels
    // (no single dominant creator) and are not all enormous.
    const spread = items.length ? channels.size / items.length : null;
    return {
      query,
      sampledVideos: items.length,
      medianViews,
      distinctChannels: channels.size,
      totalResults: search.data?.pageInfo?.totalResults ?? null,
      demandScore: demand,
      openness: spread === null ? null : Math.round(clamp(spread * 100)),
      evidence: items.slice(0, 5).map(item => ({
        url: `https://www.youtube.com/watch?v=${item.id}`,
        title: item.snippet?.title,
        publisher: item.snippet?.channelTitle,
        views: Number(item.statistics?.viewCount || 0)
      }))
    };
  }

  async analyzeNiches(options = {}) {
    const interests = (options.interests || []).map(String).filter(Boolean).slice(0, 10);
    const avoid = new Set((options.avoidNiches || []).map(String));
    const facelessOnly = options.facelessOnly !== false;
    const economics = await this.profit.channelEconomics();
    const channelStrategy = options.monthlyBudget
      ? { monthly_budget: Number(options.monthlyBudget), cadence_per_week: Number(options.cadencePerWeek || 2) }
      : null;
    const sources = ['Built-in niche monetization benchmarks'];
    const missingSignals = [];

    let ranked = NICHE_CATALOG
      .filter(niche => !avoid.has(niche.id))
      .filter(niche => !niche.madeForKids || interests.some(i => /kid|child/i.test(i)))
      .map(niche => {
        const estimate = this.profit.estimateTopic(niche.name, { nicheId: niche.id, economics, channelStrategy, length: 'medium' });
        const interest = this.interestFit(niche, interests);
        const automation = facelessOnly ? niche.automationFit : Math.max(niche.automationFit, 70);
        const policySafety = clamp(niche.adFriendliness - (niche.inauthenticRisk === 'high' ? 20 : 0));
        return { niche, estimate, interest, automation, policySafety };
      });

    const baseScore = item => 0.45 * item.estimate.profitScore + 0.2 * item.interest + 0.15 * item.automation + 0.2 * item.policySafety;
    ranked.sort((a, b) => baseScore(b) - baseScore(a));

    const youtube = options.liveResearch === false ? null : this.getYouTubeClient();
    if (youtube) {
      sources.push('Live YouTube search (top videos from the last 180 days)');
      for (const item of ranked.slice(0, this.maxLiveNiches)) {
        try {
          item.live = await this.liveNicheSignals(item.niche, options.region);
        } catch (error) {
          item.live = { error: error.message };
        }
      }
    } else {
      missingSignals.push('live_youtube_demand');
    }

    ranked = ranked.map(item => {
      const live = item.live && !item.live.error ? item.live : null;
      const liveScore = live && live.demandScore !== null && live.openness !== null
        ? Math.round(0.6 * live.demandScore + 0.4 * live.openness)
        : null;
      const opportunityScore = Math.round(liveScore === null
        ? baseScore(item)
        : 0.85 * baseScore(item) + 0.15 * liveScore);
      return {
        id: item.niche.id,
        name: item.niche.name,
        opportunityScore,
        scores: {
          profit: item.estimate.profitScore,
          interestFit: item.interest,
          automationFit: item.automation,
          policySafety: item.policySafety,
          liveDemand: live?.demandScore ?? null,
          openness: live?.openness ?? null
        },
        rpm: item.estimate.rpm,
        expectedRevenuePerVideo: item.estimate.expectedRevenue,
        affiliatePotential: item.niche.affiliatePotential,
        needsDisclaimer: Boolean(item.niche.disclaimer),
        pillars: item.niche.pillars,
        monetizationNotes: item.niche.monetizationNotes,
        live: live || (item.live?.error ? { error: item.live.error } : null),
        missingSignals: live ? [] : ['live_youtube_demand']
      };
    }).sort((a, b) => b.opportunityScore - a.opportunityScore);

    const top = ranked.slice(0, Math.max(3, Math.min(12, Number(options.limit || 8))));
    if (this.aiAvailable()) {
      const refined = await this.refineSubNiches(top.slice(0, 3), interests).catch(error => {
        this.logger.warn(`Sub-niche refinement skipped: ${error.message}`);
        return null;
      });
      if (refined) {
        sources.push(`AI sub-niche refinement (${this.aiTextService.providerName})`);
        for (const item of top) {
          const match = refined.find(entry => entry.nicheId === item.id);
          if (match) item.subNiche = match;
        }
      }
    }

    return { analyzedAt: new Date().toISOString(), sources, missingSignals, interests, facelessOnly, niches: top };
  }

  async refineSubNiches(niches, interests) {
    const prompt = `You are a YouTube channel strategist focused on profitable, monetizable channels.
For each niche below, propose ONE specific sub-niche that a new faceless channel could own: narrow enough to stand out, broad enough for 100+ videos, advertiser-friendly, and not template-style content.
Return only a JSON array: [{"nicheId":"exact id","subNiche":"short name","audience":"specific audience","valueProposition":"one sentence","pillars":["4 content pillars"],"whyProfitable":"one sentence"}]
Owner interests: ${interests.join(', ') || 'none given'}
Niches: ${JSON.stringify(niches.map(n => ({ nicheId: n.id, name: n.name, pillars: n.pillars })))}
Do not invent statistics.`;
    const response = await this.aiTextService.generateText(prompt, { maxTokens: 1500, temperature: 0.7 });
    const parsed = this.parseJson(response);
    const list = Array.isArray(parsed) ? parsed : [];
    return list
      .filter(entry => entry && niches.some(n => n.id === entry.nicheId) && entry.subNiche)
      .map(entry => ({
        nicheId: entry.nicheId,
        subNiche: String(entry.subNiche).slice(0, 120),
        audience: String(entry.audience || '').slice(0, 300),
        valueProposition: String(entry.valueProposition || '').slice(0, 400),
        pillars: (Array.isArray(entry.pillars) ? entry.pillars : []).map(p => String(p).slice(0, 100)).filter(Boolean).slice(0, 6),
        whyProfitable: String(entry.whyProfitable || '').slice(0, 400)
      }));
  }

  // ----------------------------------------------------------------- names

  toHandle(name) {
    return compact(name).slice(0, 30);
  }

  scoreName(name, nicheId = null) {
    const clean = String(name || '').trim().replace(/\s+/g, ' ');
    const reasons = [];
    const lower = clean.toLowerCase();
    const handle = this.toHandle(clean);
    const protectedHit = PROTECTED_TERMS.find(term => compact(lower).includes(term));
    if (!clean || handle.length < 3) return { name: clean, handle, score: 0, valid: false, reasons: ['Too short for a YouTube handle'] };
    if (protectedHit) return { name: clean, handle, score: 0, valid: false, reasons: [`Contains the brand "${protectedHit}" (trademark and impersonation risk)`] };
    if (/[^A-Za-z0-9 '&.-]/.test(clean)) return { name: clean, handle, score: 0, valid: false, reasons: ['Uses characters that do not work well in a channel name or handle'] };

    let score = 0;
    const letters = clean.replace(/[^A-Za-z]/g, '');
    const words = clean.split(' ').filter(Boolean);
    if (letters.length >= 5 && letters.length <= 14) { score += 25; reasons.push('Short and easy to remember'); } else if (letters.length <= 20) score += 15; else score += 5;
    if (words.length <= 2) score += 15; else if (words.length === 3) score += 8;
    const vowels = (letters.match(/[aeiouy]/gi) || []).length / Math.max(1, letters.length);
    const clusters = /[bcdfghjklmnpqrstvwxz]{4,}/i.test(letters);
    if (vowels >= 0.28 && vowels <= 0.6 && !clusters) { score += 15; reasons.push('Easy to say out loud'); }
    const capitals = words.length > 1 ? words.map(w => w[0].toLowerCase()) : (clean.match(/[A-Z]/g) || []).map(c => c.toLowerCase());
    if (capitals.length > 1 && new Set(capitals).size === 1) { score += 10; reasons.push('Alliteration makes it catchy'); }
    const roots = (ROOTS[nicheId] || []).map(r => compact(r));
    const relevant = roots.some(root => compact(lower).includes(root)) ||
      (getNiche(nicheId)?.keywords || []).some(keyword => compact(lower).includes(compact(keyword)));
    if (relevant) { score += 15; reasons.push('Signals the niche'); }
    if (!/[0-9]/.test(clean)) score += 10;
    const generic = words.filter(word => GENERIC_WORDS.has(word.toLowerCase()));
    if (generic.length) { score -= 10 * generic.length; reasons.push(`Generic word${generic.length > 1 ? 's' : ''}: ${generic.join(', ')}`); }
    if (handle.length > 20) score -= 5;
    // Small tie-breakers: coined single words and shorter handles are easier to own.
    if (words.length === 1) score += 3;
    score -= Math.max(0, handle.length - 10) * 0.5;
    return { name: clean, handle, score: Math.round(clamp(score)), valid: true, reasons };
  }

  generateTemplateNames(nicheId, count = 24) {
    const roots = shuffle(ROOTS[nicheId] || ROOTS.entertainment_facts);
    const partners = shuffle(PARTNERS);
    const names = new Set();
    for (const root of roots) {
      const single = root.replace(/\s+/g, '');
      const alliterative = partners.find(p => p[0] === single[0] && p !== single);
      if (alliterative) names.add(`${single} ${alliterative}`);
      names.add(`${single}${partners[names.size % partners.length]}`);
      const suffix = SUFFIXES[names.size % SUFFIXES.length];
      const stem = /[aeiou]$/i.test(single) && suffix.match(/^[aeiou]/i) ? single.slice(0, -1) : single;
      names.add(`${stem}${suffix}`);
      names.add(`The ${single} ${partners[(names.size + 3) % partners.length]}`);
      if (names.size >= count) break;
    }
    return [...names].slice(0, count);
  }

  async generateAINames(niche, context = {}) {
    if (!this.aiAvailable()) return [];
    const prompt = `Invent 20 original, catchy, brandable YouTube channel names.
Niche: ${niche.name}${context.subNiche ? `; sub-niche: ${context.subNiche}` : ''}
Audience: ${context.audience || 'general'}
Rules: 1-3 words, easy to spell and say, works as a @handle (letters and numbers only once spaces are removed), no real brands or trademarks, no famous people's names, no generic words like "TV", "Official", "Hub", or "Channel", no numbers. Mix styles: invented words, alliteration, two-word compounds.
Return only a JSON array of strings.`;
    try {
      const parsed = this.parseJson(await this.aiTextService.generateText(prompt, { maxTokens: 800, temperature: 0.95 }));
      return (Array.isArray(parsed) ? parsed : []).map(item => String(typeof item === 'object' ? item.name : item).trim()).filter(Boolean).slice(0, 30);
    } catch (error) {
      this.logger.warn(`AI name generation failed; using the built-in generator: ${error.message}`);
      return [];
    }
  }

  /**
   * Check YouTube for an existing channel with the same handle or a matching
   * name. "available" means no match was found on YouTube; it is not a
   * trademark clearance.
   */
  async checkNameAvailability(name) {
    const handle = this.toHandle(name);
    const youtube = this.getYouTubeClient();
    if (!youtube) {
      return { name, handle, status: 'unverified', reason: 'Connect YouTube (npm run walkthrough) so names can be checked against existing channels.' };
    }
    try {
      const byHandle = await youtube.channels.list({ part: 'id,snippet', forHandle: `@${handle}` });
      const owner = byHandle.data?.items?.[0];
      if (owner) {
        return { name, handle, status: 'taken', reason: `@${handle} already belongs to "${owner.snippet?.title || owner.id}"`, matches: [{ title: owner.snippet?.title, channelId: owner.id }] };
      }
      const search = await youtube.search.list({ part: 'snippet', q: name, type: 'channel', maxResults: 10 });
      const matches = (search.data?.items || []).map(item => ({
        title: item.snippet?.channelTitle || item.snippet?.title,
        channelId: item.id?.channelId || item.snippet?.channelId,
        similarity: Number(nameSimilarity(name, item.snippet?.channelTitle || item.snippet?.title).toFixed(2))
      })).sort((a, b) => b.similarity - a.similarity);
      const exact = matches.find(match => match.similarity >= 0.999);
      if (exact) return { name, handle, status: 'taken', reason: `A channel named "${exact.title}" already exists`, matches: matches.slice(0, 3) };
      const close = matches.find(match => match.similarity >= 0.8);
      if (close) return { name, handle, status: 'similar_exists', reason: `Too close to the existing channel "${close.title}"`, matches: matches.slice(0, 3) };
      return { name, handle, status: 'available', reason: `No channel uses @${handle} or a similar name on YouTube`, matches: matches.slice(0, 3) };
    } catch (error) {
      return { name, handle, status: 'unverified', reason: `YouTube check failed: ${error.message}` };
    }
  }

  async suggestNames(options = {}) {
    const niche = getNiche(options.nicheId);
    if (!niche) {
      const error = new Error('Choose a valid niche before generating names');
      error.status = 400;
      throw error;
    }
    const ai = await this.generateAINames(niche, options);
    const pool = [...new Set([...ai, ...this.generateTemplateNames(niche.id, 30), ...(options.extraNames || [])])];
    const byHandle = new Map();
    for (const candidate of pool) {
      const scored = this.scoreName(candidate, niche.id);
      if (!scored.valid) continue;
      const existing = byHandle.get(scored.handle);
      if (!existing || existing.score < scored.score) byHandle.set(scored.handle, { ...scored, source: ai.includes(candidate) ? 'ai' : 'generator' });
    }
    const ranked = [...byHandle.values()].sort((a, b) => b.score - a.score);
    const checks = Math.min(ranked.length, Number(options.maxChecks || this.maxNameChecks));
    for (let i = 0; i < checks; i++) {
      Object.assign(ranked[i], { availability: await this.checkNameAvailability(ranked[i].name) });
    }
    const recommended = ranked.find(item => item.availability?.status === 'available') || null;
    return { nicheId: niche.id, recommended, candidates: ranked.slice(0, Math.max(checks, 15)) };
  }

  // ------------------------------------------------------------------ kit

  async buildLaunchKit(nicheEntry, name) {
    const niche = getNiche(nicheEntry.id);
    const sub = nicheEntry.subNiche || null;
    const pillars = (sub?.pillars?.length ? sub.pillars : niche.pillars).slice(0, 6);
    const audience = sub?.audience || `People who want clear, trustworthy ${niche.name.toLowerCase()} content`;
    const valueProposition = sub?.valueProposition || `Clear, original ${niche.name.toLowerCase()} videos that are genuinely useful.`;
    const ideaTemplates = ['explained simply', 'mistakes beginners make', 'what actually works', 'the complete beginner guide', 'myths vs facts'];
    const ideas = this.profit.rankCandidates(
      pillars.flatMap((pillar, index) => ideaTemplates.slice(index % 2, (index % 2) + 3).map(template => ({ topic: `${pillar}: ${template}`, length: 'medium' }))),
      { nicheId: niche.id, launchProfile: { nicheId: niche.id } }
    ).slice(0, 10).map(item => ({ topic: item.topic, profitScore: item.profit.profitScore, expectedRevenue: item.profit.expectedRevenue }));
    const description = [
      `${name?.name || 'This channel'}: ${valueProposition}`,
      `New videos on ${pillars.slice(0, 3).join(', ').toLowerCase()} and more.`,
      niche.disclaimer ? DISCLAIMERS[niche.disclaimer] : null
    ].filter(Boolean).join('\n\n');
    return {
      channelName: name?.name || null,
      handle: name ? `@${name.handle}` : null,
      niche: { id: niche.id, name: niche.name, subNiche: sub?.subNiche || null },
      audience,
      valueProposition,
      pillars,
      channelDescription: description.slice(0, 1000),
      channelKeywords: [...new Set([...niche.keywords.slice(0, 8), ...pillars.map(p => p.toLowerCase())])].slice(0, 15),
      brandingBrief: `Simple, legible logo using the name "${name?.name || ''}". Banner states the value proposition in under eight words. Consistent thumbnail colours and typography, with variation between videos so the channel never looks template-made.`,
      firstVideoIdeas: ideas,
      monetizationRoadmap: [
        'Full ad revenue requires the YouTube Partner Program: today 1,000 subscribers plus 4,000 public watch hours in 12 months, or 10 million Shorts views in 90 days.',
        'From 1 February 2027 YouTube raises the bar for new applicants to 8,000 watch hours (365 days) or 20 million Shorts views (90 days). Check YouTube\'s eligibility page for the current rules.',
        'Until then, affiliate links (disclosed) are the fastest income; prioritise long-form videos of 8+ minutes so mid-roll ads count once monetized.',
        'Keep every video original: YouTube reviews the whole channel for mass-produced or repetitive content before and after admission.'
      ],
      setupChecklist: [
        `Create the channel in YouTube Studio with the name "${name?.name || '(chosen name)'}" and claim the handle ${name ? `@${name.handle}` : ''}.`,
        'Paste the channel description and keywords from this kit into Studio > Customization.',
        'Upload a logo and banner that follow the branding brief.',
        'Verify the channel (phone verification) to unlock custom thumbnails and longer uploads.',
        'Run npm run walkthrough and connect this channel so the agent can upload approved videos.',
        'Turn on 2-Step Verification for the Google account that owns the channel.'
      ]
    };
  }

  // -------------------------------------------------------------- run/confirm

  async run(options = {}) {
    const status = await this.getStatus();
    if (status.completed && !options.force) {
      const error = new Error('The one-time channel launch is already complete. Pass force: true to redo it.');
      error.status = 409;
      error.launch = status.launch;
      throw error;
    }
    const analysis = await this.analyzeNiches(options);
    const chosen = (options.nicheId && analysis.niches.find(item => item.id === options.nicheId)) || analysis.niches[0];
    if (!chosen) {
      const error = new Error('No niche matched the given filters');
      error.status = 400;
      throw error;
    }
    const names = await this.suggestNames({
      nicheId: chosen.id,
      subNiche: chosen.subNiche?.subNiche,
      audience: chosen.subNiche?.audience,
      maxChecks: options.maxNameChecks,
      extraNames: options.extraNames
    });
    const kit = await this.buildLaunchKit(chosen, names.recommended);
    const launch = await this.db.saveChannelLaunch({
      status: 'proposed',
      inputs: {
        interests: analysis.interests,
        facelessOnly: analysis.facelessOnly,
        monthlyBudget: options.monthlyBudget ?? null,
        region: options.region || null
      },
      nicheAnalysis: analysis,
      selectedNicheId: chosen.id,
      nameCandidates: names.candidates,
      selectedName: names.recommended?.name || null,
      handle: names.recommended?.handle || null,
      launchKit: kit
    });
    return launch;
  }

  async confirm(input = {}) {
    if (input.confirmed !== true) {
      const error = new Error('Confirm the channel launch with confirmed: true');
      error.status = 400;
      throw error;
    }
    const launch = input.launchId ? await this.db.getChannelLaunch(input.launchId) : await this.db.getLatestChannelLaunch();
    if (!launch) {
      const error = new Error('Run the channel launch analysis first');
      error.status = 404;
      throw error;
    }
    const nicheId = input.nicheId || launch.selectedNicheId;
    const nicheEntry = launch.nicheAnalysis?.niches?.find(item => item.id === nicheId) || (getNiche(nicheId) ? { id: nicheId } : null);
    if (!nicheEntry) {
      const error = new Error('Unknown niche');
      error.status = 400;
      throw error;
    }
    const chosenName = String(input.name || launch.selectedName || '').trim();
    if (!chosenName) {
      const error = new Error('No verified-available name was found. Pass a name of your own to check it.');
      error.status = 409;
      throw error;
    }
    const scored = this.scoreName(chosenName, nicheId);
    if (!scored.valid) {
      const error = new Error(`That name cannot be used: ${scored.reasons.join('; ')}`);
      error.status = 400;
      throw error;
    }
    const availability = await this.checkNameAvailability(chosenName);
    if (['taken', 'similar_exists'].includes(availability.status)) {
      const error = new Error(`"${chosenName}" is not unique on YouTube: ${availability.reason}`);
      error.status = 409;
      error.availability = availability;
      throw error;
    }
    if (availability.status !== 'available' && input.acceptUnverifiedName !== true) {
      const error = new Error(`Could not verify "${chosenName}" against YouTube (${availability.reason}). Connect YouTube, or pass acceptUnverifiedName: true to continue without the check.`);
      error.status = 409;
      error.availability = availability;
      throw error;
    }

    const niche = getNiche(nicheId);
    const kit = await this.buildLaunchKit(nicheEntry, { ...scored, name: chosenName });
    await this.db.saveChannelProfile({
      channelName: chosenName,
      goal: `Build a profitable, fully monetizable ${niche.name.toLowerCase()} channel`,
      targetAudience: kit.audience,
      brandVoice: input.brandVoice || 'Clear, credible, original, and genuinely useful',
      defaultStyle: 'explainer',
      callToAction: 'Watch the related video on screen next, and subscribe for more.',
      bannedTopics: ['guaranteed returns', 'get rich quick', 'free money', 'not clickbait']
    });
    const current = await this.db.getChannelStrategy() || {};
    const strategy = await this.db.saveChannelStrategy({
      objective: `Grow ${chosenName} into a profitable ${niche.name.toLowerCase()} channel that qualifies for and keeps YouTube monetization.`,
      audience: kit.audience,
      valueProposition: kit.valueProposition,
      contentPillars: kit.pillars.slice(0, 8),
      cadencePerWeek: current.cadence_per_week || 2,
      videosPerRun: current.videos_per_run || 1,
      defaultFormat: 'explainer',
      defaultLength: 'medium',
      successMetric: 'Estimated revenue minus production cost per video',
      primaryKpi: 'revenue',
      monthlyBudget: input.monthlyBudget ?? launch.inputs?.monthlyBudget ?? current.monthly_budget ?? null,
      outcomeCurrency: 'USD',
      constraints: LAUNCH_CONSTRAINTS,
      status: input.activate === true ? 'active' : (current.status === 'active' ? 'active' : 'draft')
    });
    const updated = await this.db.saveChannelLaunch({
      ...launch,
      status: 'confirmed',
      selectedNicheId: nicheId,
      selectedName: chosenName,
      handle: scored.handle,
      nameAvailability: availability,
      launchKit: kit,
      confirmedAt: new Date().toISOString()
    });
    await this.db.setSetting('channel_launch_completed', 'true', 'One-time channel launch (niche + name) has been confirmed');
    return { launch: updated, strategy, profile: await this.db.getChannelProfile() };
  }

  parseJson(response) {
    const text = String(response || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/i, '').trim();
    try {
      return JSON.parse(text);
    } catch (_error) {
      const match = text.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
      return match ? JSON.parse(match[0]) : null;
    }
  }
}

module.exports = { ChannelLaunchService, nameSimilarity };
