const { Logger } = require('./logger');
const { NICHE_CATALOG, classifyNiche, getNiche } = require('./monetization-knowledge');

const LENGTH_MULTIPLIER = { short: 0.7, medium: 1.0, long: 1.15 };
const NEW_CHANNEL_VIEWS = 1000;

function clamp(value, min = 0, max = 100) {
  return Math.min(max, Math.max(min, Number(value) || 0));
}

function round(value, digits = 2) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return null;
  const factor = 10 ** digits;
  return Math.round(Number(value) * factor) / factor;
}

/**
 * Always-on profit engine. Every topic the agent considers gets an estimated
 * revenue, cost, and profit, and the agent prefers the topics that are most
 * likely to make money while staying monetizable.
 *
 * Estimates come from the channel's own YouTube Analytics revenue when it is
 * available, and otherwise from built-in niche benchmarks. Every number says
 * which basis it used, so nothing is presented as more certain than it is.
 */
class ProfitEngine {
  constructor(db, options = {}) {
    this.db = db;
    this.logger = options.logger || new Logger('ProfitEngine');
    this.economicsCache = null;
    this.economicsCachedAt = 0;
  }

  /** Real channel economics from measured performance snapshots. */
  async channelEconomics() {
    if (this.economicsCache && Date.now() - this.economicsCachedAt < 10 * 60 * 1000) return this.economicsCache;
    const economics = { realRpm: null, avgViewsPerVideo: null, avgCostPerVideo: null, measuredVideos: 0, monetizedVideos: 0, currency: 'USD' };
    try {
      const snapshots = this.db?.listPerformanceSnapshots
        ? await this.db.listPerformanceSnapshots({ reliableOnly: true })
        : [];
      const latestByVideo = new Map();
      for (const snapshot of snapshots) {
        if (!latestByVideo.has(snapshot.videoId)) latestByVideo.set(snapshot.videoId, snapshot);
      }
      let views = 0;
      let monetizedViews = 0;
      let revenue = 0;
      let costTotal = 0;
      let costCount = 0;
      for (const snapshot of latestByVideo.values()) {
        const metrics = snapshot.metrics || {};
        const videoViews = Number(metrics.views || 0);
        views += videoViews;
        if (metrics.estimatedRevenue !== null && metrics.estimatedRevenue !== undefined && Number.isFinite(Number(metrics.estimatedRevenue))) {
          revenue += Number(metrics.estimatedRevenue);
          monetizedViews += videoViews;
          economics.monetizedVideos += 1;
          if (metrics.currency) economics.currency = metrics.currency;
        }
        if (Number.isFinite(Number(metrics.productionCost)) && metrics.productionCost !== null) {
          costTotal += Number(metrics.productionCost);
          costCount += 1;
        }
      }
      economics.measuredVideos = latestByVideo.size;
      if (latestByVideo.size) economics.avgViewsPerVideo = Math.round(views / latestByVideo.size);
      if (monetizedViews >= 1000 && economics.monetizedVideos >= 2) economics.realRpm = round((revenue / monetizedViews) * 1000);
      if (costCount) economics.avgCostPerVideo = round(costTotal / costCount);
    } catch (error) {
      this.logger.warn(`Channel economics unavailable: ${error.message}`);
    }
    this.economicsCache = economics;
    this.economicsCachedAt = Date.now();
    return economics;
  }

  costPerVideo(economics = {}, channelStrategy = null) {
    if (economics.avgCostPerVideo !== null && economics.avgCostPerVideo !== undefined) {
      return { value: economics.avgCostPerVideo, basis: 'measured_production_cost' };
    }
    const budget = Number(channelStrategy?.monthly_budget ?? channelStrategy?.monthlyBudget);
    const cadence = Number(channelStrategy?.cadence_per_week ?? channelStrategy?.cadencePerWeek ?? 0);
    if (Number.isFinite(budget) && budget > 0 && cadence > 0) {
      return { value: round(budget / (cadence * 4.33)), basis: 'monthly_budget_divided_by_cadence' };
    }
    const configured = Number(process.env.COST_PER_VIDEO_USD);
    if (Number.isFinite(configured) && configured >= 0 && process.env.COST_PER_VIDEO_USD !== undefined && process.env.COST_PER_VIDEO_USD !== '') {
      return { value: configured, basis: 'COST_PER_VIDEO_USD' };
    }
    return { value: null, basis: 'unknown' };
  }

