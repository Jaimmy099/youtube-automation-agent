/**
 * Shared monetization knowledge: a niche catalog with indicative revenue
 * benchmarks and the YouTube monetization rules the agent must follow.
 *
 * RPM figures are broad, built-in benchmark estimates (USD per 1,000 views,
 * mostly US/UK audiences). They vary by country, season, video length, and
 * audience, and are always labelled as estimates. As soon as the channel has
 * real revenue data from YouTube Analytics, the profit engine uses that instead.
 */

const NICHE_CATALOG = [
  {
    id: 'personal_finance', name: 'Personal finance & budgeting',
    rpm: [12, 30], adFriendliness: 85, automationFit: 85, evergreen: 90, baselineCompetition: 'high', affiliatePotential: 90,
    keywords: ['money', 'budget', 'budgeting', 'saving', 'savings', 'debt', 'credit', 'credit card', 'retirement', 'frugal', 'personal finance', 'tax', 'taxes', 'emergency fund', 'net worth'],
    pillars: ['Budgeting systems that work', 'Getting out of debt', 'Credit scores explained', 'Saving and retirement basics'],
    disclaimer: 'finance', ymyl: true,
    monetizationNotes: 'Highest-paying advertisers (banks, brokers, fintech). Needs careful, accurate claims and a disclaimer.'
  },
  {
    id: 'investing', name: 'Investing & stock market education',
    rpm: [10, 28], adFriendliness: 80, automationFit: 80, evergreen: 75, baselineCompetition: 'high', affiliatePotential: 85,
    keywords: ['invest', 'investing', 'stock', 'stocks', 'etf', 'index fund', 'dividend', 'portfolio', 'market', 'crypto', 'bitcoin', 'compound interest'],
    pillars: ['Investing basics for beginners', 'How markets actually work', 'Long-term portfolio building', 'Common investing mistakes'],
    disclaimer: 'finance', ymyl: true,
    monetizationNotes: 'Strong CPMs. Never give personalised advice or promise returns; avoid pump-style hype.'
  },
  {
    id: 'business', name: 'Business, entrepreneurship & side hustles',
    rpm: [8, 20], adFriendliness: 75, automationFit: 85, evergreen: 80, baselineCompetition: 'high', affiliatePotential: 85,
    keywords: ['business', 'entrepreneur', 'startup', 'side hustle', 'freelance', 'marketing', 'ecommerce', 'small business', 'sales', 'branding', 'passive income'],
    pillars: ['Business case studies', 'Starting a small business', 'Marketing that works', 'Realistic side hustles'],
    disclaimer: 'earnings', ymyl: false,
    monetizationNotes: 'Good B2B ad demand. Avoid get-rich-quick framing and income promises; they hurt ad suitability.'
  },
  {
    id: 'software_tutorials', name: 'Software & SaaS tutorials',
    rpm: [8, 18], adFriendliness: 90, automationFit: 80, evergreen: 75, baselineCompetition: 'medium', affiliatePotential: 90,
    keywords: ['tutorial', 'software', 'excel', 'spreadsheet', 'notion', 'saas', 'app', 'productivity tool', 'website', 'wordpress', 'coding', 'programming', 'python', 'javascript'],
    pillars: ['Step-by-step tool tutorials', 'Workflow automation', 'Tool comparisons', 'Beginner coding guides'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Very advertiser-friendly and high affiliate payouts from SaaS programmes.'
  },
  {
    id: 'ai_tools', name: 'AI tools & tech explainers',
    rpm: [6, 15], adFriendliness: 85, automationFit: 90, evergreen: 55, baselineCompetition: 'high', affiliatePotential: 80,
    keywords: ['ai', 'artificial intelligence', 'chatgpt', 'llm', 'machine learning', 'automation', 'robot', 'tech', 'technology', 'gadget'],
    pillars: ['AI tools that save time', 'How AI actually works', 'AI news explained', 'Practical AI workflows'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Fast-moving; needs genuinely new angles to avoid looking mass-produced.'
  },
  {
    id: 'real_estate', name: 'Real estate & housing',
    rpm: [10, 25], adFriendliness: 85, automationFit: 75, evergreen: 80, baselineCompetition: 'medium', affiliatePotential: 70,
    keywords: ['real estate', 'house', 'housing', 'mortgage', 'rent', 'renting', 'property', 'landlord', 'home buying'],
    pillars: ['First-time home buying', 'Mortgages explained', 'Renting vs buying', 'Housing market explainers'],
    disclaimer: 'finance', ymyl: true,
    monetizationNotes: 'Lenders and insurers pay well. Needs a disclaimer and no personalised advice.'
  },
  {
    id: 'insurance_legal', name: 'Insurance, legal & consumer rights explained',
    rpm: [12, 35], adFriendliness: 80, automationFit: 75, evergreen: 85, baselineCompetition: 'low', affiliatePotential: 60,
    keywords: ['insurance', 'legal', 'law', 'lawyer', 'rights', 'consumer rights', 'contract', 'lawsuit', 'claim', 'warranty'],
    pillars: ['Consumer rights explained', 'Insurance made simple', 'Everyday legal questions', 'Scams and how to avoid them'],
    disclaimer: 'legal', ymyl: true,
    monetizationNotes: 'Among the highest CPMs and fewer creators. Must not present as legal advice.'
  },
  {
    id: 'home_diy', name: 'Home improvement & DIY',
    rpm: [6, 14], adFriendliness: 90, automationFit: 60, evergreen: 90, baselineCompetition: 'medium', affiliatePotential: 85,
    keywords: ['diy', 'home improvement', 'renovation', 'repair', 'tools', 'garden', 'gardening', 'cleaning', 'organizing'],
    pillars: ['Beginner DIY projects', 'Home repair explained', 'Tools worth buying', 'Budget home upgrades'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Home-improvement retailers advertise heavily; strong tool affiliate income.'
  },
  {
    id: 'health_fitness', name: 'Health, fitness & nutrition education',
    rpm: [5, 12], adFriendliness: 80, automationFit: 75, evergreen: 85, baselineCompetition: 'high', affiliatePotential: 75,
    keywords: ['health', 'fitness', 'workout', 'exercise', 'nutrition', 'diet', 'sleep', 'wellness', 'muscle', 'weight'],
    pillars: ['Evidence-based fitness', 'Nutrition myths', 'Sleep and recovery', 'Healthy habits'],
    disclaimer: 'medical', ymyl: true,
    monetizationNotes: 'Medical misinformation policy applies; cite reputable sources and add a disclaimer.'
  },
  {
    id: 'tech_reviews', name: 'Tech & gadget reviews',
    rpm: [5, 12], adFriendliness: 90, automationFit: 55, evergreen: 50, baselineCompetition: 'high', affiliatePotential: 90,
    keywords: ['review', 'gadget', 'phone', 'laptop', 'camera', 'headphones', 'smartwatch', 'unboxing', 'best budget', 'vs'],
    pillars: ['Buying guides', 'Honest comparisons', 'Budget picks', 'Long-term reviews'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Affiliate links often earn more than ads. Usually needs real product footage.'
  },
  {
    id: 'automotive', name: 'Cars & automotive explained',
    rpm: [5, 12], adFriendliness: 85, automationFit: 70, evergreen: 75, baselineCompetition: 'medium', affiliatePotential: 65,
    keywords: ['car', 'cars', 'automotive', 'engine', 'ev', 'electric vehicle', 'tesla', 'truck', 'driving', 'motorcycle'],
    pillars: ['How cars work', 'Buying a car smartly', 'EVs explained', 'Automotive history'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Auto, insurance and finance advertisers. Avoid dangerous-driving content.'
  },
  {
    id: 'education', name: 'Education & study skills',
    rpm: [4, 10], adFriendliness: 95, automationFit: 85, evergreen: 90, baselineCompetition: 'medium', affiliatePotential: 60,
    keywords: ['learn', 'study', 'exam', 'school', 'college', 'university', 'language', 'math', 'skills', 'career'],
    pillars: ['Study techniques', 'Career skills', 'Explainers for students', 'Language learning'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Very brand-safe; course and app affiliates pay well.'
  },
  {
    id: 'psychology', name: 'Psychology & self-improvement',
    rpm: [4, 10], adFriendliness: 85, automationFit: 85, evergreen: 90, baselineCompetition: 'high', affiliatePotential: 60,
    keywords: ['psychology', 'habit', 'habits', 'productivity', 'motivation', 'mindset', 'focus', 'procrastination', 'self improvement', 'discipline'],
    pillars: ['Science of habits', 'Focus and productivity', 'Behaviour explained', 'Practical self-improvement'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Crowded with near-identical channels; originality is essential to stay monetized.'
  },
  {
    id: 'science_space', name: 'Science & space',
    rpm: [4, 9], adFriendliness: 95, automationFit: 90, evergreen: 90, baselineCompetition: 'medium', affiliatePotential: 40,
    keywords: ['science', 'space', 'physics', 'universe', 'planet', 'nasa', 'biology', 'chemistry', 'ocean', 'nature'],
    pillars: ['Big questions explained', 'Space discoveries', 'Everyday science', 'Engineering marvels'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Brand-safe and well suited to voiceover-plus-visuals production.'
  },
  {
    id: 'history', name: 'History & documentaries',
    rpm: [4, 9], adFriendliness: 80, automationFit: 90, evergreen: 95, baselineCompetition: 'medium', affiliatePotential: 40,
    keywords: ['history', 'historical', 'ancient', 'empire', 'war', 'civilization', 'documentary', 'medieval', 'archaeology'],
    pillars: ['Forgotten stories', 'How empires rose and fell', 'Engineering history', 'Mysteries of the past'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Long watch times. Keep war and violence educational, without graphic detail.'
  },
  {
    id: 'travel', name: 'Travel guides',
    rpm: [4, 10], adFriendliness: 90, automationFit: 55, evergreen: 70, baselineCompetition: 'high', affiliatePotential: 80,
    keywords: ['travel', 'trip', 'vacation', 'city guide', 'country', 'hotel', 'flight', 'backpacking'],
    pillars: ['City guides', 'Travel on a budget', 'Hidden places', 'Travel tips'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Booking affiliates pay well; generic slideshows struggle against creators on location.'
  },
  {
    id: 'cooking', name: 'Cooking & food',
    rpm: [3, 8], adFriendliness: 95, automationFit: 40, evergreen: 90, baselineCompetition: 'high', affiliatePotential: 60,
    keywords: ['recipe', 'cooking', 'food', 'baking', 'kitchen', 'meal prep', 'dinner'],
    pillars: ['Easy recipes', 'Meal prep', 'Food science', 'Budget cooking'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Brand-safe but needs real cooking footage to stand out.'
  },
  {
    id: 'entertainment_facts', name: 'Facts, lists & curiosities',
    rpm: [2, 6], adFriendliness: 85, automationFit: 95, evergreen: 80, baselineCompetition: 'high', affiliatePotential: 20,
    keywords: ['facts', 'top 10', 'did you know', 'mystery', 'weird', 'amazing', 'trivia', 'quiz'],
    pillars: ['Surprising facts', 'Unsolved mysteries', 'Quizzes', 'Things you never noticed'],
    disclaimer: null, ymyl: false, inauthenticRisk: 'high',
    monetizationNotes: 'Easy to automate, which is exactly why template-style channels here get demonetized as inauthentic content.'
  },
  {
    id: 'news_commentary', name: 'News & commentary',
    rpm: [3, 8], adFriendliness: 50, automationFit: 70, evergreen: 15, baselineCompetition: 'high', affiliatePotential: 20,
    keywords: ['news', 'breaking', 'politics', 'election', 'scandal', 'controversy', 'drama'],
    pillars: ['Explained news', 'Weekly roundups', 'Context behind headlines'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Sensitive events and controversy often get limited ads. Short shelf life.'
  },
  {
    id: 'true_crime', name: 'True crime',
    rpm: [3, 8], adFriendliness: 40, automationFit: 80, evergreen: 80, baselineCompetition: 'high', affiliatePotential: 30,
    keywords: ['crime', 'murder', 'killer', 'case', 'detective', 'investigation', 'heist'],
    pillars: ['Unsolved cases', 'Famous heists', 'Investigation breakdowns'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Violence and graphic detail frequently trigger limited ads.'
  },
  {
    id: 'pets_animals', name: 'Pets & animals',
    rpm: [2, 6], adFriendliness: 90, automationFit: 60, evergreen: 85, baselineCompetition: 'high', affiliatePotential: 70,
    keywords: ['pet', 'pets', 'dog', 'dogs', 'cat', 'cats', 'animal', 'animals', 'wildlife'],
    pillars: ['Pet care', 'Animal behaviour', 'Wildlife facts'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Never stage danger to animals (manipulative content is demonetized).'
  },
  {
    id: 'gaming', name: 'Gaming',
    rpm: [1.5, 5], adFriendliness: 75, automationFit: 40, evergreen: 50, baselineCompetition: 'high', affiliatePotential: 50,
    keywords: ['game', 'gaming', 'minecraft', 'fortnite', 'gameplay', 'walkthrough', 'esports'],
    pillars: ['Game guides', 'Gaming history', 'Game design explained'],
    disclaimer: null, ymyl: false,
    monetizationNotes: 'Low RPM and gameplay footage raises reused-content risk without original commentary.'
  },
  {
    id: 'kids', name: 'Kids & family content',
    rpm: [0.5, 3], adFriendliness: 95, automationFit: 70, evergreen: 90, baselineCompetition: 'high', affiliatePotential: 10,
    keywords: ['kids', 'children', 'nursery', 'toddler', 'cartoon', 'baby', 'preschool'],
    pillars: ['Learning songs', 'Stories for kids'],
    disclaimer: null, ymyl: false, madeForKids: true,
    monetizationNotes: 'Made-for-kids content gets no personalised ads and no comments, so revenue per view is very low.'
  }
];

const DISCLAIMERS = {
  finance: 'Disclaimer: This video is for educational and entertainment purposes only and is not financial, investment, or tax advice. Do your own research or consult a licensed professional before making financial decisions.',
  legal: 'Disclaimer: This video is general information only and is not legal advice. Laws vary by location; consult a qualified lawyer about your situation.',
  medical: 'Disclaimer: This video is for educational purposes only and is not medical advice. Consult a qualified healthcare professional before changing your diet, exercise, or treatment.',
  earnings: 'Disclaimer: Results vary. Nothing in this video is a promise or guarantee of income.'
};

const AFFILIATE_DISCLOSURE = 'Some links in this description may be affiliate links. If you buy through them, the channel may earn a commission at no extra cost to you.';
const AI_DISCLOSURE = 'This video was produced with the help of AI tools for narration and/or visuals, and was reviewed by a human before publishing.';

/**
 * Advertiser-friendly term groups. `blocking` groups make a video unsuitable
 * for ads (or break Community Guidelines); `limited` groups commonly cause
 * limited ads and are allowed only in an educational, non-graphic context.
 */
const AD_SUITABILITY_TERMS = {
  adult: { severity: 'blocking', label: 'Adult or sexual content', terms: ['porn', 'nsfw', 'nude', 'nudes', 'onlyfans', 'sex tape', 'xxx', 'erotic', 'fetish'] },
  hate: { severity: 'blocking', label: 'Hateful or harassing content', terms: ['racial slur', 'subhuman', 'ethnic cleansing is good', 'genocide was justified', 'hate them all'] },
  dangerous_acts: { severity: 'blocking', label: 'Harmful or dangerous acts', terms: ['how to make a bomb', 'make explosives', 'tide pod challenge', 'blackout challenge', 'how to hack into', 'buy fake id', 'bypass the law', 'self-harm tutorial'] },
  scams: { severity: 'blocking', label: 'Scams or deceptive money claims', terms: ['guaranteed returns', 'guaranteed profit', 'risk-free investment', 'free money glitch', 'double your money', 'get rich quick', 'money glitch', 'pump and dump'] },
  manipulative: { severity: 'blocking', label: 'Distressing or emotionally manipulative content', terms: ['staged rescue', 'animal in danger', 'graphic accident footage', 'crying for views', 'shock footage'] },
  profanity: { severity: 'limited', label: 'Strong profanity', terms: ['fuck', 'fucking', 'motherfucker', 'shit', 'bitch', 'cunt', 'asshole'] },
  violence: { severity: 'limited', label: 'Violence or gore', terms: ['gore', 'gory', 'bloody', 'beheading', 'dismember', 'massacre', 'brutal murder', 'execution video', 'graphic violence'] },
  drugs: { severity: 'limited', label: 'Recreational drugs', terms: ['get high', 'cocaine', 'heroin', 'meth', 'how to grow weed', 'drug deal'] },
  firearms: { severity: 'limited', label: 'Firearms sales or modification', terms: ['buy a gun', 'gun modification', 'ghost gun', 'full auto conversion', 'bump stock'] },
  sensitive_events: { severity: 'limited', label: 'Sensitive or tragic events', terms: ['terror attack', 'mass shooting', 'school shooting', 'suicide', 'pandemic death toll'] },
  shocking: { severity: 'limited', label: 'Shocking or sensational wording', terms: ['disgusting', 'horrifying', 'gross out', 'you will throw up'] }
};

const CLICKBAIT_PATTERNS = [
  /you won'?t believe/i,
  /gone wrong/i,
  /\b(100|1000)% (guaranteed|real|proof)\b/i,
  /\bnot clickbait\b/i,
  /\bmust watch before (it'?s )?deleted\b/i,
  /\bshocking truth\b/i,
  /\bdoctors hate\b/i,
  /\b(free|easy) money\b/i
];

const MONETIZATION_RULES = [
  'Original and authentic: every video must have its own narrative, structure, and insight. Never produce template-style, mass-produced, or near-duplicate videos (YouTube "inauthentic content" policy, reviewed across the whole channel).',
  'No reused content: do not repurpose other creators\' videos, clips, or compilations without substantial original commentary or educational value. Use only licensed, stock, or self-generated media.',
  'Advertiser-friendly: no strong profanity (especially in the title, thumbnail, or first seconds), no graphic violence or gore, no adult content, no recreational drug use, no hateful or harassing content, no dangerous or harmful acts, no shocking or distressing material.',
  'No emotional manipulation: never stage danger, suffering, or distress to get clicks.',
  'Honest metadata: the title, thumbnail, description, and tags must accurately describe the video. No misleading clickbait, fake urgency, or tag stuffing.',
  'No deceptive money claims: never promise guaranteed income, returns, or "free money". Finance, health, and legal topics need accurate, sourced claims and a clear disclaimer, and must not be presented as personal professional advice.',
  'No synthetic human hosts for finance, health, legal, or medical topics: use voiceover with visuals instead of an AI avatar that imitates a real person.',
  'Disclose AI: mark realistic altered or synthetic media with YouTube\'s altered or synthetic content setting, and say in the description that AI tools were used.',
  'Disclose sponsorships and affiliate links, and use YouTube\'s paid promotion setting when a video contains a paid promotion.',
  'Copyright: use only music, footage, and images you have the rights to use.',
  'Audience: mark content made for children as made for kids (it then earns far less), and never target kids with mature themes.'
];

function normalize(text = '') {
  return ` ${String(text || '').toLowerCase().replace(/[^a-z0-9%'\s-]/g, ' ').replace(/\s+/g, ' ')} `;
}

function containsTerm(normalizedText, term) {
  return normalizedText.includes(` ${String(term).toLowerCase()} `);
}

/** Return the best-matching catalog niche for any piece of text, with a match score. */
function classifyNiche(text = '', catalog = NICHE_CATALOG) {
  const haystack = normalize(text);
  let best = null;
  for (const niche of catalog) {
    let score = 0;
    for (const keyword of niche.keywords) {
      if (containsTerm(haystack, keyword)) score += keyword.includes(' ') ? 2 : 1;
    }
    if (score > 0 && (!best || score > best.score)) best = { niche, score };
  }
  return best;
}

function getNiche(id) {
  return NICHE_CATALOG.find(niche => niche.id === id) || null;
}

module.exports = {
  NICHE_CATALOG,
  DISCLAIMERS,
  AFFILIATE_DISCLOSURE,
  AI_DISCLOSURE,
  AD_SUITABILITY_TERMS,
  CLICKBAIT_PATTERNS,
  MONETIZATION_RULES,
  classifyNiche,
  getNiche,
  normalize,
  containsTerm
};
