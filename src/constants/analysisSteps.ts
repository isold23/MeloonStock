import { AppLanguage, CompanyInfo, ConvictionLevel, PresetCompany } from '../types/research';

export interface StepDefinition {
  id: number;
  shortTitle: Record<AppLanguage, string>;
  title: Record<AppLanguage, string>;
  subtitle: Record<AppLanguage, string>;
  category: Record<AppLanguage, string>;
  prompt: (c: CompanyInfo, lang: AppLanguage) => string;
}

export const ANALYSIS_STEPS: StepDefinition[] = [
  {
    id: 1,
    shortTitle: { zh: '业务理解', en: 'Business Model' },
    title: { zh: '01. 业务理解', en: '01. Business Understanding' },
    subtitle: { zh: 'Business Understanding', en: 'Core Value Proposition' },
    category: { zh: '商业与行业', en: 'Business & Industry' },
    prompt: (c, lang) =>
      lang === 'en'
        ? `Explain ${c.name} (${c.ticker}) (Industry: ${c.industry || 'General'}) in clear, jargon-free terms:\n1. What products or services does it sell and what core customer pain point does it solve?\n2. Why do customers choose it over alternatives?\n3. How does its core business flywheel compound over time?`
        : `请用通俗直观的语言拆解 ${c.name} (${c.ticker})（行业：${c.industry || '综合'}）的核心商业逻辑：\n1. 它向谁提供什么产品或服务，解决了什么痛点？\n2. 客户为什么选择它而不是替代方案？\n3. 它的核心商业飞轮是如何运转的？避免堆砌晦涩财务术语。`,
  },
  {
    id: 2,
    shortTitle: { zh: '收入分解', en: 'Revenue Mix' },
    title: { zh: '02. 收入分解', en: '02. Revenue Breakdown' },
    subtitle: { zh: 'Revenue Breakdown', en: 'Segments & Drivers' },
    category: { zh: '商业与行业', en: 'Business & Industry' },
    prompt: (c, lang) =>
      lang === 'en'
        ? `Break down the revenue architecture of ${c.name} (${c.ticker}):\n1. Identify primary business segments, revenue mix, and role (cash cow vs. growth engine).\n2. Which segments are accelerating vs. decelerating?\n3. Highlight any customer, geographic, or single-product concentration risks.\nInclude a clean Markdown table summarizing segments where helpful.`
        : `请详细分解 ${c.name} (${c.ticker}) 的收入结构：\n1. 列出主要业务板块或收入来源及其大体占比/角色定位；\n2. 哪些业务是高增长核心引擎，哪些进入成熟或放缓期？\n3. 存在哪些客户集中度、区域集中度或单一产品依赖风险？\n如有帮助，请用 Markdown 表格整理各板块对比。`,
  },
  {
    id: 3,
    shortTitle: { zh: '行业背景', en: 'Industry Context' },
    title: { zh: '03. 行业背景', en: '03. Industry Background' },
    subtitle: { zh: 'Industry Background', en: 'Market & Secular Trends' },
    category: { zh: '商业与行业', en: 'Business & Industry' },
    prompt: (c, lang) =>
      lang === 'en'
        ? `Analyze the industry landscape for ${c.name} (${c.ticker}) (${c.industry || 'its sector'}):\n1. Where is the industry in its lifecycle (early growth, scaling, mature, consolidating) and what is penetration/TAM headroom?\n2. Key 3–5 year secular tailwinds vs. structural headwinds.\n3. Bargaining power across upstream suppliers and downstream buyers.`
        : `请剖析 ${c.name} (${c.ticker}) 所处行业（${c.industry || '所在赛道'}）的宏观与产业背景：\n1. 行业当前处于成长期、成熟期还是整合期？市场天花板与渗透率如何？\n2. 未来 3-5 年有哪些结构性顺风（Tailwinds）与逆风（Headwinds）？\n3. 产业链上下游议价能力分布如何？`,
  },
  {
    id: 4,
    shortTitle: { zh: '竞争格局', en: 'Competition & Moat' },
    title: { zh: '04. 竞争格局', en: '04. Competitive Landscape' },
    subtitle: { zh: 'Competitive Landscape', en: 'Moat & Peer Benchmarking' },
    category: { zh: '护城河与财务', en: 'Moat & Financials' },
    prompt: (c, lang) =>
      lang === 'en'
        ? `Evaluate the competitive landscape and moat of ${c.name} (${c.ticker}):\n1. Name 2–4 direct competitors.\n2. Provide a Markdown comparison table across pricing power, product differentiation, scale economies, and switching costs/ecosystem moat.\n3. Who is steadily gaining market share vs. losing ground?`
        : `请评估 ${c.name} (${c.ticker}) 的竞争格局与护城河：\n1. 列出 2-4 个最直接的国内外竞争对手；\n2. 请用 Markdown 表格从定价能力、产品差异化、规模效应、技术/生态壁垒四个维度做对比；\n3. 谁在持续赢得市场份额，谁在被动防守？`,
  },
  {
    id: 5,
    shortTitle: { zh: '财务质量', en: 'Financial Quality' },
    title: { zh: '05. 财务质量', en: '05. Financial Quality' },
    subtitle: { zh: 'Financial Quality', en: 'Margins, FCF & ROIC' },
    category: { zh: '护城河与财务', en: 'Moat & Financials' },
    prompt: (c, lang) =>
      lang === 'en'
        ? `Assess the financial quality and capital efficiency of ${c.name} (${c.ticker}):\n1. Consistency and organic quality of revenue growth.\n2. Gross, operating, and net margin trajectory alongside ROE/ROIC trends.\n3. Free cash flow (FCF) conversion and balance sheet leverage resilience.\n4. Capital allocation track record (reinvestment, M&A, dividends, buybacks).`
        : `请深度剖析 ${c.name} (${c.ticker}) 的财务质量与资本效率：\n1. 营收增长的持续性与含金量；\n2. 毛利率、净利率及 ROE/ROIC 的长期趋势与驱动因素；\n3. 自由现金流（FCF）转化率、资产负债表杠杆安全度；\n4. 管理层资本配置习惯（再投资、并购、分红还是回购？）。`,
  },
  {
    id: 6,
    shortTitle: { zh: '风险与下跌', en: 'Risks & Downside' },
    title: { zh: '06. 风险与下跌', en: '06. Risks & Downside' },
    subtitle: { zh: 'Risks & Downside', en: 'Bear Threats & Tail Risk' },
    category: { zh: '护城河与财务', en: 'Moat & Financials' },
    prompt: (c, lang) =>
      lang === 'en'
        ? `Identify the sharpest downside risks for ${c.name} (${c.ticker}):\n1. Business model disruption or structural demand erosion.\n2. Financial, FX, inventory, or CapEx overrun pressures.\n3. Regulatory, antitrust, or geopolitical exposure.\n4. Extreme tail scenarios that could cause permanent capital loss.`
        : `请从逆向风控视角识别 ${c.name} (${c.ticker}) 面临的最大潜在威胁：\n1. 商业模式被颠覆或需求结构性萎缩的风险；\n2. 财务与流动性压力（高债务、汇率、库存减值或资本开支黑洞）；\n3. 监管政策、反垄断或地缘政治冲击；\n4. 可能导致本金永久性损失（Permanent Capital Loss）的极端情景。`,
  },
  {
    id: 7,
    shortTitle: { zh: '管理层与执行', en: 'Management' },
    title: { zh: '07. 管理层与执行', en: '07. Management & Execution' },
    subtitle: { zh: 'Management & Execution', en: 'Governance & Alignment' },
    category: { zh: '护城河与财务', en: 'Moat & Financials' },
    prompt: (c, lang) =>
      lang === 'en'
        ? `Evaluate management quality and corporate governance at ${c.name} (${c.ticker}):\n1. Leadership track record, strategic discipline, and execution credibility.\n2. Insider ownership and incentive alignment with minority shareholders.\n3. Key capital allocation or pivot decisions made during prior cycles.`
        : `请评估 ${c.name} (${c.ticker}) 的管理层素质与公司治理：\n1. 核心管理层与创始人的过往履历、战略定力与兑现记录；\n2. 管理层持股比例、股权激励机制是否与中小股东长期利益一致？\n3. 历史上做过哪些关键的顺境/逆境决策，执行力表现如何？`,
  },
  {
    id: 8,
    shortTitle: { zh: '牛熊情景', en: 'Bull / Bear Cases' },
    title: { zh: '08. 牛熊情景', en: '08. Bull & Bear Scenarios' },
    subtitle: { zh: 'Bull & Bear Scenarios', en: '3–5 Year Fundamental Paths' },
    category: { zh: '情景与估值', en: 'Scenarios & Valuation' },
    prompt: (c, lang) =>
      lang === 'en'
        ? `Construct 3–5 year Base, Bull, and Bear scenarios for ${c.name} (${c.ticker}) using a Markdown table:\n1. Expected revenue CAGR, operating margin evolution, and key fundamental catalysts.\n2. Focus strictly on business fundamentals rather than short-term market sentiment.`
        : `请构建 ${c.name} (${c.ticker}) 未来 3-5 年的基准、乐观（牛市）与悲观（熊市）三种情景假设（可使用 Markdown 表格）：\n1. 核心业务增速、利润率演进与关键催化事件；\n2. 聚焦基本面驱动因素，而非短期市场情绪波动。`,
  },
  {
    id: 9,
    shortTitle: { zh: '估值思考', en: 'Valuation' },
    title: { zh: '09. 估值思考', en: '09. Valuation Thoughts' },
    subtitle: { zh: 'Valuation Thoughts', en: 'Multiples & Expectations' },
    category: { zh: '情景与估值', en: 'Scenarios & Valuation' },
    prompt: (c, lang) =>
      lang === 'en'
        ? `Lay out a practical valuation framework for ${c.name} (${c.ticker}):\n1. Which primary valuation methodology fits best (P/E, EV/EBITDA, DCF, P/S, or SOTP) and why?\n2. What growth and margin assumptions are implied by typical market expectations?\n3. What defines a clear margin of safety vs. overvaluation?`
        : `请梳理对 ${c.name} (${c.ticker}) 进行估值的核心方法论：\n1. 该公司最适合采用哪种估值框架（PE、EV/EBITDA、DCF、PS 还是分部加总 SOTP）？为什么？\n2. 市场当前定价隐含了怎样的增长或利润率预期？\n3. 什么情况下当前估值算便宜（安全边际），什么前提会证明高估？`,
  },
  {
    id: 10,
    shortTitle: { zh: '长期论文', en: 'Long-term Thesis' },
    title: { zh: '10. 长期投资论文', en: '10. Long-term Thesis' },
    subtitle: { zh: 'Long-term Thesis', en: 'Conviction & Kill Criteria' },
    category: { zh: '情景与估值', en: 'Scenarios & Valuation' },
    prompt: (c, lang) =>
      lang === 'en'
        ? `Synthesize a long-term investment memo for ${c.name} (${c.ticker}):\n1. Core thesis: why own or closely track this business over a 3–5+ year horizon?\n2. Three critical assumptions that must hold true.\n3. Thesis-breaking red flags (kill criteria) that would trigger an exit.`
        : `请综合以上维度，撰写 ${c.name} (${c.ticker}) 的最终长期投资备忘录：\n1. 核心看多论点：为什么它值得长期拥有或持续跟踪？\n2. 必须成立的 3 个关键前提（Key Assumptions）；\n3. 证伪信号清单（如果出现哪些迹象，说明最初的投资逻辑已经破坏，应当果断退出？）。`,
  },
];

