const http = require("http");
const fs = require("fs/promises");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";
const DATA_DIR = process.env.VERCEL ? "/tmp/coffee-dye-data" : path.join(__dirname, "data");
const LEADS_PATH = path.join(DATA_DIR, "leads.json");

const caseStudies = [
  {
    id: "cafe-uniform",
    image: "/assets/case-uniform.jpg",
    zh: {
      title: "咖啡连锁品牌限定制服",
      category: "联名项目",
      clientType: "咖啡品牌",
      product: "成衣染色",
      material: "棉质 T 恤 / 围裙",
      color: "中深咖啡色",
      summary: "使用咖啡废弃物染色，为门店员工制服和会员周边建立统一的可持续故事。",
      tags: ["门店制服", "会员周边", "品牌内容"]
    },
    en: {
      title: "Limited uniforms for a coffee chain",
      category: "Co-branding",
      clientType: "Coffee brand",
      product: "Garment dyeing",
      material: "Cotton T-shirts / canvas aprons",
      color: "Deep coffee brown",
      summary: "Coffee waste is transformed into dyed uniforms and member merchandise with a traceable sustainability story.",
      tags: ["Store uniforms", "Member merch", "Brand content"]
    }
  },
  {
    id: "fabric-capsule",
    image: "/assets/case-fabric.jpg",
    zh: {
      title: "服装品牌可持续胶囊系列",
      category: "材料系列",
      clientType: "服装品牌",
      product: "面料染色",
      material: "棉麻 / 天丝混纺",
      color: "浅咖啡到摩卡色",
      summary: "通过面料染色开发衬衫、外套和裤装系列，强调植物染料与中国供应链落地能力。",
      tags: ["胶囊系列", "面料开发", "可持续材料"]
    },
    en: {
      title: "Sustainable capsule for an apparel brand",
      category: "Material series",
      clientType: "Apparel brand",
      product: "Fabric dyeing",
      material: "Cotton-linen / Tencel blends",
      color: "Latte to mocha brown",
      summary: "Fabric dyeing supports shirts, outerwear and trousers while making the plant-dye story commercially usable.",
      tags: ["Capsule series", "Fabric development", "Sustainable material"]
    }
  },
  {
    id: "festival-merch",
    image: "/assets/case-event.jpg",
    zh: {
      title: "咖啡节活动周边",
      category: "活动周边",
      clientType: "活动 / 平台",
      product: "成衣染色",
      material: "有机棉帆布 / T 恤",
      color: "拿铁咖啡色",
      summary: "为咖啡节、展会或城市活动提供托特包、T 恤和工作人员服装的咖啡染色方案。",
      tags: ["咖啡节", "托特包", "活动传播"]
    },
    en: {
      title: "Coffee festival merchandise",
      category: "Event merchandise",
      clientType: "Event / platform",
      product: "Garment dyeing",
      material: "Organic cotton canvas / T-shirts",
      color: "Latte brown",
      summary: "Coffee-dyed tote bags, T-shirts and staff apparel for coffee festivals, exhibitions and city events.",
      tags: ["Coffee festival", "Tote bags", "Event content"]
    }
  }
];

const stageLabels = {
  zh: {
    new: "新线索",
    qualified: "已评估",
    sampling: "打样中",
    proposal: "提案中",
    won: "已成交",
    lost: "未成交"
  },
  en: {
    new: "New",
    qualified: "Qualified",
    sampling: "Sampling",
    proposal: "Proposal",
    won: "Won",
    lost: "Lost"
  }
};

const validStages = Object.keys(stageLabels.en);

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function ensureLeadFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(LEADS_PATH);
  } catch {
    await fs.writeFile(LEADS_PATH, "[]", "utf8");
  }
}

async function readLeads() {
  await ensureLeadFile();
  return JSON.parse(await fs.readFile(LEADS_PATH, "utf8"));
}

async function writeLeads(leads) {
  await ensureLeadFile();
  await fs.writeFile(LEADS_PATH, JSON.stringify(leads, null, 2), "utf8");
}

function normalizeLang(lang) {
  return lang === "zh" ? "zh" : "en";
}

function localPath(lang, pathName) {
  if (lang === "zh") return pathName === "/" ? "/zh" : `/zh${pathName}`;
  return pathName;
}

function getLocalizedCases(lang) {
  return caseStudies.map((item) => ({ id: item.id, image: item.image, ...item[normalizeLang(lang)] }));
}

function getCaseDirection(id, lang) {
  const item = caseStudies.find((caseItem) => caseItem.id === id);
  if (!item) return null;
  return { id: item.id, ...item[normalizeLang(lang)] };
}

