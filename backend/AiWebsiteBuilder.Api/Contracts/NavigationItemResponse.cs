namespace AiWebsiteBuilder.Api.Contracts;

public sealed class NavigationItemResponse
{
    public required string Label { get; init; }

    public string? Href { get; init; }

    public required IReadOnlyList<NavigationItemResponse> Children { get; init; }
}
