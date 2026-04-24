namespace AiWebsiteBuilder.Api.Contracts;

public sealed class ThemeDefinitionResponse
{
    public required string ThemeId { get; init; }

    public required string Name { get; init; }

    public required string PrimaryColor { get; init; }

    public required string PrimaryTextColor { get; init; }

    public required string BackgroundColor { get; init; }

    public required string SurfaceColor { get; init; }

    public required string SurfaceMutedColor { get; init; }

    public required string TextColor { get; init; }

    public required string TextMutedColor { get; init; }

    public required string BorderColor { get; init; }

    public required string Density { get; init; }
}