function generateProposal(input) {
  const lang = normalizeLang(input.lang);
  const copy = {
    zh: {
      typeAngles: {
        "coffee-brand": "以门店或供应链中的咖啡废弃物为起点，开发可穿着、可传播、可复购的品牌服装项目。",
        "fashion-brand": "把咖啡植物染料转化为一个材料创新系列，帮助品牌建立更具体的可持续产品故事。",
        platform: "以限定系列、买手企划或主题活动的方式，把咖啡染色产品组织成可上架的商品组合。",
        corporate: "围绕 ESG 礼品、员工制服或活动周边，提供从材料故事到成衣交付的一体化方案。",
        other: "根据客户现有产品线和传播目标，定制咖啡染色材料与成衣解决方案。"
      },
      productRoutes: {
        dye: "提供咖啡植物染料供应、基础染色参数和小批量应用建议。",
        yarn: "从纱线染色开始，适合针织、织造和后续多品类开发。",
        fabric: "以面料染色为核心，适合服装品牌快速导入成衣开发。",
        garment: "直接进行成衣染色，适合联名 T 恤、制服、周边和限定胶囊系列。",
        collaboration: "共同设计咖啡废弃物回收、染色、产品开发和内容传播的完整联名项目。"
      },
      yes: "建议把咖啡来源、云南产地、废弃物再利用和染色过程纳入联名内容，并产出文章、短视频和门店/展会物料。",
      no: "建议先以打样和材料验证为主，待产品稳定后再扩展为对外传播项目。",
      lines: {
        direction: "合作方向",
        route: "产品路径",
        scope: (quantity) => `初步范围：目标产品为 ${quantity || "待确认"}，建议先完成 1-2 轮打样，确认咖啡色深浅、面料手感和交付周期。`,
        supply: (material) => `供应链建议：优先验证 ${material || "客户指定材料"} 与咖啡染料的匹配度，再进入小批量生产。`,
        content: "传播建议",
        next: "下一步：确认样品规格、目标交付国家/地区、测试标准和预算区间。"
      }
    },
    en: {
      typeAngles: {
        "coffee-brand": "Use coffee waste from stores or supply chains as the starting point for wearable, communicable and repeatable brand apparel.",
        "fashion-brand": "Turn coffee-based plant dye into a material innovation series with a more concrete sustainability story.",
        platform: "Build a shoppable coffee-dye assortment through limited drops, buyer programs or themed campaigns.",
        corporate: "Create an integrated solution for ESG gifts, uniforms or event merchandise, from material story to garment delivery.",
        other: "Shape a coffee-dye material and garment solution around the client’s product line and communication goals."
      },
      productRoutes: {
        dye: "Supply coffee-based plant dye with baseline application guidance for small-batch development.",
        yarn: "Start with yarn dyeing for knit, woven and multi-category material development.",
        fabric: "Use fabric dyeing as the fastest route for apparel brands to sample and launch coffee-colored products.",
        garment: "Apply garment dyeing for co-branded T-shirts, uniforms, merchandise and capsule collections.",
        collaboration: "Co-create the complete program: coffee waste sourcing, dyeing, product development and communication."
      },
      yes: "Include coffee origin, Yunnan sourcing, waste reuse and the dyeing process in co-branded content, with articles, short videos and event/store materials.",
      no: "Start with sampling and material validation first, then expand into external storytelling once the product is stable.",
      lines: {
        direction: "Collaboration direction",
        route: "Product route",
        scope: (quantity) => `Initial scope: target volume is ${quantity || "to be confirmed"}. Start with 1-2 sampling rounds to confirm shade depth, hand feel and delivery timeline.`,
        supply: (material) => `Supply chain note: validate compatibility between ${material || "the requested material"} and the coffee dye before small-batch production.`,
        content: "Communication note",
        next: "Next step: confirm sample specifications, delivery country/region, testing standards and budget range."
      }
    }
  }[lang];

  return [
    `${copy.lines.direction}: ${copy.typeAngles[input.customerType] || copy.typeAngles.other}`,
    `${copy.lines.route}: ${copy.productRoutes[input.targetProduct] || copy.productRoutes.collaboration}`,
    copy.lines.scope(input.quantity),
    copy.lines.supply(input.material),
    `${copy.lines.content}: ${input.collaboration === "yes" ? copy.yes : copy.no}`,
    copy.lines.next
  ].join("\n\n");
}

