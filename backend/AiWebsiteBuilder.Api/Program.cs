using AiWebsiteBuilder.Api.Contracts;
using AiWebsiteBuilder.Api.Options;
using AiWebsiteBuilder.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddHttpClient();
builder.Services.Configure<AiSiteGeneratorOptions>(
    builder.Configuration.GetSection(AiSiteGeneratorOptions.SectionName));
builder.Services.AddSingleton<IBlockCatalogProvider, JsonBlockCatalogProvider>();
builder.Services.AddSingleton<IIndustryProfileProvider, JsonIndustryProfileProvider>();
builder.Services.AddScoped<IAiSiteGenerationService, AiSiteGenerationService>();

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? ["http://localhost:5173"];

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseExceptionHandler();
app.UseCors("Frontend");

app.MapGet("/health", () => TypedResults.Ok(new { status = "ok" }))
    .WithName("HealthCheck");

var aiGroup = app.MapGroup("/api/ai/site")
    .WithTags("AI Site Builder");

aiGroup.MapPost("/generate", async Task<IResult> (
        SiteGenerationRequest request,
        IAiSiteGenerationService siteGenerationService,
        CancellationToken cancellationToken) =>
    {
        var validationErrors = request.Validate();
        if (validationErrors.Count > 0)
        {
            return TypedResults.ValidationProblem(validationErrors);
        }

        try
        {
            var result = await siteGenerationService.GenerateAsync(request, cancellationToken);
            return TypedResults.Ok(result);
        }
        catch (HttpRequestException ex)
        {
            return TypedResults.Problem(
                title: "AI service unavailable",
                detail: ex.Message,
                statusCode: StatusCodes.Status502BadGateway);
        }
        catch (InvalidOperationException ex)
        {
            return TypedResults.Problem(
                title: "AI configuration invalid",
                detail: ex.Message,
                statusCode: StatusCodes.Status500InternalServerError);
        }
    })
    .WithName("GenerateAiSite")
    .WithOpenApi();

app.Run();
