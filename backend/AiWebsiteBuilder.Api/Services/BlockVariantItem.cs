namespace AiWebsiteBuilder.Api.Services;

public sealed class BlockVariantItem
{
    public required string Id { get; init; }

    public required string Label { get; init; }

    public required string Description { get; init; }

    public IReadOnlyList<string> FitProfiles { get; init; } = [];

    public IReadOnlyList<string> AvoidProfiles { get; init; } = [];

    public IReadOnlyList<string> StyleTags { get; init; } = [];
}