function layout(title, body, lang = "en", pathName = "/") {
  lang = normalizeLang(lang);
  const isZh = lang === "zh";
  const nav = isZh
    ? [
        ["首页", "/"],
        ["产品与应用", "/products"],
        ["案例库", "/cases"],
        ["询盘", "/inquiry"],
        ["后台", "/admin"]
      ]
    : [
        ["Home", "/"],
        ["Products & Applications", "/products"],
        ["Cases", "/cases"],
        ["Inquiry", "/inquiry"],
        ["Admin", "/admin"]
      ];
  const currentPath = pathName || "/";
  const enHref = currentPath === "/" ? "/" : currentPath.replace(/^\/zh/, "") || "/";
  const zhHref = currentPath.startsWith("/zh") ? currentPath : currentPath === "/" ? "/zh" : `/zh${currentPath}`;
  const footerLinks = isZh
    ? [
        ["产品与应用", "/products"],
        ["案例", "/cases"],
        ["开始项目", "/inquiry"]
      ]
    : [
        ["Products & Applications", "/products"],
        ["Cases", "/cases"],
        ["Start a project", "/inquiry"]
      ];
  const year = new Date().getFullYear();
  return `<!doctype html>
<html lang="${isZh ? "zh-CN" : "en"}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} · Coffee Dye</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body data-lang="${lang}">
  <header class="site-header">
    <a class="brand" href="/"><span class="brand-mark">CD</span><span>Coffee Dye<small>Yunnan textile solutions</small></span></a>
    <nav>${nav.map(([label, href]) => `<a href="${localPath(lang, href)}">${label}</a>`).join("")}<span class="language-switch"><a class="${lang === "en" ? "active" : ""}" href="${enHref}">EN</a><a class="${lang === "zh" ? "active" : ""}" href="${zhHref}">中文</a></span></nav>
  </header>
  ${body}
  <footer class="site-footer">
    <div class="footer-main">
      <a class="footer-brand" href="${localPath(lang, "/")}"><span class="brand-mark">CD</span><span>Coffee Dye<small>${isZh ? "咖啡，被重新穿上。" : "Coffee, Reworn."}</small></span></a>
      <p>${isZh ? "来自云南咖啡余料的天然纺织颜色。为染料、面料、成衣和联名项目而生。" : "Natural textile color made from Yunnan coffee waste. For dye, fabric, garments and collaborations."}</p>
      <a class="button primary" href="${localPath(lang, "/inquiry")}">${isZh ? "开始一个项目" : "Start a project"}</a>
    </div>
    <div class="footer-meta">
      <div class="footer-links">${footerLinks.map(([label, href]) => `<a href="${localPath(lang, href)}">${label}</a>`).join("")}</div>
      <div class="footer-note">
        <span>© ${year} Coffee Dye</span>
        <span>${isZh ? "图片素材来源已记录于" : "Image provenance recorded in"} <a href="/credits">${isZh ? "图片来源" : "Image credits"}</a></span>
      </div>
    </div>
  </footer>
  <script src="/app.js"></script>
</body>
</html>`;
}

