namespace AiWebsiteBuilder.Api.Options;

public sealed class AiSiteGeneratorOptions
{
    public const string SectionName = "AiGenerator";

    public string Mode { get; init; } = "RuleBased";

    public string BaseUrl { get; init; } = string.Empty;

    public string ApiKey { get; init; } = string.Empty;

    public string Model { get; init; } = string.Empty;

    public int TimeoutSeconds { get; init; } = 60;
}
