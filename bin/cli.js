#!/usr/bin/env node
'use strict';

require('dotenv').config();
const chalk = require('chalk');
const { version } = require('../package.json');
const { listRecipes, applyRecipeToGeneration } = require('../utils/channel-recipes');

function parseArgs(argv = []) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const [rawKey, inlineVal] = token.slice(2).split('=');
      if (inlineVal !== undefined) {
        flags[rawKey] = inlineVal;
      } else if (argv[i + 1] && !argv[i + 1].startsWith('--')) {
        flags[rawKey] = argv[++i];
      } else {
        flags[rawKey] = true;
      }
    } else if (token === '-h') {
      flags.help = true;
    } else if (token === '-v') {
      flags.version = true;
    } else {
      positional.push(token);
    }
  }
  return { command: positional[0] || 'start', args: positional.slice(1), flags };
}

function printHelp() {
  console.log(`
${chalk.cyan.bold(`YouTube Automation Agent v${version}`)}

${chalk.white.bold('Usage:')}
  youtube-automation-agent <command> [options]

${chalk.white.bold('Commands:')}
  start                             Launch the operator dashboard & scheduler (default)
  demo                              Launch an interactive sandbox dashboard with sample data (no keys needed)
  walkthrough                       Guided interactive setup wizard
  setup                             Classic credential setup
  mcp                               Start the stdio MCP server (for Claude Code, Cursor, Antigravity)
  recipes                           List built-in viral channel recipes
  create <topic> [options]          Generate a video right from the terminal
    --short                         Target short length (2-4 min) and auto-propose 3 vertical Shorts
    --length <short|medium|long>    Target video length
    --style <format>                explainer | tutorial | list | review | story
    --recipe <recipe-id>            Apply a built-in channel recipe (e.g. faceless-history)
    --from-url <url>                Ingest a GitHub repo, blog post, or article as the source
    --captions <style>              kinetic-pop | karaoke-bold | clean-bottom | classic-srt
  launch [options]                  One-time channel launch: pick the most profitable niche and a unique name
    --interests "a,b"               Topics you care about (used to rank niches)
    --budget <usd>                  Monthly production budget (used for profit estimates)
    --yes                           Accept the recommended niche and name without prompts
    --activate                      Activate the autonomous operator with the new strategy
    --force                         Redo the launch even if it was already completed
  profit <topic>                    Estimate revenue, cost, and profit for a video topic
  export-pack <productionId>        Build a multi-platform export pack (Shorts, TikTok, Reels, X, LinkedIn)
  receipt <productionId>            Generate a shareable Run Receipt (SVG + Markdown summary)

${chalk.white.bold('Examples:')}
  npx youtube-automation-agent demo
  npx youtube-automation-agent create "Why the Concorde failed" --short --recipe faceless-history
  npx youtube-automation-agent create --from-url https://github.com/darkzOGx/youtube-automation-agent --short
  npx youtube-automation-agent mcp
  npx youtube-automation-agent launch --interests "money, saving"
`);
}

