namespace AiWebsiteBuilder.Api.Contracts;

public sealed class SiteGenerationRequest
{
    public string Prompt { get; init; } = string.Empty;

    public string Language { get; init; } = "zh-CN";

    public string Style { get; init; } = "auto-industry";

    public string? ProfileOverride { get; init; }

    public string? CurrentHtml { get; init; }

    public string? CurrentCss { get; init; }

    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();
        var normalizedPrompt = Prompt.Trim();

        if (string.IsNullOrWhiteSpace(normalizedPrompt))
        {
            errors["prompt"] = ["Please enter a site generation requirement."];
        }
        else if (normalizedPrompt.Length < 6)
        {
            errors["prompt"] = ["The requirement must be at least 6 characters long."];
        }
        else if (normalizedPrompt.Length > 2_000)
        {
            errors["prompt"] = ["The requirement cannot exceed 2000 characters."];
        }

        if (Language.Length > 32)
        {
            errors["language"] = ["The language identifier is too long."];
        }

        if (Style.Length > 64)
        {
            errors["style"] = ["The style identifier is too long."];
        }

        if (!string.IsNullOrWhiteSpace(ProfileOverride) && ProfileOverride.Length > 64)
        {
            errors["profileOverride"] = ["Profile override is too long."];
        }

        return errors;
    }
}