function homePage(lang = "en") {
  const isZh = lang === "zh";
  const advantages = isZh
    ? [
        ["靠近咖啡生长的地方", "工厂位于云南，连接咖啡种植与加工产区。咖啡余料不是远方概念，而是身边真实产生的材料。"],
        ["一种有来处的棕色", "这不是普通的咖啡色，而是来自咖啡余料的天然棕色，可以进入纱线、面料和成衣。"],
        ["从颜色走到产品", "依托中国纺织供应链，我们可以从染料打样一路推进到面料开发、成衣染色和联名交付。"]
      ]
    : [
        ["Close to the coffee", "Based in Yunnan, close to coffee-growing and processing regions where leftover coffee is a real material source."],
        ["A brown with origin", "Not just coffee-colored. A natural brown made from coffee waste, ready for yarn, fabric and garments."],
        ["Ready to become product", "Through China’s textile network, we can move from dye sampling to fabric development, garment dyeing and co-branded delivery."]
      ];
  const entries = isZh
    ? [
        ["从一份染料开始", "适合材料测试、色彩打样和早期研发。", "/products"],
        ["让面料有咖啡的颜色", "为服装品牌和供应链伙伴开发咖啡色纱线、面料与小批量产品。", "/products"],
        ["把余料变成一次联名", "为咖啡品牌、活动和平台制作可穿、可用、可传播的成衣与周边。", "/inquiry"]
      ]
    : [
        ["Start with dye", "For material tests, shade sampling and early development.", "/products"],
        ["Make the fabric", "For brands and supply-chain partners developing coffee-brown yarns, fabrics and small-batch products.", "/products"],
        ["Build the story", "For coffee brands, events and platforms turning waste into garments, merchandise and collaborations.", "/inquiry"]
      ];
  const visualStories = isZh
    ? [
        ["/assets/case-uniform.jpg", "门店制服", "咖啡色进入日常工作的衣服。"],
        ["/assets/case-fabric.jpg", "面料开发", "从一块布开始，让颜色带着来源。"],
        ["/assets/case-event.jpg", "活动周边", "托特包、T 恤和礼品也可以留下咖啡的故事。"]
      ]
    : [
        ["/assets/case-uniform.jpg", "Store uniforms", "Coffee brown enters the clothes people work in."],
        ["/assets/case-fabric.jpg", "Fabric development", "Start from cloth, with color that carries its source."],
        ["/assets/case-event.jpg", "Event goods", "Totes, T-shirts and gifts can carry the story of coffee."]
      ];
  const processSteps = isZh
    ? [
        "/assets/process-cherries.jpg",
        "/assets/process-grounds.jpg",
        "/assets/process-dye.jpg",
        "/assets/case-fabric.jpg"
      ]
    : [
        "/assets/process-cherries.jpg",
        "/assets/process-grounds.jpg",
        "/assets/process-dye.jpg",
        "/assets/case-fabric.jpg"
      ];
  return layout(
    isZh ? "首页" : "Home",
    `<main>
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow">${isZh ? "来自云南咖啡余料的天然纺织颜色" : "Natural textile color made from Yunnan coffee waste"}</p>
          <h1>${isZh ? "咖啡，被重新穿上。" : "Coffee, Reworn."}</h1>
          <p class="lead">${isZh ? "我们把云南咖啡余料转化为天然咖啡色染料，并应用在纱线、面料和成衣上。为咖啡品牌、服装品牌和内容平台，开发可被穿着、使用和传播的产品。" : "We turn Yunnan coffee waste into natural brown dye for yarn, fabric and garments. For coffee brands, fashion labels and platforms, we help make products that can be worn, used and remembered."}</p>
          <div class="actions"><a class="button primary" href="${localPath(lang, "/inquiry")}">${isZh ? "开始一个项目" : "Start a project"}</a><a class="button ghost" href="${localPath(lang, "/cases")}">${isZh ? "看看可以怎么用" : "See applications"}</a></div>
        </div>
        <div class="hero-visual">
          <img src="/assets/hero-coffee-cloth-optimized.jpg" alt="${isZh ? "咖啡豆与织物材质的真实品牌素材" : "Real brand material photo with coffee beans and textile texture"}">
        </div>
      </section>
      <section class="section"><div class="section-title"><p class="eyebrow">Why it matters</p><h2>${isZh ? "让颜色带着来处，也能被真正做出来。" : "Color with origin, ready for real products."}</h2></div><div class="origin-showcase"><div class="process-panorama" aria-hidden="true">${processSteps.map((src) => `<figure><img src="${src}" alt=""></figure>`).join("")}</div><div class="origin-points">${advantages.map(([t, p]) => `<article><h3>${t}</h3><p>${p}</p></article>`).join("")}</div></div></section>
      <section class="section visual-section"><div class="section-title"><p class="eyebrow">${isZh ? "Material journey" : "Material journey"}</p><h2>${isZh ? "从咖啡余料，到可以被穿着和使用的东西。" : "From leftover coffee to things people can wear and use."}</h2></div><div class="visual-grid">${visualStories.map(([src, title, text]) => `<article class="visual-card"><img src="${src}" alt="${title}"><div><h3>${title}</h3><p>${text}</p></div></article>`).join("")}</div></section>
      <section class="section muted"><div class="section-title"><p class="eyebrow">Ways in</p><h2>${isZh ? "从染料、面料，到一次联名。" : "From dye and fabric to collaboration."}</h2></div><div class="grid three">${entries.map(([t, p, href]) => `<a class="panel link-panel" href="${localPath(lang, href)}"><h3>${t}</h3><p>${p}</p><span>${isZh ? "进入" : "Enter"}</span></a>`).join("")}</div></section>
    </main>`,
    lang,
    isZh ? "/zh" : "/"
  );
}

function simplePage(title, eyebrow, headline, intro, cards, lang = "en", pathName = "/") {
  return layout(
    title,
    `<main class="page"><section class="page-hero"><p class="eyebrow">${eyebrow}</p><h1>${headline}</h1><p>${intro}</p></section><section class="grid two">${cards
      .map(([cardTitle, text]) => `<article class="panel"><h2>${cardTitle}</h2><p>${text}</p></article>`)
      .join("")}</section></main>`,
    lang,
    pathName
  );
}

