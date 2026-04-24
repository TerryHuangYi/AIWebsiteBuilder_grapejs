namespace AiWebsiteBuilder.Api.Services;

public sealed class IndustryProfileItem
{
    public required string Id { get; init; }

    public required string Label { get; init; }

    public required string Description { get; init; }

    public required IReadOnlyList<string> MatchKeywords { get; init; }

    public required IReadOnlyList<string> FitIndustries { get; init; }

    public required string ThemePreset { get; init; }

    public string IconDensity { get; init; } = "minimal";

    public required IReadOnlyList<string> PreferredBlocks { get; init; }

    public required IReadOnlyList<string> AvoidBlocks { get; init; }

    public required Dictionary<string, string[]> PreferredVariants { get; init; }

    public required Dictionary<string, string[]> AvoidVariants { get; init; }

    public required IReadOnlyList<string> CtaLexicon { get; init; }

    public required IReadOnlyList<string> ImageHints { get; init; }
}
