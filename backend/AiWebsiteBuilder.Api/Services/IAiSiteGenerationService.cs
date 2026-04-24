using AiWebsiteBuilder.Api.Contracts;

namespace AiWebsiteBuilder.Api.Services;

public interface IAiSiteGenerationService
{
    Task<SiteGenerationResponse> GenerateAsync(
        SiteGenerationRequest request,
        CancellationToken cancellationToken);
}
