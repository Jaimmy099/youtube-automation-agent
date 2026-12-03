const { Logger } = require('./logger');
const {
  AD_SUITABILITY_TERMS,
  CLICKBAIT_PATTERNS,
  DISCLAIMERS,
  AFFILIATE_DISCLOSURE,
  AI_DISCLOSURE,
  MONETIZATION_RULES,
  classifyNiche,
  getNiche,
  normalize,
  containsTerm
} = require('./monetization-knowledge');

const AFFILIATE_LINK_PATTERN = /(amzn\.to|amazon\.[a-z.]+\/[^\s]*[?&]tag=|[?&](ref|aff|aff_id|affiliate|tag)=|\/ref\/|shareasale|clickbank|impact\.com|partnerstack|go\.[a-z0-9-]+\.[a-z]+\/[a-z0-9]+)/i;
const SPONSOR_PATTERN = /\b(sponsored by|this video is sponsored|paid partnership|use (my )?code [a-z0-9]+)/i;
const AVATAR_PATTERN = /\b(ai avatar|synthetic host|virtual host|digital human|ai presenter|deepfake host)\b/i;
const KIDS_AUDIENCE_PATTERN = /\b(kids|children|toddlers?|preschool(ers)?|nursery|for babies)\b/i;

const SIMILARITY_BLOCK = 0.5;
const SIMILARITY_WARN = 0.3;

function shingles(text, size = 5) {
  const words = String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  const set = new Set();
  for (let i = 0; i + size <= words.length; i++) set.add(words.slice(i, i + size).join(' '));
  return set;
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let shared = 0;
  const [small, large] = a.size < b.size ? [a, b] : [b, a];
  for (const item of small) if (large.has(item)) shared++;
  return shared / (a.size + b.size - shared);
}

/**
 * Always-on YouTube monetization and policy guard.
 *
 * It runs on every production as part of the quality gate, so a video that
 * would break YouTube's rules or lose ad revenue cannot be approved or
 * published. It cannot be switched off.
 */
class MonetizationComplianceService {
  constructor(db, options = {}) {
    this.db = db;
    this.logger = options.logger || new Logger('MonetizationCompliance');
  }

  /** The rules block injected into every strategy and script prompt. */
  static promptRules() {
    return `YouTube monetization rules (mandatory; a video that breaks any of them will not be approved):\n${MONETIZATION_RULES.map((rule, index) => `${index + 1}. ${rule}`).join('\n')}`;
  }

  promptRules() {
    return MonetizationComplianceService.promptRules();
  }

  resolveNiche(production = {}, launchProfile = null) {
    const strategy = production.strategy || {};
    const fromStrategy = strategy.profit?.nicheId ? getNiche(strategy.profit.nicheId) : null;
    if (fromStrategy) return fromStrategy;
    const text = [strategy.topic, strategy.angle, production.script?.title, (strategy.keywords || []).join(' ')].join(' ');
    const match = classifyNiche(text);
    if (match) return match.niche;
    return launchProfile?.nicheId ? getNiche(launchProfile.nicheId) : null;
  }

  usesAIMedia(production = {}) {
    const audioProvider = String(production.assets?.audio?.provider || '').toLowerCase();
    const aiNarration = Boolean(audioProvider) && !['simulation', 'none', 'human', 'recorded', 'uploaded', 'manual'].includes(audioProvider) && production.assets?.audio?.simulated !== true;
    const videoProvider = String(production.assets?.finalVideo?.provider?.actualProvider || '').toLowerCase();
    const aiVideo = Boolean(videoProvider) && !['slideshow', 'simulation'].includes(videoProvider);
    const aiImages = production.assets?.thumbnail?.generatedWith === 'AI' || (production.scenes || []).some(scene =>
      scene.assetOrigin === 'generated' || (scene.provider && !['slideshow', 'stock', 'uploaded', 'simulation'].includes(String(scene.provider)))
    );
    return { aiNarration, aiVideo, aiImages, any: aiNarration || aiVideo || aiImages };
  }

