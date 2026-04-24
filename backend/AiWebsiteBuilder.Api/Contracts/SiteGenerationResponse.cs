namespace AiWebsiteBuilder.Api.Contracts;

public sealed class SiteGenerationResponse
{
    public required string Title { get; init; }

    public required string Summary { get; init; }

    public string? ResolvedIndustry { get; init; }

    public string? ResolvedProfileId { get; init; }

    public string? SiteType { get; init; }

    public string? PrimaryGoal { get; init; }

    public required ThemeDefinitionResponse Theme { get; init; }

    public required string Source { get; init; }

    public required IReadOnlyList<SelectedBlockResponse> Blocks { get; init; }

    public DateTime GeneratedAtUtc { get; init; } = DateTime.UtcNow;
}