async function runCreate({ args, flags }) {
  const { YouTubeAutomationAgent } = require('../index');
  const { SourceIngestService } = require('../utils/source-ingest-service');

  let input = {
    topic: args.join(' ').trim() || null,
    style: flags.style || null,
    length: flags.short ? 'short' : (flags.length || 'medium'),
    captionStyle: flags.captions || (flags.short ? 'kinetic-pop' : undefined),
    source: 'cli'
  };

  if (flags.recipe) {
    input = { ...input, ...applyRecipeToGeneration(flags.recipe, input) };
  }

  let ingested = null;
  if (flags['from-url']) {
    console.log(chalk.cyan(`Ingesting source URL: ${flags['from-url']}...`));
    const ingestService = new SourceIngestService();
    ingested = await ingestService.ingestUrl(flags['from-url']);
    input.topic = input.topic || ingested.suggestedTopic;
    input.strategyContext = {
      ...(input.strategyContext || {}),
      sourceUrl: ingested.url,
      sourceTitle: ingested.title,
      sourceSummary: ingested.summary,
      sourceKeyPoints: ingested.keyPoints,
      ingestedSource: ingested.provenanceSource
    };
    console.log(chalk.green(`✓ Ingested "${ingested.title}" (${ingested.kind})`));
  }

  const agent = new YouTubeAutomationAgent();
  const ok = await agent.initialize();
  if (!ok || agent.setupRequired) {
    console.error(chalk.red('No AI text provider is configured. Run `youtube-automation-agent walkthrough` or set GEMINI_API_KEY / OLLAMA_MODEL.'));
    process.exitCode = 1;
    return;
  }

  console.log(chalk.cyan(`Starting generation: ${input.topic || 'agent-selected topic'} (${input.length})...`));
  const job = await agent.startGenerationJob(input);
  const completed = await agent.waitForGenerationJob(job.id);
  console.log(chalk.green(`\n✓ Generation finished (job ${completed.id}, production ${completed.productionId || 'n/a'})`));

  if (flags.short && completed.productionId && agent.shorts) {
    try {
      const shorts = await agent.shorts.propose(completed.productionId, {
        count: 3,
        captionStyle: input.captionStyle || 'kinetic-pop'
      });
      console.log(chalk.green(`✓ Proposed ${shorts.length} vertical Short drafts with ${input.captionStyle || 'kinetic-pop'} captions.`));
    } catch (error) {
      console.log(chalk.yellow(`Note: Shorts drafts can be created after scenes are ready (${error.message}).`));
    }
  }

  if (completed.productionId) {
    const bundle = await agent.db.getProductionBundle(completed.productionId);
    console.log(chalk.white(`  Title: ${bundle?.seo?.title || bundle?.script?.title || 'Untitled'}`));
    console.log(chalk.white(`  Video: ${bundle?.assets?.finalVideo?.path || 'Not produced'}`));
    console.log(chalk.gray(`  Review in dashboard: npm start → http://localhost:${process.env.PORT || 3456}`));
  }
  await agent.db?.close().catch(() => {});
}

async function openLaunchService() {
  const { Database } = require('../database/db');
  const { CredentialManager } = require('../utils/credential-manager');
  const { AITextService } = require('../utils/ai-text-service');
  const { ChannelLaunchService } = require('../utils/channel-launch-service');
  const db = new Database();
  await db.initialize();
  const credentials = new CredentialManager();
  await credentials.validateAll().catch(() => false);
  const launch = new ChannelLaunchService(db, credentials, {
    aiTextService: new AITextService(credentials.credentials || {})
  });
  return { db, launch };
}

function printNameRow(candidate) {
  const status = candidate.availability?.status || 'not checked';
  const colour = status === 'available' ? chalk.green : status === 'unverified' ? chalk.yellow : chalk.red;
  console.log(`  ${chalk.white.bold(candidate.name.padEnd(22))} @${candidate.handle.padEnd(22)} score ${String(candidate.score).padStart(3)}  ${colour(status)}`);
}