function solutionsPage(lang = "en", pathName = "/solutions") {
  const isZh = lang === "zh";
  const solutions = isZh
    ? [
        ["咖啡品牌", "把门店或供应链中的咖啡余料，变成员工制服、会员礼品或限定周边。"],
        ["服装品牌", "用一种有来处的棕色，开发面料、成衣和可持续胶囊系列。"],
        ["买手店 / 平台", "把咖啡、材料和产品放进同一个可售卖、可传播的主题里。"],
        ["企业 ESG 礼品", "让礼品不止被收到，也能讲清楚材料从哪里来、如何被使用。"],
        ["咖啡节 / 展会", "托特包、T 恤、工作人员服装，都可以带着咖啡的颜色出现在现场。"]
      ]
    : [
        ["Coffee brands", "Turn leftover coffee from stores or supply chains into uniforms, member gifts or limited goods."],
        ["Apparel brands", "Develop fabrics, garments and capsule collections around a brown with origin."],
        ["Retail platforms", "Place coffee, material and product inside one shoppable, shareable theme."],
        ["Corporate ESG gifts", "Make gifts that can explain where their material came from and how it was used."],
        ["Coffee festivals and exhibitions", "Totes, T-shirts and staff wear can all carry the color of coffee on site."]
      ];
  return layout(
    isZh ? "解决方案" : "Solutions",
    `<main class="page"><section class="page-hero"><p class="eyebrow">Applications</p><h1>${isZh ? "咖啡的下一种形态，可以是产品。" : "The next form of coffee can be a product."}</h1><p>${isZh ? "从门店制服、品牌面料到活动周边，咖啡余料可以进入真实的供应链和真实的使用场景。" : "From store uniforms and branded fabrics to event goods, leftover coffee can enter real supply chains and real use cases."}</p></section><section class="solution-list">${solutions
      .map(([t, p], i) => `<article class="solution-row"><span>${String(i + 1).padStart(2, "0")}</span><h2>${t}</h2><p>${p}</p></article>`)
      .join("")}</section></main>`,
    lang,
    pathName
  );
}

function productsApplicationsPage(lang = "en", pathName = "/products") {
  const isZh = lang === "zh";
  const productCards = isZh
    ? [
        ["咖啡植物染料", "来自咖啡余料的天然棕色，适合材料测试、研发和小样打色。"],
        ["纱线染色", "让颜色从线开始，进入针织、织造和长期材料线开发。"],
        ["面料染色", "适合服装品牌进行打样、系列开发和小批量生产验证。"],
        ["成衣染色", "制服、T 恤、托特包和限定产品都可以从这里开始。"],
        ["联名项目", "把咖啡来源、颜色、产品和内容传播放进同一个合作项目。"]
      ]
    : [
        ["Coffee plant dye", "A natural brown made from leftover coffee, for material tests, R&D and sample shade work."],
        ["Yarn dyeing", "Let the color begin at the thread, then move into knit, woven and long-term material lines."],
        ["Fabric dyeing", "For apparel sampling, collection development and small-batch production checks."],
        ["Garment dyeing", "Uniforms, T-shirts, totes and limited goods can start here."],
        ["Co-branded programs", "Bring coffee origin, color, product and communication into one collaboration."]
      ];
  const applicationRows = isZh
    ? [
        ["咖啡品牌", "把门店或供应链中的咖啡余料，变成员工制服、会员礼品或限定周边。"],
        ["服装品牌", "用一种有来处的棕色，开发面料、成衣和可持续胶囊系列。"],
        ["买手店 / 平台", "把咖啡、材料和产品放进同一个可售卖、可传播的主题里。"],
        ["企业 ESG 礼品", "让礼品不止被收到，也能讲清楚材料从哪里来、如何被使用。"],
        ["咖啡节 / 展会", "托特包、T 恤、工作人员服装，都可以带着咖啡的颜色出现在现场。"]
      ]
    : [
        ["Coffee brands", "Turn leftover coffee from stores or supply chains into uniforms, member gifts or limited goods."],
        ["Apparel brands", "Develop fabrics, garments and capsule collections around a brown with origin."],
        ["Retail platforms", "Place coffee, material and product inside one shoppable, shareable theme."],
        ["Corporate ESG gifts", "Make gifts that can explain where their material came from and how it was used."],
        ["Coffee festivals and exhibitions", "Totes, T-shirts and staff wear can all carry the color of coffee on site."]
      ];

  return layout(
    isZh ? "产品与应用" : "Products & Applications",
    `<main class="page"><section class="page-hero"><p class="eyebrow">${isZh ? "Products & Applications" : "Products & Applications"}</p><h1>${isZh ? "让咖啡色进入材料，也进入产品。" : "Let coffee color enter materials, then products."}</h1><p>${isZh ? "可以从染料测试开始，也可以直接进入纱线、面料、成衣染色和联名开发。" : "Start with dye testing, or move into yarn, fabric, garment dyeing and co-branded development."}</p></section><section class="grid two">${productCards
      .map(([title, text]) => `<article class="panel"><h2>${title}</h2><p>${text}</p></article>`)
      .join("")}</section><section class="section product-applications"><div class="section-title"><p class="eyebrow">Applications</p><h2>${isZh ? "这些能力可以进入不同的品牌场景。" : "These capabilities can enter different brand moments."}</h2></div><div class="solution-list">${applicationRows
      .map(([title, text], index) => `<article class="solution-row"><span>${String(index + 1).padStart(2, "0")}</span><h2>${title}</h2><p>${text}</p></article>`)
      .join("")}</div></section></main>`,
    lang,
    pathName
  );
}