  isMadeForKids(production = {}, niche = null) {
    if (niche?.madeForKids) return true;
    const audience = String(production.strategy?.targetAudience || '');
    return KIDS_AUDIENCE_PATTERN.test(audience) && !/\bparents?\b/i.test(audience);
  }

  /**
   * Add the disclaimers and disclosures YouTube and advertisers expect to the
   * SEO description. Idempotent: text already present is not added again.
   */
  applyRequiredDisclosures(seo = {}, production = {}, launchProfile = null) {
    const niche = this.resolveNiche(production, launchProfile);
    let description = String(seo.description || '').trim();
    const additions = [];
    const disclaimer = niche?.disclaimer ? DISCLAIMERS[niche.disclaimer] : null;
    if (disclaimer && !description.includes(disclaimer)) additions.push(disclaimer);
    if ((AFFILIATE_LINK_PATTERN.test(description) || SPONSOR_PATTERN.test(description)) && !description.includes(AFFILIATE_DISCLOSURE)) {
      additions.push(AFFILIATE_DISCLOSURE);
    }
    const ai = this.usesAIMedia(production);
    if ((ai.any || production.containsSyntheticMedia) && !description.includes(AI_DISCLOSURE)) additions.push(AI_DISCLOSURE);
    if (additions.length) description = `${description}\n\n${additions.join('\n\n')}`.trim().slice(0, 5000);
    return { ...seo, description, monetizationDisclosures: additions };
  }

  scanTerms(text) {
    const normalized = normalize(text);
    const hits = [];
    for (const [group, config] of Object.entries(AD_SUITABILITY_TERMS)) {
      const matched = config.terms.filter(term => containsTerm(normalized, term));
      if (matched.length) hits.push({ group, label: config.label, severity: config.severity, terms: matched });
    }
    return hits;
  }

  async recentScripts(excludeTitle) {
    if (!this.db?.getAllRows) return [];
    try {
      const rows = await this.db.getAllRows(
        `SELECT title, full_script FROM scripts
         WHERE created_at >= datetime('now', '-120 days') AND full_script IS NOT NULL
         ORDER BY created_at DESC LIMIT 40`
      );
      // The current script is saved before review, so skip its own row once.
      let skipped = false;
      return rows.filter(row => {
        if (!skipped && excludeTitle && row.title === excludeTitle) {
          skipped = true;
          return false;
        }
        return true;
      });
    } catch (_error) {
      return [];
    }
  }

