namespace AiWebsiteBuilder.Api.Services;

public sealed class BlockCatalogItem
{
    public required string Id { get; init; }

    public required string Label { get; init; }

    public required string Category { get; init; }

    public required string Description { get; init; }

    public required string AiHint { get; init; }

    public required string DefaultVariant { get; init; }

    public string IconPolicy { get; init; } = "none";

    public IReadOnlyList<string> FitProfiles { get; init; } = [];

    public IReadOnlyList<string> AvoidProfiles { get; init; } = [];

    public required IReadOnlyList<BlockVariantItem> Variants { get; init; }
}
