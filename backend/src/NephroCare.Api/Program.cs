using NephroCare.Application;
using NephroCare.Extensions;
using NephroCare.Infrastructure;
using Microsoft.EntityFrameworkCore;
using NephroCare.Infrastructure.Persistence;

DotNetEnv.Env.NoClobber().TraversePath().Load();

var builder = WebApplication.CreateBuilder(args);
builder.AddSerilogLogging();

builder.Services.AddApplication(builder.Configuration);
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddApiInfrastructure(builder.Configuration);
builder.Services.AddPresentation();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.MigrateAsync();
}

app.UseAppPipelineAsync();

app.Run();