export const PRESET_COMPANIES: PresetCompany[] = [
  // ==================== 港股 (HKEX) 市值前 20 ====================
  {
    name: { zh: '腾讯控股', en: 'Tencent Holdings' },
    ticker: '0700.HK',
    industry: { zh: '互联网 / 游戏与社交生态', en: 'Internet / Gaming & Social' },
    market: 'HK',
    note: { zh: '微信超级生态、常青游戏现金牛与视频号广告变现', en: 'WeChat ecosystem, evergreen gaming & Video Accounts monetization' },
  },
  {
    name: { zh: '工商银行', en: 'ICBC' },
    ticker: '1398.HK',
    industry: { zh: '金融 / 国有大型商业银行', en: 'Financials / State-Owned Bank' },
    market: 'HK',
    note: { zh: '全球资产规模领先的商业银行，高股息红利压舱石', en: 'World-leading bank by assets offering high-dividend defensive yield' },
  },
  {
    name: { zh: '建设银行', en: 'China Construction Bank' },
    ticker: '0939.HK',
    industry: { zh: '金融 / 国有大型商业银行', en: 'Financials / State-Owned Bank' },
    market: 'HK',
    note: { zh: '基建与对公信贷优势稳固，净息差韧性与分红率兼具', en: 'Strong infrastructure & corporate lending franchise with steady dividends' },
  },
  {
    name: { zh: '阿里巴巴-W', en: 'Alibaba Group' },
    ticker: '9988.HK',
    industry: { zh: '电商与云计算', en: 'E-Commerce & Cloud' },
    market: 'HK',
    note: { zh: '国内核心电商自由现金流支撑，阿里云 AI 商业化重估', en: 'Core commerce FCF generation & Alibaba Cloud AI re-rating' },
  },
  {
    name: { zh: '农业银行', en: 'Agricultural Bank of China' },
    ticker: '1288.HK',
    industry: { zh: '金融 / 国有大型商业银行', en: 'Financials / State-Owned Bank' },
    market: 'HK',
    note: { zh: '县域金融护城河深厚，存款成本优势与拨备覆盖率优异', en: 'Deep rural & county deposit franchise with resilient credit buffers' },
  },
  {
    name: { zh: '中国移动', en: 'China Mobile' },
    ticker: '0941.HK',
    industry: { zh: '电信运营与算力网络', en: 'Telecom & Digital Infra' },
    market: 'HK',
    note: { zh: '充沛经营现金流支撑高派息率，云与政企算力业务增长', en: 'Strong FCF backing high dividend payout & enterprise cloud expansion' },
  },
  {
    name: { zh: '中国银行', en: 'Bank of China' },
    ticker: '3988.HK',
    industry: { zh: '金融 / 国际化大型银行', en: 'Financials / Global Bank' },
    market: 'HK',
    note: { zh: '外汇与跨境金融壁垒显著，海外息差贡献稳定盈利', en: 'Cross-border FX & global trade finance leadership with steady NIM' },
  },
  {
    name: { zh: '汇丰控股', en: 'HSBC Holdings' },
    ticker: '0005.HK',
    industry: { zh: '金融 / 跨国银行集团', en: 'Financials / International Banking' },
    market: 'HK',
    note: { zh: '深耕亚太与香港财富管理，持续回购与高派息提升 ROE', en: 'Asia-Pacific wealth management hub driving buybacks and dividend yield' },
  },
  {
    name: { zh: '中国海油', en: 'CNOOC' },
    ticker: '0883.HK',
    industry: { zh: '能源 / 海上油气勘探', en: 'Energy / Offshore Oil & Gas' },
    market: 'HK',
    note: { zh: '全球极具竞争力的桶油成本优势，高油价弹性与高分红', en: 'Industry-leading low breakeven barrel cost & strong FCF dividends' },
  },
  {
    name: { zh: '中国石油股份', en: 'PetroChina' },
    ticker: '0857.HK',
    industry: { zh: '能源 / 综合油气巨头', en: 'Energy / Integrated Oil & Gas' },
    market: 'HK',
    note: { zh: '上游储量与天然气顺价改革驱动盈利中枢稳步抬升', en: 'Domestic upstream reserves & natural gas pricing reform beneficiary' },
  },
  {
    name: { zh: '小米集团-W', en: 'Xiaomi Corp' },
    ticker: '1810.HK',
    industry: { zh: '智能硬件与新能源汽车', en: 'Consumer Electronics & EVs' },
    market: 'HK',
    note: { zh: '人车家全生态协同闭环，高端手机出海与智能汽车放量', en: 'Human x Car x Home ecosystem scaling premium smartphones & EVs' },
  },
  {
    name: { zh: '美团-W', en: 'Meituan' },
    ticker: '3690.HK',
    industry: { zh: '互联网 / 本地生活服务', en: 'Internet / Local Services' },
    market: 'HK',
    note: { zh: '即时配送双边网络壁垒稳固，到店酒旅利润率持续修复', en: 'Dominant on-demand delivery network & recovering in-store margins' },
  },
  {
    name: { zh: '招商银行', en: 'China Merchants Bank' },
    ticker: '3968.HK',
    industry: { zh: '金融 / 零售银行标杆', en: 'Financials / Retail Banking' },
    market: 'HK',
    note: { zh: '大财富管理与低成本活期存款优势突出，ROE 领跑同业', en: 'Premier retail wealth franchise & superior low-cost deposit base' },
  },
  {
    name: { zh: '比亚迪股份', en: 'BYD Company' },
    ticker: '1211.HK',
    industry: { zh: '新能源汽车与电池', en: 'Automotive / New Energy Vehicles' },
    market: 'HK',
    note: { zh: '全产业链垂直整合与海外建厂出海，巩固全球新能源霸主', en: 'Vertical integration scale & accelerating global EV export growth' },
  },
  {
    name: { zh: '中国平安', en: 'Ping An Insurance' },
    ticker: '2318.HK',
    industry: { zh: '金融 / 综合保险集团', en: 'Financials / Insurance & Finance' },
    market: 'HK',
    note: { zh: '寿险改革成效释放 NBV 增长，综合金融生态与股息率具吸引力', en: 'Life insurance NBV recovery & integrated financial services ecosystem' },
  },
  {
    name: { zh: '友邦保险', en: 'AIA Group' },
    ticker: '1299.HK',
    industry: { zh: '金融 / 泛亚人寿保险', en: 'Financials / Pan-Asian Life Insurance' },
    market: 'HK',
    note: { zh: '亚洲高净值保障型寿险龙头，精英代理人渠道持续扩张', en: 'Pan-Asian protection insurance leader with premier agency force' },
  },
  {
    name: { zh: '中国神华', en: 'China Shenhua Energy' },
    ticker: '1088.HK',
    industry: { zh: '能源 / 煤电运一体化', en: 'Energy / Coal & Power' },
    market: 'HK',
    note: { zh: '长协煤占比高叠加煤电运一体化，周期波动极低的高分红资产', en: 'Integrated coal-rail-power model yielding defensive cash dividends' },
  },
  {
    name: { zh: '中国人寿', en: 'China Life Insurance' },
    ticker: '2628.HK',
    industry: { zh: '金融 / 寿险龙头', en: 'Financials / Life Insurance' },
    market: 'HK',
    note: { zh: '国内寿险市占率领军者，长端利率企稳与权益弹性受益标的', en: 'Largest mainland life insurer with high sensitivity to equity & yield' },
  },
  {
    name: { zh: '网易-S', en: 'NetEase' },
    ticker: '9999.HK',
    industry: { zh: '互联网 / 游戏与在线内容', en: 'Internet / Gaming & Entertainment' },
    market: 'HK',
    note: { zh: '长生命周期自研精品游戏矩阵稳健，现金储备充沛且持续分红', en: 'Resilient self-developed evergreen game franchises & strong cash returns' },
  },
  {
    name: { zh: '香港交易所', en: 'HKEX' },
    ticker: '0388.HK',
    industry: { zh: '金融 / 交易所基础设施', en: 'Financials / Market Infrastructure' },
    market: 'HK',
    note: { zh: '连接中国与全球资本的垄断性枢纽，成交额与 IPO 复苏核心标的', en: 'Monopoly East-West capital gateway leveraged to market turnover' },
  },

  // ==================== 美股 (US) 市值前 20 ====================
  {
    name: { zh: '英伟达', en: 'NVIDIA' },
    ticker: 'NVDA',
    industry: { zh: '半导体 / AI 算力基础设施', en: 'Semiconductors / AI Compute' },
    market: 'US',
    note: { zh: 'CUDA 软件生态护城河与全球数据中心 AI 算力核心引擎', en: 'CUDA software moat & global AI data-center infrastructure' },
  },
  {
    name: { zh: '苹果', en: 'Apple' },
    ticker: 'AAPL',
    industry: { zh: '消费电子 / 软硬一体生态', en: 'Consumer Tech / Ecosystem' },
    market: 'US',
    note: { zh: '全球超 20 亿活跃设备存量与高毛利软件服务现金流飞轮', en: '2B+ active installed base driving recurring Services flywheel' },
  },
  {
    name: { zh: '微软', en: 'Microsoft' },
    ticker: 'MSFT',
    industry: { zh: '企业软件与云计算', en: 'Enterprise Software & Cloud' },
    market: 'US',
    note: { zh: 'Azure 云基础设施与企业级 AI Copilot 商业化变现', en: 'Azure cloud scale & enterprise AI Copilot monetization' },
  },
  {
    name: { zh: '谷歌', en: 'Alphabet' },
    ticker: 'GOOGL',
    industry: { zh: '搜索广告、云计算与 AI', en: 'Search, Cloud & AI' },
    market: 'US',
    note: { zh: '全球搜索与 YouTube 现金牛，Google Cloud 与自研 TPU 协同', en: 'Search & YouTube cash engines paired with Google Cloud & TPUs' },
  },
  {
    name: { zh: '亚马逊', en: 'Amazon' },
    ticker: 'AMZN',
    industry: { zh: '云计算与全球电商', en: 'Cloud & Global E-Commerce' },
    market: 'US',
    note: { zh: 'AWS 云平台高利润贡献与北美履约效率提升释放零售盈利', en: 'AWS margin leadership & retail fulfillment leverage driving FCF' },
  },
  {
    name: { zh: 'Meta', en: 'Meta Platforms' },
    ticker: 'META',
    industry: { zh: '社交网络与数字广告', en: 'Social Media & Digital Ads' },
    market: 'US',
    note: { zh: '超 30 亿日活用户与 AI 广告推荐算法推动单用户变现增长', en: '3B+ daily users & AI ad ranking boosting monetization efficiency' },
  },
  {
    name: { zh: '博通', en: 'Broadcom' },
    ticker: 'AVGO',
    industry: { zh: '定制芯片与企业基础设施软件', en: 'ASIC Semiconductors & Software' },
    market: 'US',
    note: { zh: 'AI 定制 ASIC 与高速以太网交换芯片双核心，叠加 VMware 现金流', en: 'Custom AI ASICs, networking silicon & VMware recurring software' },
  },
  {
    name: { zh: '特斯拉', en: 'Tesla' },
    ticker: 'TSLA',
    industry: { zh: '新能源汽车与自动驾驶', en: 'EVs, Autonomy & Energy' },
    market: 'US',
    note: { zh: 'FSD 端到端智驾、Megapack 储能放量与人形机器人长期期权', en: 'FSD autonomy software, Megapack energy & manufacturing scale' },
  },
  {
    name: { zh: '伯克希尔·哈撒韦', en: 'Berkshire Hathaway' },
    ticker: 'BRK.B',
    industry: { zh: '多元化金融与实业控股', en: 'Diversified Conglomerate' },
    market: 'US',
    note: { zh: '巨额保险浮存金与铁路能源实体资产，充沛现金构筑极高安全边际', en: 'Insurance float, BNSF/energy assets & fortress cash balance sheet' },
  },
  {
    name: { zh: '礼来', en: 'Eli Lilly' },
    ticker: 'LLY',
    industry: { zh: '创新药 / 代谢与肿瘤研发', en: 'Biopharma / GLP-1 & Oncology' },
    market: 'US',
    note: { zh: 'GLP-1 减重与糖尿病重磅管线放量，专利护城河与产能持续扩张', en: 'Dominant GLP-1 metabolic franchise driving multi-year revenue growth' },
  },
  {
    name: { zh: '摩根大通', en: 'JPMorgan Chase' },
    ticker: 'JPM',
    industry: { zh: '金融 / 全球系统性大行', en: 'Financials / Money Center Bank' },
    market: 'US',
    note: { zh: '全美第一零售与投行特许经营权，ROTCE 与风控文化行业标杆', en: 'Premier US banking, trading & wealth franchise with fortress balance sheet' },
  },
  {
    name: { zh: '沃尔玛', en: 'Walmart' },
    ticker: 'WMT',
    industry: { zh: '必选消费与全渠道零售', en: 'Consumer Staples / Omnichannel Retail' },
    market: 'US',
    note: { zh: '全球供应链规模压低日常售价，电商会员与广告业务提升毛利', en: 'Everyday low-price scale enhanced by Walmart+ & retail ad margins' },
  },
  {
    name: { zh: 'Visa', en: 'Visa' },
    ticker: 'V',
    industry: { zh: '金融科技 / 全球支付网络', en: 'Fintech / Payment Network' },
    market: 'US',
    note: { zh: '双边支付清算网络效应极强，高营业利润率受益全球无现金消费', en: 'High-margin global card network tollbooth capturing digital payments' },
  },
  {
    name: { zh: '埃克森美孚', en: 'Exxon Mobil' },
    ticker: 'XOM',
    industry: { zh: '能源 / 一体化油气巨头', en: 'Energy / Integrated Oil & Gas' },
    market: 'US',
    note: { zh: '二叠纪盆地与圭亚那低成本高回报资源支撑长期分红与回购', en: 'Permian & Guyana advantaged barrels funding reliable shareholder yields' },
  },
  {
    name: { zh: '万事达', en: 'Mastercard' },
    ticker: 'MA',
    industry: { zh: '金融科技 / 全球支付网络', en: 'Fintech / Payment Network' },
    market: 'US',
    note: { zh: '跨境支付弹性与增值风控服务驱动稳健复利增长', en: 'Cross-border payment volume & value-added services compounding' },
  },
  {
    name: { zh: '奈飞', en: 'Netflix' },
    ticker: 'NFLX',
    industry: { zh: '媒体 / 全球流媒体平台', en: 'Media / Global Streaming' },
    market: 'US',
    note: { zh: '全球付费会员规模壁垒，广告层级与提价能力推动自由现金流爆发', en: 'Global streaming scale, ad-tier expansion & rising FCF margins' },
  },
  {
    name: { zh: '宝洁', en: 'Procter & Gamble' },
    ticker: 'PG',
    industry: { zh: '必选消费 / 日化品牌矩阵', en: 'Consumer Staples / Household Brands' },
    market: 'US',
    note: { zh: '全球消费品定价权与供应链效率典范，连续数十年稳定增派股息', en: 'Iconic household brand pricing power & multi-decade dividend aristocrat' },
  },
  {
    name: { zh: '好市多', en: 'Costco Wholesale' },
    ticker: 'COST',
    industry: { zh: '必选消费 / 会员制仓储零售', en: 'Consumer Staples / Warehouse Club' },
    market: 'US',
    note: { zh: '超 90% 会员续费率与精选 SKU 周转效率构筑极致零售护城河', en: '90%+ membership renewal & curated SKU velocity driving steady moat' },
  },
  {
    name: { zh: '家得宝', en: 'Home Depot' },
    ticker: 'HD',
    industry: { zh: '可选消费 / 家居建材零售', en: 'Consumer Discretionary / Home Improvement' },
    market: 'US',
    note: { zh: '北美家居修缮与专业承包商服务绝对龙头，高 ROIC 回报同业领先', en: 'North American home improvement leader with high ROIC & Pro focus' },
  },
  {
    name: { zh: '强生', en: 'Johnson & Johnson' },
    ticker: 'JNJ',
    industry: { zh: '医疗健康 / 创新药与医疗器械', en: 'Healthcare / Pharma & MedTech' },
    market: 'US',
    note: { zh: '剥离消费品后聚焦高壁垒肿瘤免疫新药与外科心血管器械', en: 'Pure-play innovative medicine & MedTech giant with AAA credit' },
  },

  // ==================== A股 (SSE/SZSE) 市值前 20 ====================
  {
    name: { zh: '工商银行', en: 'ICBC (A-Share)' },
    ticker: '601398.SS',
    industry: { zh: '金融 / 国有大型商业银行', en: 'Financials / State-Owned Bank' },
    market: 'A',
    note: { zh: 'A股银行压舱石，庞大客户基础、稳健资产质量与持续高股息率', en: 'A-share banking cornerstone with vast deposits & steady dividend yield' },
  },
  {
    name: { zh: '农业银行', en: 'ABC (A-Share)' },
    ticker: '601288.SS',
    industry: { zh: '金融 / 国有大型商业银行', en: 'Financials / State-Owned Bank' },
    market: 'A',
    note: { zh: '县域网点与低成本负债优势显著，业绩稳健性强于行业均值', en: 'Rural retail deposit moat driving resilient net interest margins' },
  },
  {
    name: { zh: '中国移动', en: 'China Mobile (A-Share)' },
    ticker: '600941.SS',
    industry: { zh: '通信运营 / 算力网络', en: 'Telecom & Computing Network' },
    market: 'A',
    note: { zh: '数字经济基础设施核心底座，资本开支见顶回落释放派息空间', en: 'Core digital infrastructure operator with rising dividend payout' },
  },
  {
    name: { zh: '中国石油', en: 'PetroChina (A-Share)' },
    ticker: '601857.SS',
    industry: { zh: '能源 / 油气开采与炼化', en: 'Energy / Oil & Gas' },
    market: 'A',
    note: { zh: '国内最大油气生产商，天然气消费增长与央企价值重估核心标的', en: 'China largest oil & gas producer benefiting from gas pricing reform' },
  },
  {
    name: { zh: '建设银行', en: 'CCB (A-Share)' },
    ticker: '601939.SS',
    industry: { zh: '金融 / 国有大型商业银行', en: 'Financials / State-Owned Bank' },
    market: 'A',
    note: { zh: '基建中长期贷款与个人按揭优势突出，高分红配置属性明确', en: 'Leading infrastructure & mortgage lender with defensive dividend appeal' },
  },
  {
    name: { zh: '贵州茅台', en: 'Kweichow Moutai' },
    ticker: '600519.SS',
    industry: { zh: '消费品 / 高端白酒', en: 'Consumer Staples / Spirits' },
    market: 'A',
    note: { zh: '极致毛利率、渠道控价能力与不可复制的地理品牌稀缺性', en: 'Ultra-high gross margins, pricing power & heritage scarcity' },
  },
  {
    name: { zh: '宁德时代', en: 'CATL' },
    ticker: '300750.SZ',
    industry: { zh: '新能源 / 动力与储能电池', en: 'Clean Energy / EV & ESS Batteries' },
    market: 'A',
    note: { zh: '全球动力电池技术与规模龙头，储能系统打开第二增长曲线', en: 'Global battery scale leadership & energy storage expansion' },
  },
  {
    name: { zh: '中国银行', en: 'Bank of China (A-Share)' },
    ticker: '601988.SS',
    industry: { zh: '金融 / 国际化商业银行', en: 'Financials / Global Bank' },
    market: 'A',
    note: { zh: '跨境人民币清算与海外业务占比领先，估值防御特征鲜明', en: 'Cross-border RMB & global banking franchise with stable returns' },
  },
  {
    name: { zh: '中国海油', en: 'CNOOC (A-Share)' },
    ticker: '600938.SS',
    industry: { zh: '能源 / 海上油气开发', en: 'Energy / Offshore Oil & Gas' },
    market: 'A',
    note: { zh: '储量产量高增长叠加低桶油成本，现金流充沛且分红回报丰厚', en: 'High-growth offshore production with industry-low lifting costs' },
  },
  {
    name: { zh: '招商银行', en: 'CMB (A-Share)' },
    ticker: '600036.SS',
    industry: { zh: '金融 / 股份制零售银行', en: 'Financials / Retail Banking' },
    market: 'A',
    note: { zh: 'A股零售银行与财富管理标杆，资产质量优异且 ROE 领跑同行', en: 'Benchmark China retail & private banking franchise with top ROE' },
  },
  {
    name: { zh: '中国人寿', en: 'China Life (A-Share)' },
    ticker: '601628.SS',
    industry: { zh: '金融 / 人寿保险龙头', en: 'Financials / Life Insurance' },
    market: 'A',
    note: { zh: '国寿品牌渠道网点遍布全国，资本市场回暖阶段具备高利润弹性', en: 'Nationwide life insurance leader leveraged to investment yields' },
  },
  {
    name: { zh: '中国平安', en: 'Ping An (A-Share)' },
    ticker: '601318.SS',
    industry: { zh: '金融 / 综合金融与保险', en: 'Financials / Insurance Group' },
    market: 'A',
    note: { zh: '“综合金融+医疗养老”生态协同，新业务价值稳步回升', en: 'Integrated finance & healthcare ecosystem driving NBV recovery' },
  },
  {
    name: { zh: '比亚迪', en: 'BYD (A-Share)' },
    ticker: '002594.SZ',
    industry: { zh: '新能源汽车与智能驾驶', en: 'Automotive / New Energy Vehicles' },
    market: 'A',
    note: { zh: 'DM-i 混动与纯电技术矩阵持续领先，智驾平权与海外放量加速', en: 'Hybrid & EV volume leader expanding intelligent driving & exports' },
  },
  {
    name: { zh: '中国神华', en: 'China Shenhua (A-Share)' },
    ticker: '601088.SS',
    industry: { zh: '能源 / 煤炭与电力', en: 'Energy / Coal & Power' },
    market: 'A',
    note: { zh: '煤电路港航全链条一体化运营，高比例分红典范央企资产', en: 'Integrated coal-power logistics moat delivering high cash dividends' },
  },
  {
    name: { zh: '长江电力', en: 'China Yangtze Power' },
    ticker: '600900.SS',
    industry: { zh: '公用事业 / 大型水电运营', en: 'Utilities / Hydropower' },
    market: 'A',
    note: { zh: '坐拥长江干流六座世界级梯级电站，现金流极稳的稀缺类债资产', en: 'Six mega-hydropower cascades generating ultra-stable bond-like FCF' },
  },
  {
    name: { zh: '工业富联', en: 'Foxconn Industrial Internet' },
    ticker: '601138.SS',
    industry: { zh: '电子制造 / AI 服务器硬件', en: 'Tech Hardware / AI Servers' },
    market: 'A',
    note: { zh: '深度绑定全球头部云厂商与 AI 芯片客户，AI 服务器营收爆发', en: 'Core global AI server & high-speed switch manufacturing partner' },
  },
  {
    name: { zh: '紫金矿业', en: 'Zijin Mining' },
    ticker: '601899.SS',
    industry: { zh: '有色金属 / 铜金矿产龙头', en: 'Materials / Copper & Gold Mining' },
    market: 'A',
    note: { zh: '全球化矿山并购整合与低成本运营典范，铜金双轮驱动成长', en: 'Global low-cost copper & gold miner with strong M&A execution' },
  },
  {
    name: { zh: '中国石化', en: 'Sinopec' },
    ticker: '600028.SS',
    industry: { zh: '能源化工 / 炼油与零售网络', en: 'Energy / Refining & Marketing' },
    market: 'A',
    note: { zh: '全国超 3 万座加油站终端网络壁垒，化工周期底部修复弹性', en: 'Dominant downstream refining & 30k+ station network in China' },
  },
  {
    name: { zh: '美的集团', en: 'Midea Group' },
    ticker: '000333.SZ',
    industry: { zh: '家电消费与工业自动化', en: 'Appliances & Industrial Tech' },
    market: 'A',
    note: { zh: '暖通空调及大家电全球制造龙头，B端机器人与楼宇科技拓展', en: 'Global home appliance powerhouse expanding B2B automation tech' },
  },
  {
    name: { zh: '中国电信', en: 'China Telecom' },
    ticker: '601728.SS',
    industry: { zh: '通信运营与天翼云', en: 'Telecom & Cloud Services' },
    market: 'A',
    note: { zh: '天翼云政务与智算中心优势突出，稳健分红与产业数字化双驱动', en: 'State cloud (e-Cloud) & IDC leader balancing yield with growth' },
  },
];

export const CONVICTION_LABELS: Record<ConvictionLevel, Record<AppLanguage, string>> = {
  undecided: { zh: '尚未评级', en: 'Unrated' },
  high: { zh: '强烈关注', en: 'High Conviction' },
  watch: { zh: '持续跟踪', en: 'Watchlist' },
  pass: { zh: '暂不考虑', en: 'Pass' },
};

export const FOLLOWUP_SUGGESTIONS: Record<AppLanguage, string[]> = {
  zh: [
    '如果宏观需求低于预期 20%，它的自由现金流和分红会受到多大冲击？',
    '对比行业头号竞争对手，它最容易被攻破的薄弱环节是什么？',
    '未来 4 个季度财报中最需要盯紧的 3 个先行指标是什么？',
    '用最保守的悲观假设，估算它的长期安全边际在哪里？',
  ],
  en: [
    'How resilient are FCF and shareholder returns if demand slows 20%?',
    'What is its sharpest vulnerability compared with its #1 competitor?',
    'Which 3 leading KPIs matter most over the next 4 earnings quarters?',
    'Under conservative bear assumptions, where is the margin of safety?',
  ],
};
