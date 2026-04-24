namespace AiWebsiteBuilder.Api.Contracts;

public sealed class MediaAssetResponse
{
    public string? Src { get; init; }

    public required string Alt { get; init; }

    public string? Hint { get; init; }
}
