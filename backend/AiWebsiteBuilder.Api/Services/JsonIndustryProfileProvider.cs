using System.Text.Json;

namespace AiWebsiteBuilder.Api.Services;

public sealed class JsonIndustryProfileProvider : IIndustryProfileProvider
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        PropertyNameCaseInsensitive = true
    };

    public IReadOnlyDictionary<string, IndustryProfileItem> Profiles { get; }

    public JsonIndustryProfileProvider(IHostEnvironment environment)
    {
        var sharedProfilesPath = Path.GetFullPath(Path.Combine(
            environment.ContentRootPath,
            "..",
            "..",
            "shared",
            "industry-profiles.json"));

        if (!File.Exists(sharedProfilesPath))
        {
            throw new FileNotFoundException(
                $"Industry profile file was not found at {sharedProfilesPath}.");
        }

        var json = File.ReadAllText(sharedProfilesPath);
        var entries = JsonSerializer.Deserialize<List<IndustryProfileItem>>(json, JsonOptions) ?? [];

        Profiles = entries.ToDictionary(
            entry => entry.Id,
            entry => entry,
            StringComparer.OrdinalIgnoreCase);
    }
}