  resolveNiche(topic, context = {}) {
    if (context.nicheId && getNiche(context.nicheId)) return { niche: getNiche(context.nicheId), basis: 'explicit' };
    const match = classifyNiche(`${topic} ${context.angle || ''} ${(context.keywords || []).join(' ')}`);
    const launchNiche = context.launchProfile?.nicheId ? getNiche(context.launchProfile.nicheId) : null;
    // The topic's own keywords win; otherwise the channel's chosen niche applies.
    if (match) return { niche: match.niche, basis: 'topic_keywords' };
    if (launchNiche) return { niche: launchNiche, basis: 'channel_launch_niche' };
    return { niche: null, basis: 'unclassified' };
  }

  /**
   * Estimate revenue, cost, and profit for one topic.
   * context: { economics, launchProfile, channelStrategy, length, signalViews, demandScore, angle, keywords }
   */
  estimateTopic(topic, context = {}) {
    const economics = context.economics || {};
    const { niche, basis: nicheBasis } = this.resolveNiche(topic, context);
    const benchmark = niche ? niche.rpm : [2, 6];
    const benchmarkMid = (benchmark[0] + benchmark[1]) / 2;
    const notes = [];

    let rpm;
    if (economics.realRpm) {
      // Scale the channel's real RPM by how this niche compares with the channel's own niche.
      const channelNiche = context.launchProfile?.nicheId ? getNiche(context.launchProfile.nicheId) : null;
      const channelMid = channelNiche ? (channelNiche.rpm[0] + channelNiche.rpm[1]) / 2 : benchmarkMid;
      const ratio = clamp(benchmarkMid / channelMid, 0.5, 2);
      const mid = round(economics.realRpm * ratio);
      rpm = { low: round(mid * 0.7), high: round(mid * 1.3), mid, basis: 'channel_analytics' };
    } else {
      rpm = { low: benchmark[0], high: benchmark[1], mid: round(benchmarkMid), basis: 'benchmark_estimate' };
      notes.push('RPM is a built-in niche benchmark until the channel has its own revenue data.');
    }

    const lengthKey = ['short', 'medium', 'long'].includes(context.length) ? context.length : 'medium';
    const lengthMultiplier = LENGTH_MULTIPLIER[lengthKey];
    const midrollEligible = lengthKey !== 'short';
    if (!midrollEligible) notes.push('Videos under 8 minutes cannot run mid-roll ads; consider medium or long length for higher revenue.');

    let expectedViews;
    if (economics.avgViewsPerVideo) {
      expectedViews = { value: economics.avgViewsPerVideo, basis: 'channel_average' };
    } else if (Number(context.signalViews) > 0) {
      // A new channel will not match a trending video's reach; assume a small share.
      expectedViews = { value: Math.max(NEW_CHANNEL_VIEWS, Math.round(Number(context.signalViews) * 0.01)), basis: 'scaled_trend_signal' };
    } else {
      expectedViews = { value: NEW_CHANNEL_VIEWS, basis: 'new_channel_assumption' };
    }

    const effectiveRpm = rpm.mid * lengthMultiplier;
    const expectedRevenue = round((expectedViews.value / 1000) * effectiveRpm);
    const cost = this.costPerVideo(economics, context.channelStrategy);
    const expectedProfit = cost.value === null ? null : round(expectedRevenue - cost.value);
    if (cost.value === null) notes.push('Production cost is unknown; set a monthly budget or COST_PER_VIDEO_USD for true profit numbers.');

    const adFriendliness = niche?.adFriendliness ?? 70;
    const affiliatePotential = niche?.affiliatePotential ?? 40;
    const demand = context.demandScore !== undefined && context.demandScore !== null ? clamp(context.demandScore) : 50;
    const rpmScore = clamp((effectiveRpm / 25) * 100);
    let marginScore = 50;
    if (cost.value !== null) {
      marginScore = cost.value === 0
        ? 100
        : clamp(50 + ((expectedRevenue - cost.value) / cost.value) * 25);
    }
    let profitScore = Math.round(0.35 * rpmScore + 0.15 * adFriendliness + 0.15 * affiliatePotential + 0.15 * demand + 0.2 * marginScore);
    if (niche?.madeForKids) {
      profitScore = Math.round(profitScore * 0.5);
      notes.push('Made-for-kids content cannot show personalised ads, so it earns far less.');
    }
    const launchNicheId = context.launchProfile?.nicheId;
    if (launchNicheId && niche && niche.id !== launchNicheId && !context.nicheId) {
      profitScore = Math.round(profitScore * 0.85);
      notes.push('Off-niche for this channel: mixing niches weakens recommendations and audience loyalty.');
    }
    if (niche?.inauthenticRisk === 'high') notes.push('This niche is crowded with template channels; every video needs a genuinely original angle.');

    const confidence = rpm.basis === 'channel_analytics' && expectedViews.basis === 'channel_average'
      ? 'high'
      : rpm.basis === 'channel_analytics' || expectedViews.basis === 'channel_average' ? 'medium' : 'low';

    return {
      topic,
      nicheId: niche?.id || null,
      nicheName: niche?.name || 'Unclassified',
      nicheBasis,
      rpm,
      length: lengthKey,
      midrollEligible,
      expectedViews,
      expectedRevenue,
      expectedCost: cost.value,
      costBasis: cost.basis,
      expectedProfit,
      currency: economics.currency || 'USD',
      adFriendliness,
      affiliatePotential,
      demandScore: demand,
      profitScore,
      confidence,
      notes
    };
  }