function casesPage(lang = "en", pathName = "/cases") {
  const isZh = lang === "zh";
  const cases = getLocalizedCases(lang);
  const filters = [...new Set(cases.flatMap((item) => [item.category, item.clientType, item.product]))];
  return layout(
    isZh ? "案例库" : "Cases",
    `<main class="page"><section class="page-hero"><p class="eyebrow">Applications</p><h1>${isZh ? "咖啡色，可以长成很多产品。" : "One coffee brown, many product lives."}</h1><p>${isZh ? "制服、面料、托特包和活动周边，展示咖啡染色如何从材料故事进入商业产品。" : "Uniforms, fabrics, totes and event goods show how coffee dye can move from material story to commercial product."}</p></section><div class="filter-bar">${filters
      .map((f) => `<span>${f}</span>`)
      .join("")}</div><section class="grid three">${cases
      .map(
        (item) => `<article class="case-card"><img class="case-image" src="${item.image}" alt="${escapeHtml(item.title)}"><p class="eyebrow">${item.category}</p><h2>${item.title}</h2><p>${item.summary}</p><dl><div><dt>${isZh ? "客户" : "Client"}</dt><dd>${item.clientType}</dd></div><div><dt>${isZh ? "产品" : "Product"}</dt><dd>${item.product}</dd></div><div><dt>${isZh ? "材料" : "Material"}</dt><dd>${item.material}</dd></div><div><dt>${isZh ? "颜色" : "Shade"}</dt><dd>${item.color}</dd></div></dl><div class="tags">${item.tags
          .map((tag) => `<span>${tag}</span>`)
          .join("")}</div><a class="case-cta" href="${localPath(lang, `/inquiry?direction=${encodeURIComponent(item.id)}`)}">${isZh ? "查看这个方向" : "Explore this direction"}</a></article>`
      )
      .join("")}</section></main>`,
    lang,
    pathName
  );
}

function inquiryPage(lang = "en", pathName = "/inquiry", directionId = "") {
  const isZh = lang === "zh";
  const direction = getCaseDirection(directionId, lang);
  const directionNotice = direction
    ? `<div class="direction-notice"><p class="eyebrow">${isZh ? "已选择应用方向" : "Selected direction"}</p><strong>${isZh ? "你正在从这个方向开始：" : "You are starting from: "}${escapeHtml(direction.title)}</strong><p>${escapeHtml(direction.summary)}</p></div>`
    : "";
  return layout(
    isZh ? "询盘" : "Inquiry",
    `<main class="page"><section class="page-hero"><p class="eyebrow">Start a project</p><h1>${isZh ? "从一个想法开始，也从一个规格开始。" : "Begin with an idea, and a few details."}</h1><p>${isZh ? "告诉我们你想染什么、做多少、使用什么材料、希望它出现在哪里。我们会据此生成初步合作方向。" : "Tell us what you want to dye, the quantity, the material and where the product should live. We will turn that into a first collaboration direction."}</p></section>
      ${directionNotice}
      <div class="inquiry-layout"><form class="form-card" id="inquiry-form">
        <input type="hidden" name="lang" value="${lang}">
        <input type="hidden" name="direction" value="${direction ? escapeHtml(direction.title) : ""}">
        <label>${isZh ? "公司/品牌名称" : "Company / brand name"}<input name="company" required></label><label>${isZh ? "联系人" : "Contact person"}<input name="contact" required></label><label>${isZh ? "邮箱" : "Email"}<input name="email" type="email" required></label><label>${isZh ? "交付国家/地区" : "Delivery country / region"}<input name="country" required></label>
        <label>${isZh ? "客户类型" : "Customer type"}<select name="customerType"><option value="coffee-brand">${isZh ? "咖啡品牌" : "Coffee brand"}</option><option value="fashion-brand">${isZh ? "服装品牌" : "Apparel brand"}</option><option value="platform">${isZh ? "买手店 / 平台" : "Retail platform"}</option><option value="corporate">${isZh ? "企业 ESG / 礼品" : "Corporate ESG / gifts"}</option><option value="other">${isZh ? "其他" : "Other"}</option></select></label>
        <label>${isZh ? "目标产品" : "Target product"}<select name="targetProduct"><option value="dye">${isZh ? "购买染料" : "Buy dye"}</option><option value="yarn">${isZh ? "纱线染色" : "Yarn dyeing"}</option><option value="fabric">${isZh ? "面料染色" : "Fabric dyeing"}</option><option value="garment" selected>${isZh ? "成衣染色" : "Garment dyeing"}</option><option value="collaboration">${isZh ? "联名项目" : "Co-branded program"}</option></select></label>
        <label>${isZh ? "数量 / 规模" : "Quantity / scale"}<input name="quantity" placeholder="${isZh ? "例如 500 件 / 1000 米面料" : "e.g. 500 pieces / 1,000 meters of fabric"}"></label><label>${isZh ? "面料或材料需求" : "Fabric or material needs"}<input name="material" placeholder="${isZh ? "例如棉、麻、天丝、混纺" : "e.g. cotton, linen, Tencel, blends"}"></label>
        <label>${isZh ? "是否需要联名传播" : "Co-branded communication needed?"}<select name="collaboration"><option value="yes">${isZh ? "需要" : "Yes"}</option><option value="no">${isZh ? "暂不需要" : "Not yet"}</option></select></label>
        <label class="wide">${isZh ? "补充说明" : "Additional notes"}<textarea name="message"></textarea></label><button class="button primary wide">${isZh ? "提交询盘并生成初步提案" : "Submit inquiry and generate proposal"}</button><p class="form-error" id="form-error"></p>
      </form><aside class="proposal-preview"><p class="eyebrow">First direction</p><h2>${isZh ? "先把可能性写下来。" : "A first direction, written out."}</h2><div id="proposal-result"><p>${isZh ? "提交后，系统会根据你的产品、材料和联名需求，生成一份初步合作方向。" : "After submission, the system drafts a first direction from your product, material and collaboration needs."}</p></div></aside></div></main>`,
    lang,
    pathName
  );
}

