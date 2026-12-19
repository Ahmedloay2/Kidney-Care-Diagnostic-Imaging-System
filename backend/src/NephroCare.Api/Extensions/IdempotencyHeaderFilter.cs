using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace NephroCare.Filters;

/// <summary>
/// Marks an endpoint that needs an Idempotency-Key header (UUID). The key itself is checked and stored
/// by the use case (invoice.idempotency_key), so a repeat is recognised even after a restart.
/// </summary>
[AttributeUsage(AttributeTargets.Method)]
public sealed class RequiresIdempotencyKeyAttribute : Attribute
{
    public const string HeaderName = "Idempotency-Key";
}

/// <summary>Shows the required Idempotency-Key header in Swagger for endpoints marked [RequiresIdempotencyKey].</summary>
public class IdempotencyHeaderFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        var required = context.MethodInfo
            .GetCustomAttributes(true)
            .OfType<RequiresIdempotencyKeyAttribute>()
            .Any();
        if (!required) return;

        operation.Parameters ??= new List<IOpenApiParameter>();
        operation.Parameters.Add(new OpenApiParameter
        {
            Name = RequiresIdempotencyKeyAttribute.HeaderName,
            In = ParameterLocation.Header,
            Description = "A new UUID per invoice form. Repeating it with the same request returns the original invoice.",
            Required = true,
            Schema = new OpenApiSchema { Type = JsonSchemaType.String, Format = "uuid" }
        });
    }
}
