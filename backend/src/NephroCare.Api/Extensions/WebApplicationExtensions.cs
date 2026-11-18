using Serilog;

namespace NephroCare.Extensions;

public static class WebApplicationExtensions
{
    public static  WebApplication UseAppPipelineAsync(this WebApplication app)
    {
        app.UseSerilogRequestLogging(options =>
        {
            options.MessageTemplate =
                "HTTP {RequestMethod} {RequestPath} responded {StatusCode} in {Elapsed:0.0000} ms";
        });

        app.UseExceptionHandler();

        if (app.Environment.IsDevelopment())
        {
            app.UseSwagger();
            app.UseSwaggerUI();
        }
        app.UseHttpsRedirection();
        
        app.UseCors("Dev");
        app.UseAuthentication();
        app.UseMiddleware<NephroCare.Middlewares.PasswordGateMiddleware>();
        app.UseAuthorization();
        app.MapControllers();

        return app;
    }
}