async function adminPage(lang = "en", pathName = "/admin") {
  const isZh = lang === "zh";
  const leads = await readLeads();
  return layout(
    isZh ? "后台" : "Admin",
    `<main class="page"><section class="page-hero"><p class="eyebrow">Admin CRM</p><h1>${isZh ? "线索后台与合作提案管理" : "Lead dashboard and proposal management"}</h1><p>${isZh ? "第一版后台用于查看 B2B 询盘、标记客户阶段，并把自动生成的提案作为销售跟进起点。" : "Use this first dashboard to review B2B inquiries, update lead stage and turn generated proposals into sales follow-up."}</p></section><section class="admin-board" id="admin-board">${
      leads.length
        ? leads.map((lead) => renderLead(lead, lang)).join("")
        : `<p class="empty-state">${isZh ? "还没有询盘。可以先到询盘页提交一个模拟客户测试流程。" : "No inquiries yet. Submit a test lead from the inquiry page to verify the flow."}</p>`
    }</section></main>`,
    lang,
    pathName
  );
}

async function creditsPage(lang = "en", pathName = "/credits") {
  const isZh = lang === "zh";
  const credits = await fs.readFile(path.join(__dirname, "IMAGE_CREDITS.md"), "utf8");
  const items = credits
    .split("\n")
    .filter((line) => line.startsWith("- `"))
    .map((line) => {
      const file = line.match(/`([^`]+)`/)?.[1] || "";
      const source = line.match(/Source: (https?:\/\/\S+)/)?.[1] || "";
      const text = line.replace(/^- `[^`]+`: /, "").replace(/ Source: https?:\/\/\S+/, "");
      return { file, text, source };
    });

  return layout(
    isZh ? "图片来源" : "Image credits",
    `<main class="page"><section class="page-hero"><p class="eyebrow">Credits</p><h1>${isZh ? "图片来源" : "Image credits"}</h1><p>${isZh ? "网站使用的第三方素材在这里保留来源，便于后续审计和替换。" : "Third-party image sources are kept here for provenance, auditing and future replacement."}</p></section><section class="credits-list">${items
      .map((item) => `<article class="panel"><h2>${escapeHtml(item.file)}</h2><p>${escapeHtml(item.text)}</p><a class="credit-link" href="${item.source}" target="_blank" rel="noreferrer">${isZh ? "查看来源" : "View source"}</a></article>`)
      .join("")}</section></main>`,
    lang,
    pathName
  );
}

