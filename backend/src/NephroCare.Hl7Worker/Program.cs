using NephroCare.Application;
using NephroCare.Hl7Worker;
using NephroCare.Infrastructure;
using NephroCare.Infrastructure.Services.Hl7;

// Same .env as the API (connection string, default password); real environment variables win.
DotNetEnv.Env.NoClobber().TraversePath().Load();

var builder = Host.CreateApplicationBuilder(args);

builder.Services.AddApplication(builder.Configuration);
builder.Services.AddInfrastructure(builder.Configuration);    // shared part only: no API jobs, no JWT

builder.Services.AddScoped<Hl7InboundProcessor>();
builder.Services.AddScoped<Hl7OutboxDispatcher>();
builder.Services.AddHostedService<MllpListenerService>();
builder.Services.AddHostedService<OutboxSenderService>();

var host = builder.Build();
host.Run();