async function runLaunch({ flags }) {
  const inquirer = require('inquirer');
  const { db, launch } = await openLaunchService();
  try {
    const status = await launch.getStatus();
    if (status.completed && !flags.force) {
      console.log(chalk.green(`\n✓ Channel launch already completed: "${status.profile?.channelName}" (@${status.profile?.handle}) in ${status.profile?.nicheName}.`));
      console.log(chalk.gray('  Run with --force to redo it.'));
      return;
    }
    const interactive = !flags.yes;
    let interests = flags.interests ? String(flags.interests).split(',') : [];
    let monthlyBudget = flags.budget !== undefined ? Number(flags.budget) : undefined;
    if (interactive && !flags.interests) {
      const answers = await inquirer.prompt([
        { type: 'input', name: 'interests', message: 'Topics you are interested in (comma separated, optional):' },
        { type: 'input', name: 'budget', message: 'Monthly production budget in USD (optional):' }
      ]);
      interests = answers.interests.split(',');
      if (answers.budget) monthlyBudget = Number(answers.budget);
    }

    console.log(chalk.cyan('\nResearching niches and checking channel names on YouTube...'));
    const proposal = await launch.run({
      interests: interests.map(item => item.trim()).filter(Boolean),
      monthlyBudget: Number.isFinite(monthlyBudget) ? monthlyBudget : undefined,
      force: Boolean(flags.force)
    });
    const niches = proposal.nicheAnalysis.niches;
    console.log(chalk.white.bold('\nMost profitable niches for you:'));
    for (const niche of niches.slice(0, 6)) {
      console.log(`  ${chalk.green(String(niche.opportunityScore).padStart(3))}  ${chalk.white.bold(niche.name)}  RPM ~$${niche.rpm.low}-${niche.rpm.high} (${niche.rpm.basis.replace(/_/g, ' ')})`);
      if (niche.subNiche) console.log(chalk.gray(`       Sub-niche: ${niche.subNiche.subNiche} — ${niche.subNiche.whyProfitable}`));
    }
    if (proposal.nicheAnalysis.missingSignals.includes('live_youtube_demand')) {
      console.log(chalk.yellow('  Live YouTube demand was not checked (connect YouTube with npm run walkthrough for live data).'));
    }

    let nicheId = proposal.selectedNicheId;
    let candidates = proposal.nameCandidates;
    if (interactive) {
      ({ nicheId } = await inquirer.prompt([{
        type: 'list', name: 'nicheId', message: 'Choose your niche:', default: nicheId,
        choices: niches.map(niche => ({ name: `${niche.name} (score ${niche.opportunityScore})`, value: niche.id }))
      }]));
      if (nicheId !== proposal.selectedNicheId) {
        const entry = niches.find(niche => niche.id === nicheId);
        candidates = (await launch.suggestNames({ nicheId, subNiche: entry.subNiche?.subNiche, audience: entry.subNiche?.audience })).candidates;
      }
    }

    console.log(chalk.white.bold('\nChannel name ideas:'));
    candidates.slice(0, 12).forEach(printNameRow);
    const available = candidates.filter(candidate => candidate.availability?.status === 'available');
    let name = available[0]?.name || null;
    if (interactive) {
      const answer = await inquirer.prompt([{
        type: 'list', name: 'name', message: 'Choose your channel name:',
        choices: [
          ...available.map(candidate => ({ name: `${candidate.name} (@${candidate.handle})`, value: candidate.name })),
          { name: 'Type my own name', value: '__custom__' }
        ]
      }]);
      name = answer.name;
      if (name === '__custom__') ({ name } = await inquirer.prompt([{ type: 'input', name: 'name', message: 'Channel name:' }]));
    }
    if (!name) {
      console.log(chalk.yellow('\nNo name could be verified as unused on YouTube. Connect YouTube (npm run walkthrough) and run launch again, or pass --yes after connecting.'));
      return;
    }
    const activate = flags.activate === true || (interactive && (await inquirer.prompt([{
      type: 'confirm', name: 'activate', default: false,
      message: 'Activate the autonomous operator with this strategy now? (videos still need your approval)'
    }])).activate);

    const result = await launch.confirm({ launchId: proposal.id, nicheId, name, confirmed: true, activate, acceptUnverifiedName: Boolean(flags['accept-unverified']) });
    const kit = result.launch.launchKit;
    console.log(chalk.green.bold(`\n✓ Channel launched: ${kit.channelName} (${kit.handle})`));
    console.log(chalk.white(`  Niche: ${kit.niche.name}${kit.niche.subNiche ? ` / ${kit.niche.subNiche}` : ''}`));
    console.log(chalk.white(`  Strategy: ${result.strategy.status}, KPI = revenue, pillars: ${kit.pillars.join(', ')}`));
    console.log(chalk.white.bold('\nChannel description:'));
    console.log(chalk.gray(kit.channelDescription));
    console.log(chalk.white.bold('\nFirst video ideas (most profitable first):'));
    kit.firstVideoIdeas.slice(0, 5).forEach(idea => console.log(`  • ${idea.topic}`));
    console.log(chalk.white.bold('\nNext steps:'));
    kit.setupChecklist.forEach((step, index) => console.log(`  ${index + 1}. ${step}`));
  } finally {
    await db.close().catch(() => {});
  }
}

