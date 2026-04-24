namespace AiWebsiteBuilder.Api.Services;

public interface IIndustryProfileProvider
{
    IReadOnlyDictionary<string, IndustryProfileItem> Profiles { get; }
}
