using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using AiWebsiteBuilder.Api.Contracts;
using AiWebsiteBuilder.Api.Options;
using Microsoft.Extensions.Options;

namespace AiWebsiteBuilder.Api.Services;

public sealed partial class AiSiteGenerationService : IAiSiteGenerationService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        PropertyNameCaseInsensitive = true
    };

    private static readonly HashSet<string> AllowedIcons = new(StringComparer.OrdinalIgnoreCase)
    {
        "factory",
        "cpu",
        "bot",
        "chart",
        "shield",
        "gear",
        "bolt",
        "network",
        "clock",
        "spark",
        "message",
        "check"
    };

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IReadOnlyDictionary<string, BlockCatalogItem> _blockCatalog;
    private readonly IReadOnlyDictionary<string, IndustryProfileItem> _industryProfiles;
    private readonly IOptions<AiSiteGeneratorOptions> _options;
    private readonly ILogger<AiSiteGenerationService> _logger;

    public AiSiteGenerationService(
        IHttpClientFactory httpClientFactory,
        IBlockCatalogProvider blockCatalogProvider,
        IIndustryProfileProvider industryProfileProvider,
        IOptions<AiSiteGeneratorOptions> options,
        ILogger<AiSiteGenerationService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _blockCatalog = blockCatalogProvider.Catalog;
        _industryProfiles = industryProfileProvider.Profiles;
        _options = options;
        _logger = logger;
    }

    public async Task<SiteGenerationResponse> GenerateAsync(
        SiteGenerationRequest request,
        CancellationToken cancellationToken)
    {
        _logger.LogInformation(
            "Generating AI site. Mode: {Mode}. Prompt: {Prompt}",
            _options.Value.Mode,
            request.Prompt);

        var mode = _options.Value.Mode.Trim().ToLowerInvariant();
        var brief = ResolveSiteBrief(request.Prompt, request.ProfileOverride);

        _logger.LogInformation(
            "Resolved site brief. Industry: {Industry}. Profile: {ProfileId}. SiteType: {SiteType}. Goal: {Goal}",
            brief.ResolvedIndustry,
            brief.Profile.Id,
            brief.SiteType,
            brief.PrimaryGoal);

        return mode is "openaicompatible" or "openai-compatible"
            ? await GenerateWithOpenAiCompatibleAsync(request, brief, cancellationToken)
            : GenerateRuleBased(request, brief);
    }

    private SiteGenerationResponse GenerateRuleBased(
        SiteGenerationRequest request,
        SiteBrief brief)
    {
        var prompt = brief.NormalizedPrompt;
        var title = BuildSiteTitle(prompt);
        var theme = ResolveTheme(request.Style, null, brief.Profile);
        var selections = SelectBlockChoices(prompt, brief);
        var plans = selections
            .Select((selection, index) => BuildRuleBasedPlan(selection, prompt, title, theme.Density, index, brief))
            .ToArray();

        var response = BuildResponse(
            title,
            $"已根据“{prompt}”自动选择 {string.Join(" / ", selections.Select(selection => selection.Type))} 等区块生成页面草稿。",
            theme,
            "rule-based",
            plans,
            brief);

        LogGeneratedOutput("rule-based", response);
        return response;
    }

    private async Task<SiteGenerationResponse> GenerateWithOpenAiCompatibleAsync(
        SiteGenerationRequest request,
        SiteBrief brief,
        CancellationToken cancellationToken)
    {
        var options = _options.Value;
        if (string.IsNullOrWhiteSpace(options.BaseUrl) ||
            string.IsNullOrWhiteSpace(options.ApiKey) ||
            string.IsNullOrWhiteSpace(options.Model))
        {
            throw new InvalidOperationException(
                "AiGenerator 配置不完整，请设置 BaseUrl、ApiKey 和 Model。");
        }

        var client = _httpClientFactory.CreateClient(nameof(AiSiteGenerationService));
        client.BaseAddress = new Uri(EnsureTrailingSlash(options.BaseUrl));
        client.Timeout = TimeSpan.FromSeconds(Math.Max(10, options.TimeoutSeconds));
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", options.ApiKey);

        var completionRequest = new OpenAiCompatibleRequest(
            options.Model,
            [
                new OpenAiCompatibleMessage("system", BuildSystemPrompt(brief)),
                new OpenAiCompatibleMessage("user", BuildUserPrompt(request, brief))
            ],
            0.7m);

        using var response = await client.PostAsJsonAsync(
            "chat/completions",
            completionRequest,
            JsonOptions,
            cancellationToken);

        var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning(
                "OpenAI-compatible site generation failed with status {StatusCode}: {ResponseBody}",
                response.StatusCode,
                responseBody);

            throw new HttpRequestException(
                "调用 AI 服务失败，请检查模型配置或稍后重试。",
                null,
                response.StatusCode);
        }

        var completion = JsonSerializer.Deserialize<OpenAiCompatibleResponse>(
            responseBody,
            JsonOptions);

        var rawContent = completion?.Choices?.FirstOrDefault()?.Message?.Content;
        if (string.IsNullOrWhiteSpace(rawContent))
        {
            throw new InvalidOperationException("AI 服务没有返回可用内容。");
        }

        _logger.LogInformation("AI raw completion content: {RawContent}", rawContent);

        var jsonPayload = ExtractJsonObject(rawContent);
        var generatedLayout = JsonSerializer.Deserialize<GeneratedLayoutPayload>(
            jsonPayload,
            JsonOptions);

        if (generatedLayout is null)
        {
            throw new InvalidOperationException("AI 返回结果格式不正确。");
        }

        var title = string.IsNullOrWhiteSpace(generatedLayout.Title)
            ? BuildSiteTitle(request.Prompt)
            : generatedLayout.Title.Trim();

        var theme = ResolveTheme(request.Style, generatedLayout.Theme, brief.Profile);
        var plans = BuildPlansFromGeneratedLayout(generatedLayout, request, title, theme.Density, brief);

        var generatedResponse = BuildResponse(
            title,
            string.IsNullOrWhiteSpace(generatedLayout.Summary)
                ? $"已根据“{NormalizeWhitespace(request.Prompt)}”生成页面草稿。"
                : generatedLayout.Summary.Trim(),
            theme,
            "openai-compatible",
            plans,
            brief);

        LogGeneratedOutput("openai-compatible", generatedResponse);
        return generatedResponse;
    }

    private SiteGenerationResponse BuildResponse(
        string title,
        string summary,
        ThemeDefinitionResponse theme,
        string source,
        IReadOnlyList<BlockPlan> plans,
        SiteBrief brief)
    {
        var normalizedPlans = AlignSiteHeaderNavigation(
            NormalizePlanOrder(plans),
            brief);

        return new SiteGenerationResponse
        {
            Title = title,
            Summary = summary,
            ResolvedIndustry = brief.ResolvedIndustry,
            ResolvedProfileId = brief.Profile.Id,
            SiteType = brief.SiteType,
            PrimaryGoal = brief.PrimaryGoal,
            Theme = theme,
            Source = source,
            Blocks = normalizedPlans
                .Select(ToSelectedBlockResponse)
                .ToArray()
        };
    }

    private BlockPlan[] BuildPlansFromGeneratedLayout(
        GeneratedLayoutPayload layout,
        SiteGenerationRequest request,
        string siteTitle,
        string density,
        SiteBrief brief)
    {
        var prompt = NormalizeWhitespace(request.Prompt);

        var requestedPlans = layout.Blocks?
            .Where(block => block is not null)
            .Select((block, index) => BuildGeneratedPlan(block!, prompt, siteTitle, density, index, brief))
            .Where(plan => plan is not null)
            .Cast<BlockPlan>()
            .ToList() ?? [];

        if (ShouldIncludeSiteChrome(prompt))
        {
            EnsureRequiredBlock(
                requestedPlans,
                new SelectedBlockChoice(
                    "site-header",
                    "完整网站通常需要页头导航来承接品牌和主导航。"),
                prompt,
                siteTitle,
                density,
                brief);
        }

        EnsureRequiredBlock(
            requestedPlans,
            new SelectedBlockChoice(
                "hero",
                "首页必须有一个首屏区块，用来承接标题、定位和主转化按钮。"),
            prompt,
            siteTitle,
            density,
            brief);

        EnsureRequiredBlock(
            requestedPlans,
            new SelectedBlockChoice(
                "contact-cta",
                "页面需要一个明确的下一步动作，因此保留联系转化区块。"),
            prompt,
            siteTitle,
            density,
            brief);

        if (ShouldIncludeSiteChrome(prompt))
        {
            EnsureRequiredBlock(
                requestedPlans,
                new SelectedBlockChoice(
                    "site-footer",
                    "完整网站通常需要页脚信息来承接版权、补充链接和底部联系方式。"),
                prompt,
                siteTitle,
                density,
                brief);
        }

        return requestedPlans
            .Where(plan => _blockCatalog.ContainsKey(plan.Type))
            .Where(plan => IsBlockAllowedForProfile(plan.Type, brief.Profile.Id))
            .ToArray();
    }

    private BlockPlan? BuildGeneratedPlan(
        GeneratedBlockPayload block,
        string prompt,
        string siteTitle,
        string density,
        int index,
        SiteBrief brief)
    {
        var type = NormalizeBlockType(block.Type);
        if (type is null)
        {
            return null;
        }

        if (!IsBlockAllowedForProfile(type, brief.Profile.Id))
        {
            return null;
        }

        var fallback = BuildRuleBasedPlan(
            new SelectedBlockChoice(type, _blockCatalog[type].AiHint),
            prompt,
            siteTitle,
            density,
            index,
            brief);

        var items = block.Items?.Where(item => !string.IsNullOrWhiteSpace(item))
            .Select(item => item.Trim())
            .Take(6)
            .ToArray() ?? fallback.Items;

        return fallback with
        {
            Title = string.IsNullOrWhiteSpace(block.Title) ? fallback.Title : block.Title.Trim(),
            Body = string.IsNullOrWhiteSpace(block.Body) ? fallback.Body : block.Body.Trim(),
            Items = items,
            NavigationItems = type.Equals("site-header", StringComparison.OrdinalIgnoreCase)
                ? NormalizeNavigationItems(block.NavigationItems, items, fallback.NavigationItems)
                : fallback.NavigationItems,
            Image = NormalizeImage(block.Image, fallback.Image),
            ItemImages = NormalizeItemImages(block.ItemImages, fallback.ItemImages),
            Icon = NormalizeIcon(block.Icon, fallback.Icon),
            ItemIcons = NormalizeItemIcons(block.ItemIcons, fallback.ItemIcons),
            PrimaryAction = string.IsNullOrWhiteSpace(block.PrimaryAction)
                ? fallback.PrimaryAction
                : block.PrimaryAction.Trim(),
            SecondaryAction = string.IsNullOrWhiteSpace(block.SecondaryAction)
                ? fallback.SecondaryAction
                : block.SecondaryAction.Trim(),
            Variant = NormalizeVariant(type, block.Variant, fallback.Variant, brief.Profile),
            Density = string.IsNullOrWhiteSpace(block.Density)
                ? fallback.Density
                : block.Density.Trim(),
            Reason = string.IsNullOrWhiteSpace(block.Reason)
                ? fallback.Reason
                : block.Reason.Trim(),
            Order = block.Order > 0 ? block.Order : fallback.Order
        };
    }

    private void EnsureRequiredBlock(
        ICollection<BlockPlan> plans,
        SelectedBlockChoice requiredSelection,
        string prompt,
        string siteTitle,
        string density,
        SiteBrief brief)
    {
        if (plans.Any(plan => string.Equals(plan.Type, requiredSelection.Type, StringComparison.OrdinalIgnoreCase)))
        {
            return;
        }

        plans.Add(BuildRuleBasedPlan(requiredSelection, prompt, siteTitle, density, plans.Count, brief));
    }

    private IReadOnlyList<SelectedBlockChoice> SelectBlockChoices(string prompt, SiteBrief brief)
    {
        var selections = new List<SelectedBlockChoice>();

        if (ShouldIncludeSiteChrome(prompt))
        {
            AddSelection(
                selections,
                "site-header",
                "完整网站通常需要页头导航来承接品牌信息、导航和顶部行动按钮。");
        }

        AddSelection(
            selections,
            "hero",
            "所有页面都需要一个首屏区块来承接标题、定位和主转化按钮。");

        if (ContainsAny(prompt, "品牌", "客户", "合作", "信任"))
        {
            AddSelection(
                selections,
                "logo-cloud",
                "需求中提到了品牌、客户或信任背书，因此加入品牌墙区块。");
        }

        if (ContainsAny(prompt, "说明", "介绍", "文字", "文案", "段落"))
        {
            AddSelection(
                selections,
                "text-section",
                "需求需要一段独立的说明性文字，因此加入基础文字区块。");
        }

        if (ContainsAny(prompt, "图文", "配图", "图片说明", "图文介绍"))
        {
            AddSelection(
                selections,
                "text-media",
                "需求强调图文结合说明，因此加入左文右图基础区块。");
        }

        if (ContainsAny(prompt, "左图右文", "图文穿插", "案例配图"))
        {
            AddSelection(
                selections,
                "media-text",
                "需求适合图片先行、文字补充，因此加入左图右文基础区块。");
        }

        if (ContainsAny(prompt, "留白", "分隔", "过渡"))
        {
            AddSelection(
                selections,
                "divider-spacer",
                "需求需要内容过渡或留白分隔，因此加入辅助分隔区块。");
        }

        if (ContainsAny(prompt, "产品", "功能", "科技", "saas", "平台", "系统", "官网"))
        {
            AddSelection(
                selections,
                "feature-grid",
                "需求强调产品、功能或官网信息，因此加入功能模块区块。");
        }

        if (ContainsAny(prompt, "数据", "效率", "提升", "结果", "工业", "自动化", "指标"))
        {
            AddSelection(
                selections,
                "stats-strip",
                "需求涉及数据、效率或工业结果表达，因此加入指标条区块。");
        }

        if (ContainsAny(prompt, "流程", "服务", "实施", "交付", "定制"))
        {
            AddSelection(
                selections,
                "process-steps",
                "需求涉及服务流程、实施步骤或交付过程，因此加入流程步骤区块。");
        }

        if (ContainsAny(prompt, "案例", "项目", "作品"))
        {
            AddSelection(
                selections,
                "showcase-grid",
                "需求明确提到案例或项目展示，因此加入案例展示区块。");
        }

        if (ContainsAny(prompt, "评价", "反馈", "口碑", "客户评价"))
        {
            AddSelection(
                selections,
                "testimonial-grid",
                "需求需要客户反馈或信任增强内容，因此加入客户评价区块。");
        }

        if (ContainsAny(prompt, "价格", "报价", "套餐", "订阅"))
        {
            AddSelection(
                selections,
                "pricing-grid",
                "需求包含价格或套餐信息，因此加入价格方案区块。");
        }

        if (ContainsAny(prompt, "faq", "常见问题", "疑问", "问题"))
        {
            AddSelection(
                selections,
                "faq-list",
                "需求需要回答常见疑问，因此加入常见问题区块。");
        }

        if (ContainsAny(prompt, "团队", "关于我们", "成员", "顾问"))
        {
            AddSelection(
                selections,
                "team-grid",
                "需求提到团队或关于我们内容，因此加入团队介绍区块。");
        }

        if (!selections.Any(selection => selection.Type.Equals("feature-grid", StringComparison.OrdinalIgnoreCase)))
        {
            AddSelection(
                selections,
                "feature-grid",
                "大多数页面都需要一个清晰的能力说明区块，因此补充功能模块。");
        }

        if (selections.Count < 4)
        {
            AddSelection(
                selections,
                "process-steps",
                "为了让页面结构更完整，系统补充了流程步骤区块。");
        }

        AddSelection(
            selections,
            "contact-cta",
            "所有页面都需要明确的下一步动作，因此加入联系转化区块。");

        if (ShouldIncludeSiteChrome(prompt))
        {
            AddSelection(
                selections,
                "site-footer",
                "完整网站通常需要页脚信息来承接版权、补充链接和底部联系方式。");
        }

        return ApplyProfileSelectionRules(selections, brief.Profile);
    }

    private static void AddSelection(
        ICollection<SelectedBlockChoice> selections,
        string type,
        string reason)
    {
        if (selections.Any(selection => selection.Type.Equals(type, StringComparison.OrdinalIgnoreCase)))
        {
            return;
        }

        selections.Add(new SelectedBlockChoice(type, reason));
    }

    private BlockPlan BuildRuleBasedPlan(
        SelectedBlockChoice selection,
        string prompt,
        string siteTitle,
        string density,
        int index,
        SiteBrief brief)
    {
        var variant = SelectVariant(selection.Type, prompt, brief.Profile);

        var plan = selection.Type switch
        {
            "site-header" => new BlockPlan(
                "site-header",
                index,
                variant,
                "compact",
                siteTitle,
                "工业自动化与数字化升级解决方案",
                ["首页", "解决方案", "案例", "团队", "联系"],
                null,
                [],
                "预约咨询",
                null,
                selection.Reason),
            "heading-only" => new BlockPlan(
                "heading-only",
                index,
                variant,
                density,
                "在这里输入标题",
                string.Empty,
                [],
                null,
                [],
                null,
                null,
                selection.Reason),
            "paragraph-only" => new BlockPlan(
                "paragraph-only",
                index,
                variant,
                density,
                "正文块",
                "在这里输入一段说明文字，适合手动设计页面时补充描述、介绍或提示内容。",
                [],
                null,
                [],
                null,
                null,
                selection.Reason),
            "single-image" => new BlockPlan(
                "single-image",
                index,
                variant,
                density,
                "图片说明",
                "用于放置一张独立图片，可搭配简短说明文字。",
                [],
                null,
                [],
                null,
                null,
                selection.Reason),
            "__unused-image-text-stack" => new BlockPlan(
                "image-text-stack",
                index,
                variant,
                density,
                "图文卡片",
                "适合放置一张图片和一段简短说明，作为轻量图文内容使用。",
                [],
                null,
                [],
                null,
                null,
                selection.Reason),
            "button-group" => new BlockPlan(
                "button-group",
                index,
                variant,
                "compact",
                "按钮组",
                string.Empty,
                ["立即咨询", "查看详情"],
                null,
                [],
                "立即咨询",
                "查看详情",
                selection.Reason),
            "button" => new BlockPlan(
                "button",
                index,
                variant,
                "compact",
                "按钮",
                "#contact",
                [],
                null,
                [],
                "立即咨询",
                null,
                selection.Reason),
            "icon-button" => new BlockPlan(
                "icon-button",
                index,
                variant,
                "compact",
                "图标按钮",
                "#contact",
                [],
                "message",
                [],
                "联系顾问",
                null,
                selection.Reason),
            "link-inline" => new BlockPlan(
                "link-inline",
                index,
                variant,
                "compact",
                "链接",
                "#content",
                [],
                null,
                [],
                "查看详情",
                null,
                selection.Reason),
            "layout-2col" => new BlockPlan(
                "layout-2col",
                index,
                variant,
                density,
                "双列布局",
                "将区块拖到这里，作为手动排版容器使用。",
                ["左侧区域", "右侧区域"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "layout-3col" => new BlockPlan(
                "layout-3col",
                index,
                variant,
                density,
                "三列布局",
                "将区块拖到这里，作为手动排版容器使用。",
                ["第一列", "第二列", "第三列"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "__unused-quote" => new BlockPlan(
                "quote",
                index,
                variant,
                density,
                "引言署名",
                "一句值得被强调的观点、评价或品牌主张，会在这里更醒目地呈现出来。",
                [],
                null,
                [],
                null,
                null,
                selection.Reason),
            "__unused-list-block" => new BlockPlan(
                "list-block",
                index,
                variant,
                density,
                "列表说明",
                "适合放卖点、步骤、规则或服务范围说明。",
                ["列表项一", "列表项二", "列表项三"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "__unused-gallery-grid" => new BlockPlan(
                "gallery-grid",
                index,
                variant,
                density,
                "图片画廊",
                "适合补充多张图片，作为手动设计页面时的纯视觉区块。",
                ["画廊一", "画廊二", "画廊三"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "card-basic" => new BlockPlan(
                "card-basic",
                index,
                variant,
                density,
                "基础卡片",
                "适合放置标题、描述和一个动作按钮，作为可自由复用的信息卡片。",
                [],
                null,
                [],
                "了解更多",
                null,
                selection.Reason),
            "image-text-stack" => new BlockPlan(
                "image-text-stack",
                index,
                variant,
                density,
                "图文卡片",
                "适合放置一张图片和一段简短说明，作为轻量图文内容使用。",
                [],
                null,
                [],
                null,
                null,
                selection.Reason),
            "quote" => new BlockPlan(
                "quote",
                index,
                variant,
                density,
                "引言署名",
                "一句值得被强调的观点、评价或品牌主张，会在这里更醒目地呈现出来。",
                [],
                null,
                [],
                null,
                null,
                selection.Reason),
            "list-block" => new BlockPlan(
                "list-block",
                index,
                variant,
                density,
                "列表说明",
                "适合放卖点、步骤、规则或服务范围说明。",
                ["列表项一", "列表项二", "列表项三"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "gallery-grid" => new BlockPlan(
                "gallery-grid",
                index,
                variant,
                density,
                "图片画廊",
                "适合补充多张图片，作为手动设计页面时的纯视觉区块。",
                ["画廊一", "画廊二", "画廊三"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "form-basic" => new BlockPlan(
                "form-basic",
                index,
                variant,
                density,
                "联系表单",
                "适合手动设计联系、预约或收集需求的轻量表单区域。",
                ["姓名", "电话", "需求说明"],
                null,
                [],
                "立即提交",
                null,
                selection.Reason),
            "contact-info" => new BlockPlan(
                "contact-info",
                index,
                variant,
                density,
                "联系方式",
                "适合补充电话、邮箱、地址和营业时间等联系信息。",
                ["电话：400-000-0000", "邮箱：hello@example.com", "地址：上海市静安区示例路 88 号"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "map-block" => new BlockPlan(
                "map-block",
                index,
                variant,
                density,
                "到店位置",
                "适合展示地理位置、导航说明或到达方式。",
                [],
                null,
                [],
                null,
                null,
                selection.Reason),
            "stat-basic" => new BlockPlan(
                "stat-basic",
                index,
                variant,
                "compact",
                "98%",
                "满意度",
                [],
                null,
                [],
                null,
                null,
                selection.Reason),
            "text-section" => new BlockPlan(
                "text-section",
                index,
                variant,
                density,
                "补充说明",
                "这一段用于放置简洁说明文字，承接前后内容，补充用户理解页面所需的信息。",
                ["支持模块化编辑", "适合补充文案说明"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "text-media" => new BlockPlan(
                "text-media",
                index,
                variant,
                density,
                "图文介绍",
                "适合放一段带配图的说明内容，用来解释产品能力、方案结构或业务场景。",
                ["图文配合更容易建立理解", "适合产品说明和公司介绍"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "media-text" => new BlockPlan(
                "media-text",
                index,
                variant,
                density,
                "内容说明",
                "适合用图片先建立视觉感受，再用文字补充重点信息和业务解释。",
                ["适合穿插到长页面中", "可用来打破重复布局节奏"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "divider-spacer" => new BlockPlan(
                "divider-spacer",
                index,
                variant,
                "compact",
                "内容分隔",
                string.Empty,
                [],
                null,
                [],
                null,
                null,
                selection.Reason),
            "hero" => new BlockPlan(
                "hero",
                index,
                variant,
                density,
                BuildHeroTitle(prompt, siteTitle),
                BuildHeroDescription(prompt),
                ["立即咨询", "查看模块"],
                "spark",
                ["factory", "cpu", "shield"],
                "立即咨询",
                "查看模块",
                selection.Reason),
            "logo-cloud" => new BlockPlan(
                "logo-cloud",
                index,
                variant,
                density,
                "合作品牌",
                "把你服务过的客户、合作伙伴或生态品牌放在这里。",
                ["NEXA", "VECTOR", "ORBIT", "GRIDLINE", "FOCUS LAB"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "feature-grid" => new BlockPlan(
                "feature-grid",
                index,
                variant,
                density,
                "核心能力",
                "适合展示产品能力、服务模块和关键卖点。",
                BuildFeatureItems(prompt),
                null,
                ["cpu", "bolt", "network", "bot", "gear", "shield"],
                null,
                null,
                selection.Reason),
            "stats-strip" => new BlockPlan(
                "stats-strip",
                index,
                variant,
                density,
                "关键指标",
                "适合强调结果、效率和业务数据。",
                BuildStatsItems(prompt),
                null,
                ["chart", "clock", "check", "bolt"],
                null,
                null,
                selection.Reason),
            "process-steps" => new BlockPlan(
                "process-steps",
                index,
                variant,
                density,
                "交付流程",
                "让访客快速理解你的工作方式和项目推进节奏。",
                ["需求梳理", "方案确认", "上线交付"],
                null,
                ["message", "gear", "check"],
                null,
                null,
                selection.Reason),
            "showcase-grid" => new BlockPlan(
                "showcase-grid",
                index,
                variant,
                density,
                "案例展示",
                "用案例、场景或产品页面证明你的能力。",
                ["项目案例 A", "项目案例 B", "项目案例 C"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "testimonial-grid" => new BlockPlan(
                "testimonial-grid",
                index,
                variant,
                density,
                "客户评价",
                "加入评价可以增强信任感和成交效率。",
                ["交付效率很高，页面质量超预期。", "需求理解准确，沟通成本很低。", "上线后转化效果明显提升。"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "pricing-grid" => new BlockPlan(
                "pricing-grid",
                index,
                variant,
                density,
                "套餐方案",
                "适合展示标准化服务、价格层级和功能差异。",
                ["基础版", "专业版", "企业版"],
                null,
                [],
                "咨询方案",
                null,
                selection.Reason),
            "faq-list" => new BlockPlan(
                "faq-list",
                index,
                variant,
                density,
                "常见问题",
                "把客户最常问的顾虑提前解释清楚。",
                ["多久能上线？", "是否支持定制？", "后续是否提供维护？"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "team-grid" => new BlockPlan(
                "team-grid",
                index,
                variant,
                density,
                "团队介绍",
                "适合展示核心成员、顾问背景和专业分工。",
                ["策略负责人", "设计负责人", "交付负责人"],
                null,
                [],
                null,
                null,
                selection.Reason),
            "contact-cta" => new BlockPlan(
                "contact-cta",
                index,
                variant,
                density,
                "开始对接业务",
                "把下一步动作放在这里，比如表单、电话、微信或预约演示。",
                ["立即联系"],
                "message",
                [],
                "立即联系",
                null,
                selection.Reason),
            "site-footer" => new BlockPlan(
                "site-footer",
                index,
                variant,
                "compact",
                siteTitle,
                "版权所有 2026，聚焦工业自动化、产线数字化与设备协同升级。",
                ["解决方案", "案例中心", "服务支持", "隐私政策"],
                null,
                [],
                "获取方案",
                null,
                selection.Reason),
            _ => new BlockPlan(
                "feature-grid",
                index,
                "three-column",
                density,
                "核心能力",
                "适合展示产品能力、服务模块和关键卖点。",
                BuildFeatureItems(prompt),
                null,
                ["cpu", "bolt", "network", "bot", "gear", "shield"],
                null,
                null,
                selection.Reason)
        };

        return ApplyRuleBasedMedia(ApplyProfilePlanOverrides(plan, brief.Profile));
    }

    private ThemeDefinitionResponse ResolveTheme(
        string requestedStyle,
        GeneratedThemePayload? generatedTheme,
        IndustryProfileItem profile)
    {
        var normalizedStyle = string.IsNullOrWhiteSpace(requestedStyle)
            ? "auto-industry"
            : requestedStyle.Trim().ToLowerInvariant();
        var preset = normalizedStyle is "auto-industry" or "flat-blue-industrial"
            ? profile.ThemePreset.Trim().ToLowerInvariant()
            : normalizedStyle;

        var baseTheme = preset switch
        {
            "warm-romance-editorial" => CreateWarmRomanceTheme(),
            "clean-trust-blue" => CreateCleanTrustTheme(),
            "lifestyle-brand-bright" => CreateLifestyleBrandTheme(),
            "hospitality-amber-soft" => CreateHospitalityTheme(),
            "editorial-neutral-focus" => CreateEditorialNeutralTheme(),
            "flat-blue-industrial" => CreateBlueTheme(),
            _ => CreateBlueTheme()
        };

        if (generatedTheme is null)
        {
            return baseTheme;
        }

        return new ThemeDefinitionResponse
        {
            ThemeId = string.IsNullOrWhiteSpace(generatedTheme.ThemeId)
                ? baseTheme.ThemeId
                : generatedTheme.ThemeId.Trim(),
            Name = string.IsNullOrWhiteSpace(generatedTheme.Name)
                ? baseTheme.Name
                : generatedTheme.Name.Trim(),
            PrimaryColor = NormalizeThemeColor(generatedTheme.PrimaryColor, baseTheme.PrimaryColor),
            PrimaryTextColor = NormalizeThemeColor(generatedTheme.PrimaryTextColor, baseTheme.PrimaryTextColor),
            BackgroundColor = NormalizeThemeColor(generatedTheme.BackgroundColor, baseTheme.BackgroundColor),
            SurfaceColor = NormalizeThemeColor(generatedTheme.SurfaceColor, baseTheme.SurfaceColor),
            SurfaceMutedColor = NormalizeThemeColor(generatedTheme.SurfaceMutedColor, baseTheme.SurfaceMutedColor),
            TextColor = NormalizeThemeColor(generatedTheme.TextColor, baseTheme.TextColor),
            TextMutedColor = NormalizeThemeColor(generatedTheme.TextMutedColor, baseTheme.TextMutedColor),
            BorderColor = NormalizeThemeColor(generatedTheme.BorderColor, baseTheme.BorderColor),
            Density = NormalizeDensity(generatedTheme.Density, baseTheme.Density)
        };
    }

    private static ThemeDefinitionResponse CreateBlueTheme()
    {
        return new ThemeDefinitionResponse
        {
            ThemeId = "flat-blue-industrial",
            Name = "Flat Blue Industrial",
            PrimaryColor = "#2563eb",
            PrimaryTextColor = "#eff6ff",
            BackgroundColor = "#eef3f9",
            SurfaceColor = "#ffffff",
            SurfaceMutedColor = "#f8fbff",
            TextColor = "#0f172a",
            TextMutedColor = "#64748b",
            BorderColor = "rgba(51, 65, 85, 0.12)",
            Density = "comfortable"
        };
    }

    private static ThemeDefinitionResponse CreateWarmRomanceTheme()
    {
        return new ThemeDefinitionResponse
        {
            ThemeId = "warm-romance-editorial",
            Name = "Warm Romance Editorial",
            PrimaryColor = "#c27a86",
            PrimaryTextColor = "#fff8f7",
            BackgroundColor = "#f8f2ef",
            SurfaceColor = "#fffdfb",
            SurfaceMutedColor = "#f5e9e6",
            TextColor = "#2f2430",
            TextMutedColor = "#7f6871",
            BorderColor = "rgba(194, 122, 134, 0.18)",
            Density = "airy"
        };
    }

    private static ThemeDefinitionResponse CreateCleanTrustTheme()
    {
        return new ThemeDefinitionResponse
        {
            ThemeId = "clean-trust-blue",
            Name = "Clean Trust Blue",
            PrimaryColor = "#2563eb",
            PrimaryTextColor = "#eff6ff",
            BackgroundColor = "#f4f8fc",
            SurfaceColor = "#ffffff",
            SurfaceMutedColor = "#eef5fb",
            TextColor = "#10233f",
            TextMutedColor = "#5f748f",
            BorderColor = "rgba(37, 99, 235, 0.12)",
            Density = "comfortable"
        };
    }

    private static ThemeDefinitionResponse CreateLifestyleBrandTheme()
    {
        return new ThemeDefinitionResponse
        {
            ThemeId = "lifestyle-brand-bright",
            Name = "Lifestyle Brand Bright",
            PrimaryColor = "#d97706",
            PrimaryTextColor = "#fff9ed",
            BackgroundColor = "#fbf8f3",
            SurfaceColor = "#ffffff",
            SurfaceMutedColor = "#f7efe4",
            TextColor = "#261c16",
            TextMutedColor = "#7b6758",
            BorderColor = "rgba(217, 119, 6, 0.14)",
            Density = "comfortable"
        };
    }

    private static ThemeDefinitionResponse CreateHospitalityTheme()
    {
        return new ThemeDefinitionResponse
        {
            ThemeId = "hospitality-amber-soft",
            Name = "Hospitality Amber Soft",
            PrimaryColor = "#b7791f",
            PrimaryTextColor = "#fffaf0",
            BackgroundColor = "#f7f2ea",
            SurfaceColor = "#fffdf8",
            SurfaceMutedColor = "#f2eadf",
            TextColor = "#2f2418",
            TextMutedColor = "#7b6a57",
            BorderColor = "rgba(183, 121, 31, 0.16)",
            Density = "airy"
        };
    }

    private static ThemeDefinitionResponse CreateEditorialNeutralTheme()
    {
        return new ThemeDefinitionResponse
        {
            ThemeId = "editorial-neutral-focus",
            Name = "Editorial Neutral Focus",
            PrimaryColor = "#0f172a",
            PrimaryTextColor = "#f8fafc",
            BackgroundColor = "#f6f5f2",
            SurfaceColor = "#ffffff",
            SurfaceMutedColor = "#efede7",
            TextColor = "#111827",
            TextMutedColor = "#6b7280",
            BorderColor = "rgba(17, 24, 39, 0.12)",
            Density = "comfortable"
        };
    }

    private SelectedBlockResponse ToSelectedBlockResponse(BlockPlan plan)
    {
        var metadata = _blockCatalog[plan.Type];

        return new SelectedBlockResponse
        {
            Type = metadata.Id,
            Order = plan.Order,
            Label = metadata.Label,
            Category = metadata.Category,
            Description = metadata.Description,
            Reason = plan.Reason,
            Variant = plan.Variant,
            Density = plan.Density,
            Title = plan.Title,
            Body = plan.Body,
            Items = plan.Items,
            NavigationItems = plan.NavigationItems ?? BuildNavigationItemsFromLabels(plan.Items),
            Image = plan.Image,
            ItemImages = plan.ItemImages ?? [],
            Icon = plan.Icon,
            ItemIcons = plan.ItemIcons,
            PrimaryAction = plan.PrimaryAction,
            SecondaryAction = plan.SecondaryAction
        };
    }

    private static string NormalizeThemeColor(string? candidate, string fallback)
    {
        if (string.IsNullOrWhiteSpace(candidate))
        {
            return fallback;
        }

        var trimmed = candidate.Trim();
        return ThemeColorRegex().IsMatch(trimmed) ? trimmed : fallback;
    }

    private static string NormalizeDensity(string? candidate, string fallback)
    {
        if (string.IsNullOrWhiteSpace(candidate))
        {
            return fallback;
        }

        var trimmed = candidate.Trim().ToLowerInvariant();
        return trimmed is "compact" or "comfortable" or "airy"
            ? trimmed
            : fallback;
    }

    private static string? NormalizeIcon(string? candidate, string? fallback)
    {
        if (string.IsNullOrWhiteSpace(candidate))
        {
          return fallback;
        }

        var normalized = candidate.Trim().ToLowerInvariant();
        return AllowedIcons.Contains(normalized) ? normalized : fallback;
    }

    private static IReadOnlyList<string> NormalizeItemIcons(
        IReadOnlyList<string>? candidates,
        IReadOnlyList<string> fallback)
    {
        if (candidates is null || candidates.Count == 0)
        {
            return fallback;
        }

        var normalized = candidates
            .Select(icon => NormalizeIcon(icon, null))
            .Where(icon => !string.IsNullOrWhiteSpace(icon))
            .Cast<string>()
            .ToArray();

        return normalized.Length > 0 ? normalized : fallback;
    }

    private static IReadOnlyList<NavigationItemResponse> NormalizeNavigationItems(
        IReadOnlyList<GeneratedNavigationItemPayload>? candidates,
        IReadOnlyList<string> labels,
        IReadOnlyList<NavigationItemResponse>? fallback)
    {
        if (candidates is not null && candidates.Count > 0)
        {
            var normalized = candidates
                .Select(candidate => NormalizeNavigationItem(candidate, 0))
                .Where(item => item is not null)
                .Cast<NavigationItemResponse>()
                .Take(6)
                .ToArray();

            if (normalized.Length > 0)
            {
                return normalized;
            }
        }

        var fromLabels = BuildNavigationItemsFromLabels(labels);
        return fromLabels.Count > 0 ? fromLabels : fallback ?? [];
    }

    private static NavigationItemResponse? NormalizeNavigationItem(
        GeneratedNavigationItemPayload? candidate,
        int depth)
    {
        if (candidate is null || depth > 1)
        {
            return null;
        }

        var label = NormalizeWhitespace(candidate.Label ?? string.Empty);
        if (string.IsNullOrWhiteSpace(label))
        {
            return null;
        }

        var children = depth == 0
            ? candidate.Children?
                .Select(child => NormalizeNavigationItem(child, depth + 1))
                .Where(child => child is not null)
                .Cast<NavigationItemResponse>()
                .Take(6)
                .ToArray() ?? []
            : [];

        return new NavigationItemResponse
        {
            Label = label,
            Href = NormalizeNavigationHref(candidate.Href),
            Children = children
        };
    }

    private static IReadOnlyList<NavigationItemResponse> BuildNavigationItemsFromLabels(
        IReadOnlyList<string> labels)
    {
        return labels
            .Where(label => !string.IsNullOrWhiteSpace(label))
            .Select(label => new NavigationItemResponse
            {
                Label = NormalizeWhitespace(label),
                Href = "#",
                Children = []
            })
            .ToArray();
    }

    private static MediaAssetResponse? NormalizeImage(
        GeneratedMediaPayload? candidate,
        MediaAssetResponse? fallback)
    {
        var normalized = NormalizeMediaAsset(candidate);
        return normalized ?? fallback;
    }

    private static IReadOnlyList<MediaAssetResponse> NormalizeItemImages(
        IReadOnlyList<GeneratedMediaPayload>? candidates,
        IReadOnlyList<MediaAssetResponse>? fallback)
    {
        if (candidates is null || candidates.Count == 0)
        {
            return fallback ?? [];
        }

        var normalized = candidates
            .Select(NormalizeMediaAsset)
            .Where(asset => asset is not null)
            .Cast<MediaAssetResponse>()
            .Take(6)
            .ToArray();

        return normalized.Length > 0 ? normalized : fallback ?? [];
    }

    private static MediaAssetResponse? NormalizeMediaAsset(GeneratedMediaPayload? candidate)
    {
        if (candidate is null)
        {
            return null;
        }

        var alt = NormalizeWhitespace(candidate.Alt ?? string.Empty);
        if (string.IsNullOrWhiteSpace(alt))
        {
            return null;
        }

        var hint = string.IsNullOrWhiteSpace(candidate.Hint)
            ? alt
            : NormalizeWhitespace(candidate.Hint);

        return new MediaAssetResponse
        {
            Src = NormalizeMediaUrl(candidate.Src),
            Alt = alt,
            Hint = string.IsNullOrWhiteSpace(hint) ? null : hint
        };
    }

    private static string? NormalizeMediaUrl(string? candidate)
    {
        if (string.IsNullOrWhiteSpace(candidate))
        {
            return null;
        }

        var trimmed = candidate.Trim();
        return trimmed.StartsWith("https://", StringComparison.OrdinalIgnoreCase) ||
               trimmed.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
               trimmed.StartsWith("/", StringComparison.Ordinal) ||
               trimmed.StartsWith("data:image/", StringComparison.OrdinalIgnoreCase)
            ? trimmed
            : null;
    }

    private static string? NormalizeNavigationHref(string? candidate)
    {
        if (string.IsNullOrWhiteSpace(candidate))
        {
            return "#";
        }

        var trimmed = candidate.Trim();
        return trimmed.StartsWith("https://", StringComparison.OrdinalIgnoreCase) ||
               trimmed.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
               trimmed.StartsWith("mailto:", StringComparison.OrdinalIgnoreCase) ||
               trimmed.StartsWith("tel:", StringComparison.OrdinalIgnoreCase) ||
               trimmed.StartsWith("/", StringComparison.Ordinal) ||
               trimmed.StartsWith("#", StringComparison.Ordinal)
            ? trimmed
            : "#";
    }

    private static BlockPlan ApplyRuleBasedMedia(BlockPlan plan)
    {
        return plan with
        {
            Image = BuildRuleBasedImage(plan),
            ItemImages = BuildRuleBasedItemImages(plan)
        };
    }

    private static MediaAssetResponse? BuildRuleBasedImage(BlockPlan plan)
    {
        return plan.Type switch
        {
            "site-header" => CreateImage(
                "品牌标识",
                "蓝色工业品牌标识与几何徽记",
                CreateBrandMarkDataUri("蓝峰工业", "header")),
            "text-media" => CreateImage("图文介绍示意", "工业设备与蓝色界面结合的配图说明"),
            "media-text" => CreateImage("内容说明示意", "工业场景配图与右侧说明文字组合"),
            "hero" => CreateImage("工业产线总览", "蓝色工业控制台与产线监控大屏"),
            "contact-cta" => CreateImage("业务沟通入口", "销售顾问与工业客户在控制室沟通方案"),
            "site-footer" => CreateImage(
                "页脚品牌标记",
                "工业品牌底部徽记与蓝色识别图形",
                CreateBrandMarkDataUri("蓝峰工业", "footer")),
            "single-image" => CreateImage("图片说明", "简洁明亮的品牌视觉占位图"),
            "card-basic" => CreateImage("卡片图片示意", "简洁明亮的卡片主图占位"),
            "image-text-stack" => CreateImage("Image Text Stack", "Bright lightweight image and text placeholder"),
            "map-block" => CreateImage("Map Block", "Bright simplified map placeholder with location pin"),
            _ => null
        };
    }

    private static IReadOnlyList<MediaAssetResponse> BuildRuleBasedItemImages(BlockPlan plan)
    {
        return plan.Type switch
        {
            "logo-cloud" => CreateItemImages(
                plan.Items,
                "蓝色科技品牌标识牌匾",
                "工业软件合作品牌标识",
                "自动化平台品牌 logo 墙",
                "制造业系统厂商品牌 logo",
                "实验室与工业生态品牌标识"),
            "feature-grid" => CreateItemImages(
                plan.Items,
                "工业核心模块与蓝色芯片细节",
                "生产数据界面与控制按钮",
                "工厂设备与自动化产线全景"),
            "process-steps" => CreateItemImages(
                plan.Items,
                "团队围绕工业项目白板讨论",
                "工程师配置系统面板与流程图",
                "工厂现场完成系统联调与验收"),
            "showcase-grid" => CreateItemImages(
                plan.Items,
                "智能产线升级后的监控界面",
                "工业车间改造后的设备协同场景",
                "生产系统交付后的运行看板"),
            "testimonial-grid" => CreateItemImages(
                ["客户评价一", "客户评价二", "客户评价三"],
                "制造业客户负责人肖像头像",
                "工厂运营经理头像与品牌背景",
                "企业客户代表头像与数据大屏"),
            "pricing-grid" => CreateItemImages(
                plan.Items,
                "基础方案卡片与轻量系统插图",
                "专业方案卡片与工业控制台插图",
                "企业方案卡片与产线调度大屏插图"),
            "faq-list" => CreateItemImages(
                ["上线周期问题", "定制能力问题", "运维服务问题"],
                "项目排期与交付日程看板",
                "工程师配置工业系统流程图",
                "售后支持与设备维护工作台"),
            "team-grid" => CreateItemImages(
                plan.Items,
                "工业项目顾问肖像与作战板",
                "设计师面对蓝色系统界面原型",
                "实施工程师在现场调试设备"),
            "gallery-grid" => CreateItemImages(
                plan.Items,
                "Bright gallery placeholder image one",
                "Bright gallery placeholder image two",
                "Bright gallery placeholder image three"),
            _ => []
        };
    }

    private static IReadOnlyList<MediaAssetResponse> CreateItemImages(
        IReadOnlyList<string> items,
        params string[] hints)
    {
        return items
            .Select((item, index) => CreateImage(
                BuildMediaAlt(item),
                index < hints.Length ? hints[index] : BuildMediaAlt(item)))
            .ToArray();
    }

    private static MediaAssetResponse CreateImage(string alt, string hint, string? src = null)
    {
        return new MediaAssetResponse
        {
            Src = src,
            Alt = NormalizeWhitespace(alt),
            Hint = NormalizeWhitespace(hint)
        };
    }

    private static string CreateBrandMarkDataUri(string brand, string mode)
    {
        var safeBrand = EscapeSvgText(brand);
        var accent = string.Equals(mode, "footer", StringComparison.OrdinalIgnoreCase)
            ? "#1d4ed8"
            : "#2563eb";
        var background = string.Equals(mode, "footer", StringComparison.OrdinalIgnoreCase)
            ? "#eff6ff"
            : "#f8fbff";
        var svg = $$"""
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-label="{{safeBrand}}">
              <rect width="160" height="160" rx="30" fill="{{background}}"/>
              <rect x="18" y="18" width="124" height="124" rx="24" fill="none" stroke="{{accent}}" stroke-opacity="0.14"/>
              <g fill="none" stroke="{{accent}}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M42 104V58l20 18 18-18 16 16 24-28"/>
                <path d="M42 118h76"/>
                <path d="M96 42h22"/>
              </g>
              <circle cx="118" cy="96" r="14" fill="none" stroke="{{accent}}" stroke-width="8"/>
            </svg>
            """;

        return $"data:image/svg+xml;charset=UTF-8,{Uri.EscapeDataString(svg)}";
    }

    private static string EscapeSvgText(string value)
    {
        return value
            .Replace("&", "&amp;", StringComparison.Ordinal)
            .Replace("<", "&lt;", StringComparison.Ordinal)
            .Replace(">", "&gt;", StringComparison.Ordinal)
            .Replace("\"", "&quot;", StringComparison.Ordinal)
            .Replace("'", "&#39;", StringComparison.Ordinal);
    }

    private static string BuildMediaAlt(string value)
    {
        var normalized = NormalizeWhitespace(value);
        var parts = normalized.Split('|', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
        return parts.Length > 1 ? parts[1] : normalized;
    }

    private static string BuildSiteTitle(string prompt)
    {
        var normalized = NormalizeWhitespace(prompt);
        return normalized.Length > 20 ? normalized[..20] : normalized;
    }

    private static string BuildHeroTitle(string prompt, string siteTitle)
    {
        if (ContainsAny(prompt, "官网", "企业"))
        {
            return $"{siteTitle} 企业官网解决方案";
        }

        if (ContainsAny(prompt, "saas", "SaaS", "软件", "平台"))
        {
            return $"{siteTitle} 产品展示与转化页面";
        }

        return $"{siteTitle} 智能建站草稿";
    }

    private static string BuildHeroDescription(string prompt)
    {
        if (ContainsAny(prompt, "科技", "AI", "智能"))
        {
            return "围绕技术能力、核心产品和业务价值，快速组织出一版适合继续打磨的科技风页面。";
        }

        if (ContainsAny(prompt, "教育", "课程", "培训"))
        {
            return "突出课程价值、学习成果和服务流程，形成一版适合教育业务的转化型页面结构。";
        }

        if (ContainsAny(prompt, "电商", "商品", "商城"))
        {
            return "围绕产品卖点、购买理由和转化入口，快速搭出一版适合电商运营的页面草稿。";
        }

        return "根据你的需求自动组合首屏、功能区、亮点区和行动区，方便继续在编辑器里细化。";
    }

    private static string[] BuildFeatureItems(string prompt)
    {
        if (ContainsAny(prompt, "官网", "企业"))
        {
            return ["品牌表达", "业务介绍", "联系方式"];
        }

        if (ContainsAny(prompt, "saas", "SaaS", "软件", "平台"))
        {
            return ["产品能力", "功能亮点", "应用场景"];
        }

        return ["核心能力", "服务流程", "业务价值"];
    }

    private static string[] BuildStatsItems(string prompt)
    {
        if (ContainsAny(prompt, "效率", "工业", "自动化"))
        {
            return ["98%|稳定运行", "24H|交付周期", "300+|服务客户"];
        }

        return ["10+|页面模块", "03|响应式视图", "AI|辅助生成"];
    }

    private static bool ShouldIncludeSiteChrome(string prompt)
    {
        return !ContainsAny(prompt, "单页", "海报", "弹窗", "邮件");
    }

    private static IReadOnlyList<BlockPlan> NormalizePlanOrder(IReadOnlyList<BlockPlan> plans)
    {
        return plans
            .OrderBy(plan => GetStructuralPriority(plan.Type))
            .ThenBy(plan => plan.Order)
            .Select((plan, index) => plan with { Order = index })
            .ToArray();
    }

    private static IReadOnlyList<BlockPlan> AlignSiteHeaderNavigation(
        IReadOnlyList<BlockPlan> plans,
        SiteBrief brief)
    {
        return plans;
    }

    private static int GetStructuralPriority(string type)
    {
        return type switch
        {
            "site-header" => -10,
            "site-footer" => 10,
            _ => 0
        };
    }

    private static bool ContainsAny(string source, params string[] keywords)
    {
        return keywords.Any(keyword => source.Contains(keyword, StringComparison.OrdinalIgnoreCase));
    }

    private string BuildSystemPrompt(SiteBrief brief)
    {
        return $$"""
            You generate page layouts for a GrapesJS website builder.
            Return JSON only.

            Target profile:
            {{BuildIndustryProfilePrompt(brief)}}

            Available blocks:
            {{BuildBlockCatalogPrompt()}}

            Allowed icons:
            {{BuildIconCatalogPrompt()}}

            Use this schema:
            {
              "title": "site title",
              "summary": "one sentence summary",
              "theme": {
                "themeId": "flat-blue-industrial",
                "name": "theme display name",
                "density": "compact | comfortable | airy",
                "primaryColor": "#2563eb",
                "primaryTextColor": "#eff6ff",
                "backgroundColor": "#eef3f9",
                "surfaceColor": "#ffffff",
                "surfaceMutedColor": "#f8fbff",
                "textColor": "#0f172a",
                "textMutedColor": "#64748b",
                "borderColor": "rgba(51, 65, 85, 0.12)"
              },
              "blocks": [
                {
                  "type": "one block type from the catalog",
                  "order": 0,
                  "reason": "why this block is useful for the user requirement",
                  "variant": "layout variant name",
                  "density": "compact | comfortable | airy",
                  "title": "section title",
                  "body": "section body copy",
                  "items": ["optional", "item", "array"],
                  "navigationItems": [
                    {
                      "label": "top level nav label",
                      "href": "#section-anchor",
                      "children": [
                        { "label": "submenu label", "href": "#submenu-anchor" }
                      ]
                    }
                  ],
                  "image": { "src": "https://images.unsplash.com/photo-example", "alt": "optional lead image alt", "hint": "optional image description" },
                  "icon": "optional top-level icon id from the allowed icons",
                  "itemImages": [{ "src": "https://images.unsplash.com/photo-example-2", "alt": "item image alt", "hint": "item image description" }],
                  "itemIcons": ["optional icon ids aligned with items"],
                  "primaryAction": "optional primary button text",
                  "secondaryAction": "optional secondary button text"
                }
              ]
            }

            Rules:
            - No markdown fences.
            - No HTML in the JSON.
            - Always include hero and contact-cta.
            - Prefer including site-header and site-footer for complete website structures.
            - Pick 5 to 9 blocks total.
            - Only choose block types from the available block catalog.
            - Keep the design aligned with the target profile instead of using one generic style for every industry.
            - For site-header, prefer navigationItems when you need structured navigation.
            - navigationItems may have at most 2 levels total.
            - Use image or itemImages for blocks that benefit from visuals, especially site-header, logo-cloud, hero, feature-grid, showcase-grid, testimonial-grid, pricing-grid, faq-list, team-grid, process-steps, contact-cta, and site-footer.
            - Prefer direct public image URLs in image.src and itemImages[].src instead of leaving them null.
            - Choose image URLs that match the company or industry context in the requirement and the target profile.
            - Only leave src as null when you truly cannot provide a usable direct image URL, and still provide alt plus hint.
            - itemImages should align with the items array order when used.
            """;
    }

    private string BuildBlockCatalogPrompt()
    {
        return string.Join(
            Environment.NewLine,
            _blockCatalog.Values.Select(metadata =>
                $"- {metadata.Id}: label={metadata.Label}; category={metadata.Category}; description={metadata.Description}; useWhen={metadata.AiHint}; defaultVariant={metadata.DefaultVariant}; iconPolicy={metadata.IconPolicy}; fitProfiles=[{string.Join(", ", metadata.FitProfiles)}]; avoidProfiles=[{string.Join(", ", metadata.AvoidProfiles)}]; variants={string.Join(", ", metadata.Variants.Select(variant => $"{variant.Id}({variant.Label}: {variant.Description}; fitProfiles=[{string.Join(", ", variant.FitProfiles)}]; avoidProfiles=[{string.Join(", ", variant.AvoidProfiles)}]; styleTags=[{string.Join(", ", variant.StyleTags)}])"))}"));
    }

    private static string BuildIconCatalogPrompt()
    {
        return string.Join(", ", AllowedIcons.OrderBy(icon => icon));
    }

    private static string BuildUserPrompt(SiteGenerationRequest request, SiteBrief brief)
    {
        var parts = new List<string>
        {
            $"Language: {request.Language}",
            $"Style: {request.Style}",
            $"Requirement: {NormalizeWhitespace(request.Prompt)}",
            $"Resolved industry: {brief.ResolvedIndustry}",
            $"Resolved profile: {brief.Profile.Id} / {brief.Profile.Label}",
            $"Site type: {brief.SiteType}",
            $"Primary goal: {brief.PrimaryGoal}",
            $"Image richness: {brief.ImageRichness}",
            $"Theme preset: {brief.Profile.ThemePreset}",
            $"Preferred blocks: {string.Join(", ", brief.Profile.PreferredBlocks)}",
            $"Avoid blocks: {string.Join(", ", brief.Profile.AvoidBlocks)}",
            $"Preferred CTA words: {string.Join(", ", brief.Profile.CtaLexicon)}",
            "Image preference: Prefer filling block images with direct public image URLs whenever possible."
        };

        if (!string.IsNullOrWhiteSpace(request.ProfileOverride))
        {
            parts.Add($"Profile override: {request.ProfileOverride.Trim()}");
        }

        if (!string.IsNullOrWhiteSpace(request.CurrentHtml))
        {
            parts.Add("Current HTML:");
            parts.Add(request.CurrentHtml);
        }

        if (!string.IsNullOrWhiteSpace(request.CurrentCss))
        {
            parts.Add("Current CSS:");
            parts.Add(request.CurrentCss);
        }

        return string.Join(Environment.NewLine + Environment.NewLine, parts);
    }

    private static string EnsureTrailingSlash(string baseUrl)
    {
        return baseUrl.EndsWith('/') ? baseUrl : $"{baseUrl}/";
    }

    private string? NormalizeBlockType(string? type)
    {
        if (string.IsNullOrWhiteSpace(type))
        {
            return null;
        }

        var normalized = type.Trim().ToLowerInvariant();
        return _blockCatalog.ContainsKey(normalized) ? normalized : null;
    }

    private string NormalizeVariant(
        string type,
        string? candidate,
        string fallback,
        IndustryProfileItem profile)
    {
        if (!_blockCatalog.TryGetValue(type, out var metadata))
        {
            return fallback;
        }

        if (!string.IsNullOrWhiteSpace(candidate))
        {
            var normalizedCandidate = candidate.Trim().ToLowerInvariant();
            if (metadata.Variants.Any(
                variant => variant.Id.Equals(normalizedCandidate, StringComparison.OrdinalIgnoreCase) &&
                           IsVariantAllowedForProfile(variant, profile.Id)))
            {
                return normalizedCandidate;
            }
        }

        var preferred = GetProfilePreferredVariant(type, profile);
        if (!string.IsNullOrWhiteSpace(preferred))
        {
            return preferred;
        }

        if (metadata.Variants.Any(
            variant => variant.Id.Equals(fallback, StringComparison.OrdinalIgnoreCase) &&
                       IsVariantAllowedForProfile(variant, profile.Id)))
        {
            return fallback;
        }

        return metadata.Variants
            .FirstOrDefault(variant => IsVariantAllowedForProfile(variant, profile.Id))
            ?.Id ?? fallback;
    }

    private string SelectVariant(string type, string prompt, IndustryProfileItem profile)
    {
        var promptPreferred = SelectPromptPreferredVariant(type, prompt);
        var fallback = GetProfilePreferredVariant(type, profile) ??
                       (_blockCatalog.TryGetValue(type, out var metadata) ? metadata.DefaultVariant : "default");

        return NormalizeVariant(type, promptPreferred, fallback, profile);
    }

    private string? SelectPromptPreferredVariant(string type, string prompt)
    {
        return type switch
        {
            "site-header" when ContainsAny(prompt, "吸附", "固定导航", "sticky", "悬浮导航") => "sticky-nav",
            "site-header" when ContainsAny(prompt, "品牌", "展示", "叙事") => "center-nav",
            "site-header" when ContainsAny(prompt, "极简", "简洁", "紧凑") => "compact-bar",
            "site-header" => "nav-cta",
            "text-section" when ContainsAny(prompt, "居中", "宣言", "短文案") => "centered",
            "text-section" => "contained",
            "text-media" when ContainsAny(prompt, "重点说明", "亮点解释", "核心说明") => "feature-copy",
            "text-media" => "balanced",
            "media-text" when ContainsAny(prompt, "重点说明", "案例解读", "亮点解释") => "feature-copy",
            "media-text" => "balanced",
            "divider-spacer" when ContainsAny(prompt, "留白", "空白", "过渡") => "space",
            "divider-spacer" => "line",
            "hero" when ContainsAny(prompt, "简洁", "极简", "快速转化") => "compact",
            "hero" when ContainsAny(prompt, "品牌", "叙事", "展示") => "centered",
            "hero" => "split-metric",
            "logo-cloud" when ContainsAny(prompt, "很多客户", "多品牌", "矩阵") => "grid",
            "logo-cloud" => "row",
            "feature-grid" when ContainsAny(prompt, "服务", "条目", "方案") => "feature-list",
            "feature-grid" when ContainsAny(prompt, "重点", "亮点", "优势") => "split-cards",
            "feature-grid" => "three-column",
            "stats-strip" when ContainsAny(prompt, "重点指标", "关键数据", "结果") => "cards",
            "stats-strip" => "four-stats",
            "process-steps" when ContainsAny(prompt, "阶段", "路线图", "时间线") => "timeline",
            "process-steps" when ContainsAny(prompt, "清单", "步骤概览") => "checklist",
            "process-steps" => "numbered",
            "showcase-grid" when ContainsAny(prompt, "多个案例", "案例矩阵") => "three-column",
            "showcase-grid" when ContainsAny(prompt, "两个案例", "双案例") => "two-column",
            "showcase-grid" => "spotlight",
            "testimonial-grid" when ContainsAny(prompt, "重点评价", "口碑") => "spotlight",
            "testimonial-grid" => "three-column",
            "pricing-grid" when ContainsAny(prompt, "对比", "推荐方案") => "comparison",
            "pricing-grid" => "three-tier",
            "faq-list" when ContainsAny(prompt, "问题较多", "双列") => "split",
            "faq-list" => "list",
            "team-grid" when ContainsAny(prompt, "核心成员", "少量团队") => "row",
            "team-grid" => "cards",
            "contact-cta" when ContainsAny(prompt, "极简结尾", "单按钮") => "compact",
            "contact-cta" when ContainsAny(prompt, "强转化", "聚焦咨询") => "centered",
            "contact-cta" => "split",
            "site-footer" when ContainsAny(prompt, "简洁", "极简", "底栏") => "simple-bar",
            "site-footer" when ContainsAny(prompt, "联系", "咨询", "电话") => "contact-footer",
            "site-footer" => "info-columns",
            _ => _blockCatalog.TryGetValue(type, out var metadata) ? metadata.DefaultVariant : "default"
        };
    }

    private static string NormalizeWhitespace(string value)
    {
        return MultipleWhitespaceRegex().Replace(value.Trim(), " ");
    }

    private SiteBrief ResolveSiteBrief(string prompt, string? profileOverride)
    {
        var normalizedPrompt = NormalizeWhitespace(prompt);
        var profile = ResolveIndustryProfile(normalizedPrompt, profileOverride);

        return new SiteBrief(
            normalizedPrompt,
            ResolveIndustryLabel(normalizedPrompt, profile),
            ResolveSiteType(normalizedPrompt),
            ResolvePrimaryGoal(normalizedPrompt, profile),
            ResolveImageRichness(normalizedPrompt),
            profile);
    }

    private IndustryProfileItem ResolveIndustryProfile(string prompt, string? profileOverride)
    {
        if (!string.IsNullOrWhiteSpace(profileOverride) &&
            _industryProfiles.TryGetValue(profileOverride.Trim(), out var overriddenProfile))
        {
            return overriddenProfile;
        }

        var ranked = _industryProfiles.Values
            .Select(profile => new
            {
                Profile = profile,
                Score = profile.MatchKeywords.Count(keyword =>
                    prompt.Contains(keyword, StringComparison.OrdinalIgnoreCase))
            })
            .OrderByDescending(entry => entry.Score)
            .ThenBy(entry => GetProfileFallbackPriority(entry.Profile.Id, prompt))
            .FirstOrDefault();

        if (ranked is not null && ranked.Score > 0)
        {
            return ranked.Profile;
        }

        if (ContainsAny(prompt, "品牌", "产品", "电商", "零售") &&
            _industryProfiles.TryGetValue("product-showcase", out var productProfile))
        {
            return productProfile;
        }

        if (ContainsAny(prompt, "酒店", "餐饮", "餐厅", "民宿", "文旅") &&
            _industryProfiles.TryGetValue("hospitality-leisure", out var hospitalityProfile))
        {
            return hospitalityProfile;
        }

        if (ContainsAny(prompt, "顾问", "讲师", "教练", "个人品牌", "工作室") &&
            _industryProfiles.TryGetValue("content-personal-brand", out var personalProfile))
        {
            return personalProfile;
        }

        return _industryProfiles.TryGetValue("b2b-solution", out var fallbackProfile)
            ? fallbackProfile
            : _industryProfiles.Values.First();
    }

    private static int GetProfileFallbackPriority(string profileId, string prompt)
    {
        return profileId switch
        {
            "product-showcase" when ContainsAny(prompt, "品牌", "产品", "电商", "零售") => 0,
            "hospitality-leisure" when ContainsAny(prompt, "酒店", "餐饮", "旅行", "文旅") => 0,
            "content-personal-brand" when ContainsAny(prompt, "工作室", "个人品牌", "讲师", "教练") => 0,
            "trust-service" when ContainsAny(prompt, "咨询", "教育", "医疗", "法律") => 0,
            "emotional-premium" when ContainsAny(prompt, "婚礼", "摄影", "美业", "高端定制") => 0,
            "b2b-solution" => 1,
            _ => 2
        };
    }

    private static string ResolveIndustryLabel(string prompt, IndustryProfileItem profile)
    {
        return profile.MatchKeywords
            .FirstOrDefault(keyword => prompt.Contains(keyword, StringComparison.OrdinalIgnoreCase))
            ?? profile.FitIndustries.FirstOrDefault()
            ?? profile.Label;
    }

    private static string ResolveSiteType(string prompt)
    {
        if (ContainsAny(prompt, "单页", "落地页", "landing"))
        {
            return "landing";
        }

        if (ContainsAny(prompt, "作品集", "portfolio"))
        {
            return "portfolio";
        }

        return "website";
    }

    private static string ResolvePrimaryGoal(string prompt, IndustryProfileItem profile)
    {
        if (ContainsAny(prompt, "预约", "预订", "档期", "到店"))
        {
            return "reservation";
        }

        if (ContainsAny(prompt, "购买", "下单", "电商", "商品"))
        {
            return "purchase";
        }

        if (ContainsAny(prompt, "案例", "作品", "品牌展示"))
        {
            return "showcase";
        }

        return profile.Id switch
        {
            "product-showcase" => "purchase",
            "hospitality-leisure" => "reservation",
            _ => "consultation"
        };
    }

    private static string ResolveImageRichness(string prompt)
    {
        return ContainsAny(prompt, "图片", "视觉", "作品", "案例", "相册", "照片", "氛围", "场景")
            ? "high"
            : "standard";
    }

    private static bool MatchesProfile(string profileId, IReadOnlyList<string> candidates)
    {
        return candidates.Any(candidate => candidate.Equals(profileId, StringComparison.OrdinalIgnoreCase));
    }

    private bool IsBlockAllowedForProfile(string type, string profileId)
    {
        if (!_blockCatalog.TryGetValue(type, out var metadata))
        {
            return false;
        }

        if (metadata.AvoidProfiles.Count > 0 && MatchesProfile(profileId, metadata.AvoidProfiles))
        {
            return false;
        }

        return metadata.FitProfiles.Count == 0 || MatchesProfile(profileId, metadata.FitProfiles);
    }

    private static bool IsVariantAllowedForProfile(BlockVariantItem variant, string profileId)
    {
        if (variant.AvoidProfiles.Count > 0 && MatchesProfile(profileId, variant.AvoidProfiles))
        {
            return false;
        }

        return variant.FitProfiles.Count == 0 || MatchesProfile(profileId, variant.FitProfiles);
    }

    private string? GetProfilePreferredVariant(string type, IndustryProfileItem profile)
    {
        if (!_blockCatalog.TryGetValue(type, out var metadata))
        {
            return null;
        }

        if (profile.PreferredVariants.TryGetValue(type, out var preferredVariants))
        {
            foreach (var preferredVariant in preferredVariants)
            {
                var matched = metadata.Variants.FirstOrDefault(variant =>
                    variant.Id.Equals(preferredVariant, StringComparison.OrdinalIgnoreCase) &&
                    IsVariantAllowedForProfile(variant, profile.Id));

                if (matched is not null)
                {
                    return matched.Id;
                }
            }
        }

        return null;
    }

    private IReadOnlyList<SelectedBlockChoice> ApplyProfileSelectionRules(
        IReadOnlyList<SelectedBlockChoice> selections,
        IndustryProfileItem profile)
    {
        var filtered = selections
            .Where(selection =>
                !profile.AvoidBlocks.Any(block => block.Equals(selection.Type, StringComparison.OrdinalIgnoreCase)) &&
                IsBlockAllowedForProfile(selection.Type, profile.Id))
            .ToList();

        foreach (var blockId in profile.PreferredBlocks)
        {
            if (filtered.Count >= 7)
            {
                break;
            }

            if (filtered.Any(selection => selection.Type.Equals(blockId, StringComparison.OrdinalIgnoreCase)))
            {
                continue;
            }

            if (!IsBlockAllowedForProfile(blockId, profile.Id))
            {
                continue;
            }

            filtered.Add(new SelectedBlockChoice(blockId, $"{profile.Label} 原型优先区块"));
        }

        return filtered
            .Select((selection, index) => new { selection, index })
            .OrderBy(entry => GetStructuralPriority(entry.selection.Type))
            .ThenBy(entry => GetProfileBlockPriority(entry.selection.Type, profile))
            .ThenBy(entry => entry.index)
            .Select(entry => entry.selection)
            .Take(9)
            .ToArray();
    }

    private static int GetProfileBlockPriority(string type, IndustryProfileItem profile)
    {
        for (var index = 0; index < profile.PreferredBlocks.Count; index++)
        {
            if (profile.PreferredBlocks[index].Equals(type, StringComparison.OrdinalIgnoreCase))
            {
                return index;
            }
        }

        return 100;
    }

    private BlockPlan ApplyProfilePlanOverrides(BlockPlan plan, IndustryProfileItem profile)
    {
        var primary = profile.CtaLexicon.FirstOrDefault();
        var secondary = profile.CtaLexicon.Skip(1).FirstOrDefault();

        return plan.Type switch
        {
            "site-header" when !string.IsNullOrWhiteSpace(primary) => plan with { PrimaryAction = primary },
            "hero" => plan with
            {
                PrimaryAction = string.IsNullOrWhiteSpace(primary) ? plan.PrimaryAction : primary,
                SecondaryAction = string.IsNullOrWhiteSpace(secondary) ? plan.SecondaryAction : secondary
            },
            "contact-cta" when !string.IsNullOrWhiteSpace(primary) => plan with { PrimaryAction = primary },
            "site-footer" when !string.IsNullOrWhiteSpace(secondary) => plan with { PrimaryAction = secondary },
            _ => plan
        };
    }

    private static string BuildIndustryProfilePrompt(SiteBrief brief)
    {
        var profile = brief.Profile;
        var preferredVariants = string.Join(
            "; ",
            profile.PreferredVariants.Select(entry => $"{entry.Key}=[{string.Join(", ", entry.Value)}]"));

        return string.Join(
            Environment.NewLine,
            [
                $"- industry={brief.ResolvedIndustry}",
                $"- profileId={profile.Id}",
                $"- profileLabel={profile.Label}",
                $"- profileDescription={profile.Description}",
                $"- siteType={brief.SiteType}",
                $"- primaryGoal={brief.PrimaryGoal}",
                $"- imageRichness={brief.ImageRichness}",
                $"- themePreset={profile.ThemePreset}",
                $"- iconDensity={profile.IconDensity}",
                $"- preferredBlocks={string.Join(", ", profile.PreferredBlocks)}",
                $"- avoidBlocks={string.Join(", ", profile.AvoidBlocks)}",
                $"- preferredVariants={preferredVariants}",
                $"- ctaLexicon={string.Join(", ", profile.CtaLexicon)}",
                $"- imageHints={string.Join(", ", profile.ImageHints)}"
            ]);
    }

    private static string ExtractJsonObject(string content)
    {
        var jsonMatch = JsonObjectRegex().Match(content);
        if (!jsonMatch.Success)
        {
            throw new InvalidOperationException("AI 返回结果中没有可解析的 JSON。");
        }

        return jsonMatch.Value;
    }

    private void LogGeneratedOutput(string source, SiteGenerationResponse response)
    {
        var payload = JsonSerializer.Serialize(response, JsonOptions);
        _logger.LogInformation("AI generated output ({Source}): {Payload}", source, payload);
    }

    [GeneratedRegex(@"\s+")]
    private static partial Regex MultipleWhitespaceRegex();

    [GeneratedRegex(@"\{[\s\S]*\}", RegexOptions.Singleline)]
    private static partial Regex JsonObjectRegex();

    [GeneratedRegex(@"^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\([^)]+\))$")]
    private static partial Regex ThemeColorRegex();

    private sealed record SiteBrief(
        string NormalizedPrompt,
        string ResolvedIndustry,
        string SiteType,
        string PrimaryGoal,
        string ImageRichness,
        IndustryProfileItem Profile);

    private sealed record SelectedBlockChoice(
        string Type,
        string Reason);

    private sealed record BlockPlan(
        string Type,
        int Order,
        string Variant,
        string Density,
        string Title,
        string Body,
        IReadOnlyList<string> Items,
        string? Icon,
        IReadOnlyList<string> ItemIcons,
        string? PrimaryAction,
        string? SecondaryAction,
        string Reason,
        MediaAssetResponse? Image = null,
        IReadOnlyList<MediaAssetResponse>? ItemImages = null,
        IReadOnlyList<NavigationItemResponse>? NavigationItems = null);

    private sealed record OpenAiCompatibleRequest(
        string Model,
        IReadOnlyList<OpenAiCompatibleMessage> Messages,
        decimal Temperature);

    private sealed record OpenAiCompatibleMessage(string Role, string Content);

    private sealed class OpenAiCompatibleResponse
    {
        public List<OpenAiCompatibleChoice>? Choices { get; init; }
    }

    private sealed class OpenAiCompatibleChoice
    {
        public OpenAiCompatibleMessage? Message { get; init; }
    }

    private sealed class GeneratedLayoutPayload
    {
        public string? Title { get; init; }

        public string? Summary { get; init; }

        public GeneratedThemePayload? Theme { get; init; }

        public List<GeneratedBlockPayload?>? Blocks { get; init; }
    }

    private sealed class GeneratedThemePayload
    {
        public string? ThemeId { get; init; }

        public string? Name { get; init; }

        public string? PrimaryColor { get; init; }

        public string? PrimaryTextColor { get; init; }

        public string? BackgroundColor { get; init; }

        public string? SurfaceColor { get; init; }

        public string? SurfaceMutedColor { get; init; }

        public string? TextColor { get; init; }

        public string? TextMutedColor { get; init; }

        public string? BorderColor { get; init; }

        public string? Density { get; init; }
    }

    private sealed class GeneratedBlockPayload
    {
        public string? Type { get; init; }

        public int Order { get; init; }

        public string? Variant { get; init; }

        public string? Density { get; init; }

        public string? Reason { get; init; }

        public string? Title { get; init; }

        public string? Body { get; init; }

        public List<string>? Items { get; init; }

        public List<GeneratedNavigationItemPayload>? NavigationItems { get; init; }

        public GeneratedMediaPayload? Image { get; init; }

        public string? Icon { get; init; }

        public List<GeneratedMediaPayload>? ItemImages { get; init; }

        public List<string>? ItemIcons { get; init; }

        public string? PrimaryAction { get; init; }

        public string? SecondaryAction { get; init; }
    }

    private sealed class GeneratedMediaPayload
    {
        public string? Src { get; init; }

        public string? Alt { get; init; }

        public string? Hint { get; init; }
    }

    private sealed class GeneratedNavigationItemPayload
    {
        public string? Label { get; init; }

        public string? Href { get; init; }

        public List<GeneratedNavigationItemPayload>? Children { get; init; }
    }
}
