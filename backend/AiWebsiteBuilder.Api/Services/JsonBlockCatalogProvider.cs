using System.Text.Json;

namespace AiWebsiteBuilder.Api.Services;

public sealed class JsonBlockCatalogProvider : IBlockCatalogProvider
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        PropertyNameCaseInsensitive = true
    };

    public IReadOnlyDictionary<string, BlockCatalogItem> Catalog { get; }

    public JsonBlockCatalogProvider(IHostEnvironment environment)
    {
        var sharedCatalogPath = Path.GetFullPath(Path.Combine(
            environment.ContentRootPath,
            "..",
            "..",
            "shared",
            "block-catalog.json"));

        if (!File.Exists(sharedCatalogPath))
        {
            throw new FileNotFoundException(
                $"Block catalog file was not found at {sharedCatalogPath}.");
        }

        var json = File.ReadAllText(sharedCatalogPath);
        var entries = JsonSerializer.Deserialize<List<BlockCatalogItem>>(json, JsonOptions) ?? [];

        Catalog = entries.ToDictionary(
            entry => entry.Id,
            entry => entry,
            StringComparer.OrdinalIgnoreCase);
    }
}