async function runProfit({ args, flags }) {
  const topic = args.join(' ').trim();
  if (!topic) {
    console.error(chalk.red('Usage: youtube-automation-agent profit <topic> [--length short|medium|long]'));
    process.exitCode = 1;
    return;
  }
  const { Database } = require('../database/db');
  const { ProfitEngine } = require('../utils/profit-engine');
  const db = new Database();
  await db.initialize();
  try {
    const engine = new ProfitEngine(db);
    const estimate = engine.estimateTopic(topic, {
      economics: await engine.channelEconomics(),
      launchProfile: await db.getLaunchProfile(),
      channelStrategy: await db.getChannelStrategy(),
      length: flags.length || 'medium'
    });
    console.log(chalk.cyan.bold(`\n${topic}`));
    console.log(`  Niche:            ${estimate.nicheName}`);
    console.log(`  RPM:              $${estimate.rpm.low}-${estimate.rpm.high} (${estimate.rpm.basis.replace(/_/g, ' ')})`);
    console.log(`  Expected views:   ${estimate.expectedViews.value} (${estimate.expectedViews.basis.replace(/_/g, ' ')})`);
    console.log(`  Expected revenue: $${estimate.expectedRevenue}`);
    console.log(`  Expected cost:    ${estimate.expectedCost === null ? 'unknown' : `$${estimate.expectedCost}`}`);
    console.log(`  Expected profit:  ${estimate.expectedProfit === null ? 'unknown' : `$${estimate.expectedProfit}`}`);
    console.log(`  Profit score:     ${estimate.profitScore}/100 (confidence ${estimate.confidence})`);
    estimate.notes.forEach(note => console.log(chalk.gray(`  - ${note}`)));
  } finally {
    await db.close();
  }
}

async function main(argv = process.argv.slice(2)) {
  const parsed = parseArgs(argv);
  if (parsed.flags.version) {
    console.log(version);
    return;
  }
  if (parsed.flags.help || parsed.command === 'help') {
    printHelp();
    return;
  }

  switch (parsed.command) {
    case 'start': {
      const { YouTubeAutomationAgent } = require('../index');
      const agent = new YouTubeAutomationAgent();
      await agent.start();
      return;
    }
    case 'demo': {
      process.env.DEMO_MODE = '1';
      const { YouTubeAutomationAgent } = require('../index');
      const agent = new YouTubeAutomationAgent({ demoMode: true });
      await agent.start();
      return;
    }
    case 'walkthrough': {
      const { SetupWalkthrough } = require('../walkthrough');
      await new SetupWalkthrough().run();
      return;
    }
    case 'setup': {
      require('../setup');
      return;
    }
    case 'mcp': {
      const { startMCPServer } = require('../mcp/server');
      await startMCPServer();
      return;
    }
    case 'recipes': {
      console.log(chalk.cyan.bold('\nBuilt-in Viral Channel Recipes:\n'));
      for (const recipe of listRecipes()) {
        console.log(`${chalk.green.bold(recipe.id)}  [${recipe.badge}]`);
        console.log(`  ${chalk.white(recipe.name)} — ${recipe.tagline}`);
        console.log(`  Format: ${recipe.style} · Length: ${recipe.length} · Captions: ${recipe.captionStyle}`);
        console.log(`  Example: ${chalk.gray(`youtube-automation-agent create --recipe ${recipe.id}`)}\n`);
      }
      return;
    }
    case 'create': {
      await runCreate(parsed);
      return;
    }
    case 'launch': {
      await runLaunch(parsed);
      return;
    }
    case 'profit': {
      await runProfit(parsed);
      return;
    }
    case 'export-pack': {
      const productionId = parsed.args[0];
      if (!productionId) {
        console.error(chalk.red('Usage: youtube-automation-agent export-pack <productionId>'));
        process.exitCode = 1;
        return;
      }
      const { Database } = require('../database/db');
      const { ExportPackService } = require('../utils/export-pack-service');
      const db = new Database();
      await db.initialize();
      const service = new ExportPackService(db);
      const pack = await service.buildExportPack(productionId);
      console.log(chalk.green(`✓ Export pack saved to ${pack.outputDir}`));
      console.log(chalk.white(`  Markdown guide: ${pack.markdownPath}`));
      console.log(chalk.white(`  JSON manifest:  ${pack.manifestPath}`));
      await db.close();
      return;
    }
    case 'receipt': {
      const productionId = parsed.args[0];
      if (!productionId) {
        console.error(chalk.red('Usage: youtube-automation-agent receipt <productionId>'));
        process.exitCode = 1;
        return;
      }
      const { Database } = require('../database/db');
      const { RunReceiptService } = require('../utils/run-receipt-service');
      const db = new Database();
      await db.initialize();
      const service = new RunReceiptService(db);
      const receipt = await service.buildReceipt(productionId);
      console.log(receipt.markdown);
      await db.close();
      return;
    }
    default:
      console.error(chalk.red(`Unknown command: ${parsed.command}`));
      printHelp();
      process.exitCode = 1;
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(chalk.red('CLI error:'), error.message);
    process.exit(1);
  });
}

module.exports = { parseArgs, main };