function renderLead(lead, lang = "en") {
  const labels = stageLabels[normalizeLang(lang)];
  const quantityFallback = lang === "zh" ? "数量待确认" : "Quantity TBD";
  const materialFallback = lang === "zh" ? "材料待确认" : "Material TBD";
  return `<article class="lead-card" data-lead-id="${lead.id}"><div class="lead-head"><div><p class="eyebrow">${new Date(lead.createdAt).toLocaleString(lang === "zh" ? "zh-CN" : "en-US")}</p><h2>${escapeHtml(lead.company)}</h2><p>${escapeHtml(lead.contact)} · ${escapeHtml(lead.email)} · ${escapeHtml(lead.country)}</p></div><select class="stage-select">${Object.entries(labels)
    .map(([stage, label]) => `<option value="${stage}"${lead.stage === stage ? " selected" : ""}>${label}</option>`)
    .join("")}</select></div><div class="lead-meta"><span>${escapeHtml(lead.customerType)}</span><span>${escapeHtml(lead.targetProduct)}</span><span>${escapeHtml(lead.quantity || quantityFallback)}</span><span>${escapeHtml(lead.material || materialFallback)}</span></div>${lead.message ? `<p class="lead-message">${escapeHtml(lead.message)}</p>` : ""}<pre>${escapeHtml(lead.proposal)}</pre></article>`;
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

function send(res, status, body, contentType = "text/html; charset=utf-8") {
  res.writeHead(status, { "Content-Type": contentType });
  res.end(body);
}

async function route(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === "/style.css") return send(res, 200, await fs.readFile(path.join(__dirname, "style.css"), "utf8"), "text/css; charset=utf-8");
  if (url.pathname === "/app.js") return send(res, 200, await fs.readFile(path.join(__dirname, "client.js"), "utf8"), "application/javascript; charset=utf-8");
  if (url.pathname.startsWith("/assets/")) {
    const assetPath = path.join(__dirname, url.pathname);
    if (!assetPath.startsWith(path.join(__dirname, "assets"))) return send(res, 403, "Forbidden", "text/plain; charset=utf-8");
    try {
      const asset = await fs.readFile(assetPath);
      const ext = path.extname(assetPath).toLowerCase();
      const type = ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : ext === ".png" ? "image/png" : "image/svg+xml";
      return send(res, 200, asset, type);
    } catch {
      return send(res, 404, "Asset not found", "text/plain; charset=utf-8");
    }
  }
  if (url.pathname === "/api/cases") return send(res, 200, JSON.stringify({ cases: getLocalizedCases(url.searchParams.get("lang")) }), "application/json; charset=utf-8");
  if (url.pathname === "/api/leads" && req.method === "GET") return send(res, 200, JSON.stringify({ leads: await readLeads() }), "application/json; charset=utf-8");
  if (url.pathname === "/api/leads" && req.method === "POST") {
    const input = await readBody(req);
    const missing = ["company", "contact", "email", "country", "customerType", "targetProduct"].filter((key) => !String(input[key] || "").trim());
    if (missing.length) return send(res, 400, JSON.stringify({ error: `Missing fields: ${missing.join(", ")}` }), "application/json; charset=utf-8");
    const direction = String(input.direction || "").trim();
    if (direction) {
      const directionPrefix = normalizeLang(input.lang) === "zh" ? `来源方向：${direction}` : `Source direction: ${direction}`;
      if (!String(input.message || "").includes(directionPrefix)) {
        input.message = input.message ? `${directionPrefix}\n\n${input.message}` : directionPrefix;
      }
    }
    const lead = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString(), stage: "new", proposal: generateProposal(input) };
    const leads = await readLeads();
    leads.unshift(lead);
    await writeLeads(leads);
    return send(res, 201, JSON.stringify({ lead }), "application/json; charset=utf-8");
  }
  const leadMatch = url.pathname.match(/^\/api\/leads\/([^/]+)$/);
  if (leadMatch && req.method === "PATCH") {
    const body = await readBody(req);
    const leads = await readLeads();
    const index = leads.findIndex((lead) => lead.id === leadMatch[1]);
    if (index === -1) return send(res, 404, JSON.stringify({ error: "Lead not found" }), "application/json; charset=utf-8");
    if (!validStages.includes(body.stage)) return send(res, 400, JSON.stringify({ error: "Invalid stage" }), "application/json; charset=utf-8");
    leads[index].stage = body.stage;
    await writeLeads(leads);
    return send(res, 200, JSON.stringify({ lead: leads[index] }), "application/json; charset=utf-8");
  }

  const lang = url.pathname === "/zh" || url.pathname.startsWith("/zh/") ? "zh" : "en";
  const pagePath = lang === "zh" ? url.pathname.replace(/^\/zh/, "") || "/" : url.pathname;

  if (pagePath === "/") return send(res, 200, homePage(lang));
  if (pagePath === "/products") return send(res, 200, productsApplicationsPage(lang, url.pathname));
  if (pagePath === "/solutions") return send(res, 200, solutionsPage(lang, url.pathname));
  if (pagePath === "/cases") return send(res, 200, casesPage(lang, url.pathname));
  if (pagePath === "/inquiry") return send(res, 200, inquiryPage(lang, url.pathname, url.searchParams.get("direction") || ""));
  if (pagePath === "/admin") return send(res, 200, await adminPage(lang, url.pathname));
  if (pagePath === "/credits") return send(res, 200, await creditsPage(lang, url.pathname));
  send(
    res,
    404,
    layout(
      lang === "zh" ? "未找到" : "Not found",
      `<main class="page"><h1>${lang === "zh" ? "页面不存在" : "Page not found"}</h1><p><a href="${localPath(lang, "/")}">${lang === "zh" ? "返回首页" : "Back to home"}</a></p></main>`,
      lang,
      url.pathname
    )
  );
}

function handler(req, res) {
  route(req, res).catch((error) => {
    console.error(error);
    send(res, 500, JSON.stringify({ error: "Internal server error" }), "application/json; charset=utf-8");
  });
}

if (require.main === module) {
  http.createServer(handler).listen(PORT, HOST, () => {
    console.log(`Coffee Dye B2B app running at http://${HOST}:${PORT}`);
  });
}

module.exports = handler;