  /**
   * Evaluate one production against YouTube's monetization rules.
   * Returns checks in the same shape as the operator quality gate.
   */
  async evaluate(production = {}, options = {}) {
    const launchProfile = options.launchProfile || null;
    const title = String(production.seo?.title || production.script?.title || '').trim();
    const description = String(production.seo?.description || '').trim();
    const tags = Array.isArray(production.seo?.tags) ? production.seo.tags.map(String) : [];
    const script = String(production.script?.fullScript || '').trim();
    const hook = String(production.script?.hook || script.split(/\s+/).slice(0, 40).join(' '));
    const niche = this.resolveNiche(production, launchProfile);
    const checks = [];
    const check = (id, passed, message, blocking = true) => checks.push({ id, passed: Boolean(passed), blocking, message, category: 'monetization' });

    // 1. Advertiser-friendly content
    const prominent = `${title}\n${tags.join(' ')}\n${hook}\n${production.thumbnail?.concept?.text || production.thumbnail?.text || ''}`;
    const bodyHits = this.scanTerms(`${title}\n${description}\n${script}\n${tags.join(' ')}`);
    const prominentHits = this.scanTerms(prominent);
    const severe = bodyHits.filter(hit => hit.severity === 'blocking');
    check('policy_ad_suitability', severe.length === 0,
      severe.length
        ? `Not advertiser-friendly: ${severe.map(hit => `${hit.label} (${hit.terms.join(', ')})`).join('; ')}`
        : 'No content that breaks YouTube\'s advertiser-friendly or Community Guidelines was detected');
    const limitedProminent = prominentHits.filter(hit => hit.severity === 'limited');
    const limitedBody = bodyHits.filter(hit => hit.severity === 'limited' && !limitedProminent.some(p => p.group === hit.group));
    check('policy_limited_ads_prominent', limitedProminent.length === 0,
      limitedProminent.length
        ? `Would likely get limited ads: ${limitedProminent.map(hit => hit.label.toLowerCase()).join(', ')} in the title, tags, thumbnail, or opening. Remove it there.`
        : 'Title, thumbnail, tags, and opening are ad-safe');
    check('policy_limited_ads_body', limitedBody.length === 0,
      limitedBody.length
        ? `Review for limited ads: ${limitedBody.map(hit => `${hit.label.toLowerCase()} (${hit.terms.join(', ')})`).join('; ')}. Keep it educational and non-graphic.`
        : 'No sensitive themes found in the body of the script', false);

    // 2. Honest metadata
    const clickbait = CLICKBAIT_PATTERNS.filter(pattern => pattern.test(title) || pattern.test(description));
    const letters = title.replace(/[^A-Za-z]/g, '');
    const capsRatio = letters.length ? letters.replace(/[^A-Z]/g, '').length / letters.length : 0;
    const hashtags = (description.match(/#[\p{L}0-9_]+/gu) || []).length;
    const tagChars = tags.join(',').length;
    const metadataProblems = [];
    if (clickbait.length) metadataProblems.push('misleading clickbait wording');
    if (tags.length > 30 || tagChars > 500) metadataProblems.push('tag stuffing (keep tags under 500 characters)');
    if (hashtags > 15) metadataProblems.push(`${hashtags} hashtags (YouTube ignores hashtags past 15 and may treat it as spam)`);
    check('policy_honest_metadata', metadataProblems.length === 0,
      metadataProblems.length ? `Metadata breaks YouTube spam and deceptive-practices rules: ${metadataProblems.join(', ')}` : 'Title, description, and tags are honest and not spammy');
    const titleWords = [...new Set(title.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(word => word.length > 4))];
    const scriptLower = script.toLowerCase();
    const covered = titleWords.filter(word => scriptLower.includes(word));
    const titleMatches = !titleWords.length || !script || covered.length / titleWords.length >= 0.4;
    check('policy_title_matches_content', titleMatches,
      titleMatches ? 'The title reflects what the video actually covers' : 'The title promises things the script does not cover; rewrite it so it matches the video',
      false);
    check('policy_title_caps', !(letters.length > 10 && capsRatio > 0.6),
      letters.length > 10 && capsRatio > 0.6 ? 'Title is mostly capital letters, which reads as clickbait' : 'Title capitalisation is normal', false);

    // 3. Original, authentic content (inauthentic / reused content policies)
    const current = shingles(script);
    let maxSimilarity = 0;
    let closestTitle = null;
    for (const row of await this.recentScripts(production.script?.title)) {
      const similarity = jaccard(current, shingles(row.full_script));
      if (similarity > maxSimilarity) {
        maxSimilarity = similarity;
        closestTitle = row.title;
      }
    }
    const pct = Math.round(maxSimilarity * 100);
    check('policy_original_content', maxSimilarity < SIMILARITY_BLOCK,
      maxSimilarity >= SIMILARITY_BLOCK
        ? `Script is ${pct}% identical to "${closestTitle}". Near-duplicate videos are demonetized as inauthentic (mass-produced) content.`
        : 'Script is original compared with recent videos');
    if (maxSimilarity >= SIMILARITY_WARN && maxSimilarity < SIMILARITY_BLOCK) {
      check('policy_template_risk', false,
        `Script shares ${pct}% of its phrasing with "${closestTitle}". Vary structure and wording so the channel does not look template-made.`, false);
    }
    const uniqueWords = new Set(scriptLower.split(/\s+/).filter(Boolean)).size;
    check('policy_substance', !script || uniqueWords >= 120,
      !script || uniqueWords >= 120 ? 'Script has enough original substance' : 'Script is too thin to count as original, valuable content', false);
    const unlicensed = (production.scenes || []).filter(scene => scene.assetOrigin === 'uploaded' && !scene.rightsConfirmed);
    check('policy_reused_content', unlicensed.length === 0,
      unlicensed.length ? `${unlicensed.length} uploaded clip(s) have no rights confirmation; reused footage without rights can be demonetized or claimed` : 'All media is generated, stock-licensed, or rights-confirmed');

    // 4. Sensitive (YMYL) topics need disclaimers, and no synthetic hosts
    const requiredDisclaimer = niche?.disclaimer ? DISCLAIMERS[niche.disclaimer] : null;
    check('policy_disclaimer', !requiredDisclaimer || description.includes(requiredDisclaimer),
      requiredDisclaimer
        ? description.includes(requiredDisclaimer)
          ? `${niche.name} disclaimer is present`
          : `${niche.name} videos need a disclaimer in the description`
        : 'No topic disclaimer is required');
    const avatarHost = AVATAR_PATTERN.test(`${script}\n${production.strategy?.angle || ''}`);
    check('policy_synthetic_host', !(niche?.ymyl && avatarHost),
      niche?.ymyl && avatarHost
        ? 'An AI avatar hosting a finance, health, or legal video is not monetizable. Use voiceover with visuals instead.'
        : 'No synthetic human host on a sensitive topic');

    // 5. Disclosures
    const ai = this.usesAIMedia(production);
    const disclosedAI = description.includes(AI_DISCLOSURE);
    check('policy_ai_disclosure', !ai.any || disclosedAI,
      !ai.any ? 'No AI-generated media detected' : disclosedAI ? 'AI use is disclosed in the description' : 'AI narration or visuals were used; add the AI disclosure to the description');
    if (ai.aiVideo && production.containsSyntheticMedia !== true) {
      check('policy_synthetic_flag', false, 'Realistic AI video was generated; the upload must set YouTube\'s altered or synthetic content flag');
    }
    const hasAffiliate = AFFILIATE_LINK_PATTERN.test(description) || SPONSOR_PATTERN.test(`${description}\n${script}`);
    check('policy_affiliate_disclosure', !hasAffiliate || description.includes(AFFILIATE_DISCLOSURE),
      !hasAffiliate ? 'No affiliate links or sponsorships detected' : description.includes(AFFILIATE_DISCLOSURE)
        ? 'Affiliate links and sponsorships are disclosed'
        : 'Affiliate links or sponsorship found; add the disclosure and turn on paid promotion in YouTube Studio');

    // 6. Audience
    const madeForKids = this.isMadeForKids(production, niche);
    check('policy_made_for_kids', true,
      madeForKids
        ? 'Aimed at children: the upload will be marked made for kids (no personalised ads or comments, so lower revenue)'
        : 'Not aimed at children', false);

    const blockingFailures = checks.filter(item => item.blocking && !item.passed);
    const limitedAds = limitedProminent.length > 0 || limitedBody.length > 0;
    const status = blockingFailures.length ? 'not_monetizable' : limitedAds ? 'limited_ads' : 'monetizable';
    return {
      passed: blockingFailures.length === 0,
      status,
      niche: niche ? { id: niche.id, name: niche.name } : null,
      madeForKids,
      usesAI: ai,
      maxSimilarity: Number(maxSimilarity.toFixed(3)),
      blockingFailures: blockingFailures.map(item => item.id),
      checks
    };
  }
}

module.exports = { MonetizationComplianceService, shingles, jaccard };
