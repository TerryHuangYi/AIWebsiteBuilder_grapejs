namespace AiWebsiteBuilder.Api.Services;

public interface IBlockCatalogProvider
{
    IReadOnlyDictionary<string, BlockCatalogItem> Catalog { get; }
}
