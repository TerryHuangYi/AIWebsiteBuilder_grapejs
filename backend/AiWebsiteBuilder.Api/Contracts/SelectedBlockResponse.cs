namespace AiWebsiteBuilder.Api.Contracts;

public sealed class SelectedBlockResponse
{
    public required string Type { get; init; }

    public required int Order { get; init; }

    public required string Label { get; init; }

    public required string Category { get; init; }

    public required string Description { get; init; }

    public required string Reason { get; init; }

    public required string Variant { get; init; }

    public required string Density { get; init; }

    public required string Title { get; init; }

    public required string Body { get; init; }

    public required IReadOnlyList<string> Items { get; init; }

    public required IReadOnlyList<NavigationItemResponse> NavigationItems { get; init; }

    public MediaAssetResponse? Image { get; init; }

    public required IReadOnlyList<MediaAssetResponse> ItemImages { get; init; }

    public string? Icon { get; init; }

    public required IReadOnlyList<string> ItemIcons { get; init; }

    public string? PrimaryAction { get; init; }

    public string? SecondaryAction { get; init; }
}