  /** Score and sort candidate topics, most profitable first. */
  rankCandidates(candidates = [], context = {}) {
    return candidates
      .map(candidate => {
        const item = typeof candidate === 'string' ? { topic: candidate } : candidate;
        const profit = this.estimateTopic(item.topic, {
          ...context,
          angle: item.angle,
          length: item.length || context.length,
          signalViews: item.signalViews,
          demandScore: item.demandScore
        });
        return { ...item, profit };
      })
      .sort((a, b) => b.profit.profitScore - a.profit.profitScore);
  }

  /** Money-making guidance for the script writer, derived from the estimate. */
  monetizationGuidance(estimate = {}) {
    const lines = [
      'Watch time drives ad revenue: open with a strong, honest hook in the first 15 seconds and keep every section paying off the promise in the title.',
      'Keep the language advertiser-friendly so the video earns full ads, not limited ads.'
    ];
    if (estimate.midrollEligible) {
      lines.push('Run at least 8 minutes so mid-roll ads can play, and build natural transitions every 3 to 4 minutes where an ad break will not interrupt a sentence.');
    }
    if ((estimate.affiliatePotential || 0) >= 70) {
      lines.push('Where it genuinely helps the viewer, mention one relevant tool, product, or service category and say the link is in the description (affiliate links will be disclosed). Never invent product claims.');
    }
    lines.push('End by pointing viewers to a related video on the channel to extend session time, then ask them to subscribe.');
    return lines;
  }

  promptBlock(estimate) {
    if (!estimate) return '';
    const revenue = estimate.expectedRevenue === null ? 'unknown' : `${estimate.expectedRevenue} ${estimate.currency}`;
    return `Profit goal: this channel is run to make a profit from ads and affiliate income.
Niche: ${estimate.nicheName}; estimated RPM ${estimate.rpm?.low}-${estimate.rpm?.high} ${estimate.currency} (${estimate.rpm?.basis}); estimated revenue for this video: ${revenue}.
${this.monetizationGuidance(estimate).map(line => `- ${line}`).join('\n')}`;
  }

  /** Estimate every catalog niche (used by the one-time channel launch). */
  rankNiches(options = {}) {
    return NICHE_CATALOG.map(niche => ({ niche, estimate: this.estimateTopic(niche.name, { ...options, nicheId: niche.id }) }));
  }
}

module.exports = { ProfitEngine };
